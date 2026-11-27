use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, RunEvent, State, WindowEvent};
use tauri_plugin_shell::process::{CommandChild, CommandEvent};
use tauri_plugin_shell::ShellExt;

const DEFAULT_API_BASE_URL: &str = "http://127.0.0.1:8000";
const SIDECAR_NAME: &str = "ncs-backend";

struct DesktopState {
    api_base_url: Mutex<String>,
    sidecar: Mutex<Option<CommandChild>>,
}

impl Default for DesktopState {
    fn default() -> Self {
        Self {
            api_base_url: Mutex::new(DEFAULT_API_BASE_URL.to_string()),
            sidecar: Mutex::new(None),
        }
    }
}

#[tauri::command]
fn get_api_base_url(state: State<'_, DesktopState>) -> String {
    state
        .api_base_url
        .lock()
        .map(|url| url.clone())
        .unwrap_or_else(|_| DEFAULT_API_BASE_URL.to_string())
}

fn show_menubar_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("menubar") {
        let _ = window.show();
        let _ = window.set_focus();
        let _ = window.emit("ncs-focus-search", ());
    }
}

fn toggle_menubar_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("menubar") {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
            let _ = window.emit("ncs-focus-search", ());
        }
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn set_api_base_url(app: &AppHandle, url: String) {
    {
        let state = app.state::<DesktopState>();
        if let Ok(mut api_base_url) = state.api_base_url.lock() {
            *api_base_url = url;
        };
    }
}

fn find_available_port() -> Option<u16> {
    TcpListener::bind(("127.0.0.1", 0))
        .ok()
        .and_then(|listener| listener.local_addr().ok())
        .map(|addr| addr.port())
}

fn wait_for_health(port: u16, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;
    while Instant::now() < deadline {
        if probe_health(port) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(180));
    }
    false
}

fn probe_health(port: u16) -> bool {
    let mut stream = match TcpStream::connect(("127.0.0.1", port)) {
        Ok(stream) => stream,
        Err(_) => return false,
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(700)));
    let request = b"GET /health HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n";
    if stream.write_all(request).is_err() {
        return false;
    }
    let mut response = String::new();
    if stream.read_to_string(&mut response).is_err() {
        return false;
    }
    response.starts_with("HTTP/1.1 200") || response.starts_with("HTTP/1.0 200")
}

fn start_backend_sidecar(app: &AppHandle) {
    let port = find_available_port().unwrap_or(8000);
    let api_base_url = format!("http://127.0.0.1:{port}");

    let data_dir = match app.path().app_data_dir() {
        Ok(path) => path,
        Err(error) => {
            eprintln!("failed to resolve app data dir: {error}");
            set_api_base_url(app, DEFAULT_API_BASE_URL.to_string());
            return;
        }
    };
    let log_dir = data_dir.join("logs");
    if let Err(error) = std::fs::create_dir_all(&log_dir) {
        eprintln!("failed to create desktop data dirs: {error}");
        set_api_base_url(app, DEFAULT_API_BASE_URL.to_string());
        return;
    }

    let command = match app
        .shell()
        .sidecar(SIDECAR_NAME)
        .map(|command| {
            command
                .env("NCS_HOST", "127.0.0.1")
                .env("NCS_PORT", port.to_string())
                .env("NCS_DATA_DIR", data_dir.to_string_lossy().to_string())
                .env(
                    "NCS_CACHE_DB",
                    data_dir.join("cache.sqlite3").to_string_lossy().to_string(),
                )
                .env("NCS_LOG_DIR", log_dir.to_string_lossy().to_string())
                .env("APP_ENV", "desktop")
        }) {
        Ok(command) => command,
        Err(error) => {
            eprintln!("failed to create sidecar command: {error}");
            set_api_base_url(app, DEFAULT_API_BASE_URL.to_string());
            return;
        }
    };

    let (mut rx, child) = match command.spawn() {
        Ok(spawned) => spawned,
        Err(error) => {
            eprintln!("failed to spawn backend sidecar: {error}");
            set_api_base_url(app, DEFAULT_API_BASE_URL.to_string());
            return;
        }
    };

    tauri::async_runtime::spawn(async move {
        while let Some(event) = rx.recv().await {
            match event {
                CommandEvent::Stdout(line) => {
                    eprintln!("[ncs-backend] {}", String::from_utf8_lossy(&line).trim());
                }
                CommandEvent::Stderr(line) => {
                    eprintln!("[ncs-backend] {}", String::from_utf8_lossy(&line).trim());
                }
                CommandEvent::Error(error) => eprintln!("[ncs-backend] {error}"),
                CommandEvent::Terminated(payload) => {
                    eprintln!("[ncs-backend] exited with code {:?}", payload.code);
                    break;
                }
                _ => {}
            }
        }
    });

    if wait_for_health(port, Duration::from_secs(12)) {
        set_api_base_url(app, api_base_url);
        {
            let state = app.state::<DesktopState>();
            if let Ok(mut sidecar) = state.sidecar.lock() {
                *sidecar = Some(child);
            };
        }
    } else {
        eprintln!("backend sidecar did not become healthy; falling back to {DEFAULT_API_BASE_URL}");
        let _ = child.kill();
        set_api_base_url(app, DEFAULT_API_BASE_URL.to_string());
    }
}

fn stop_backend_sidecar(app: &AppHandle) {
    {
        let state = app.state::<DesktopState>();
        if let Ok(mut sidecar) = state.sidecar.lock() {
            if let Some(child) = sidecar.take() {
                let _ = child.kill();
            }
        };
    }
    kill_backend_process_tree();
}

#[cfg(target_os = "macos")]
fn kill_backend_process_tree() {
    let exe_dir = match std::env::current_exe()
        .ok()
        .and_then(|path| path.parent().map(|parent| parent.to_path_buf()))
    {
        Some(path) => path,
        None => return,
    };
    let sidecar_path = exe_dir.join(SIDECAR_NAME);
    let pattern = sidecar_path.to_string_lossy().to_string();
    let _ = std::process::Command::new("/usr/bin/pkill")
        .args(["-f", &pattern])
        .status();
}

#[cfg(not(target_os = "macos"))]
fn kill_backend_process_tree() {
    // The first desktop target is macOS. Keep non-macOS builds conservative.
}

fn main() {
    let app = tauri::Builder::default()
        .manage(DesktopState::default())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![get_api_base_url])
        .setup(|app| {
            start_backend_sidecar(app.handle());

            let open_main = MenuItem::with_id(app, "open_main", "打开完整窗口", true, None::<&str>)?;
            let open_quick = MenuItem::with_id(app, "open_quick", "打开快速搜索", true, None::<&str>)?;
            let open_settings = MenuItem::with_id(app, "open_settings", "设置", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_main, &open_quick, &open_settings, &quit])?;

            let mut tray = TrayIconBuilder::new()
                .menu(&menu)
                .icon_as_template(true)
                .show_menu_on_left_click(false)
                .tooltip("云村回声");
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.on_tray_icon_event(|tray, event| {
                if let TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                } = event
                {
                    toggle_menubar_window(&tray.app_handle());
                }
            })
            .on_menu_event(|app, event| match event.id().as_ref() {
                "open_main" => show_main_window(app),
                "open_quick" => show_menubar_window(app),
                "open_settings" => show_main_window(app),
                "quit" => {
                    stop_backend_sidecar(app);
                    app.exit(0);
                }
                _ => {}
            })
            .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "menubar" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("failed to build tauri app");

    app.run(|app, event| {
        if let RunEvent::Exit = event {
            stop_backend_sidecar(app);
        }
    });
}
