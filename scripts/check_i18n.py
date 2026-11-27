#!/usr/bin/env python3
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend" / "src"
CATALOG_DIR = FRONTEND / "i18n" / "catalogs"
HAN_RE = re.compile(r"[\u3400-\u9fff]")
PLACEHOLDER_RE = re.compile(r"\{([A-Za-z][A-Za-z0-9]*)\}")


def load_catalog(name: str) -> dict[str, str]:
    with (CATALOG_DIR / name).open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, dict) or not all(isinstance(key, str) and isinstance(value, str) for key, value in data.items()):
        raise SystemExit(f"invalid catalog: {name}")
    return data


def check_catalogs() -> set[str]:
    english = load_catalog("en.json")
    chinese = load_catalog("zh-CN.json")
    english_keys = set(english)
    chinese_keys = set(chinese)
    if english_keys != chinese_keys:
        missing_english = sorted(chinese_keys - english_keys)
        missing_chinese = sorted(english_keys - chinese_keys)
        raise SystemExit(
            f"catalog mismatch: missing_en={missing_english} missing_zh_CN={missing_chinese}"
        )
    for key in sorted(english_keys):
        english_placeholders = set(PLACEHOLDER_RE.findall(english[key]))
        chinese_placeholders = set(PLACEHOLDER_RE.findall(chinese[key]))
        if english_placeholders != chinese_placeholders:
            raise SystemExit(
                f"placeholder mismatch for {key}: en={sorted(english_placeholders)} zh-CN={sorted(chinese_placeholders)}"
            )
    return english_keys


def strip_translator_calls(source: str) -> str:
    chars = list(source)
    index = 0
    while index < len(source):
        match = re.search(r"(?<![A-Za-z0-9_$])(?:t|localizeError)\s*\(", source[index:])
        if not match:
            break
        start = index + match.start()
        opening = index + match.end() - 1
        depth = 1
        cursor = opening + 1
        quote: str | None = None
        escaped = False
        while cursor < len(source) and depth:
            char = source[cursor]
            if quote:
                if escaped:
                    escaped = False
                elif char == "\\":
                    escaped = True
                elif char == quote:
                    quote = None
            elif char in {'"', "'", "`"}:
                quote = char
            elif char == "(":
                depth += 1
            elif char == ")":
                depth -= 1
            cursor += 1
        if depth:
            raise SystemExit(f"unbalanced translator call near offset {start}")
        for position in range(start, cursor):
            if chars[position] != "\n":
                chars[position] = " "
        index = cursor
    return "".join(chars)


def check_message_usage(catalog_keys: set[str]) -> None:
    missing_keys: list[str] = []
    findings: list[str] = []
    allow_patterns = [
        re.compile(pattern)
        for pattern in (ROOT / "scripts" / "i18n_allowlist.txt").read_text(encoding="utf-8").splitlines()
        if pattern.strip() and not pattern.lstrip().startswith("#")
    ]
    for path in sorted(FRONTEND.rglob("*")):
        if (
            path.suffix not in {".ts", ".tsx"}
            or path.name == "i18n.tsx"
            or ".test." in path.name
            or "catalogs" in path.parts
        ):
            continue
        relative = path.relative_to(ROOT).as_posix()
        source = path.read_text(encoding="utf-8")
        for key in re.findall(r"(?<![A-Za-z0-9_$])t\s*\(\s*\"([^\"]+)\"", source):
            if key not in catalog_keys:
                missing_keys.append(f"{relative}: {key}")
        stripped = strip_translator_calls(source)
        for line_number, line in enumerate(stripped.splitlines(), start=1):
            if not HAN_RE.search(line):
                continue
            finding = f"{relative}:{line_number}:{line.strip()}"
            if any(pattern.search(finding) for pattern in allow_patterns):
                continue
            findings.append(finding)
    if missing_keys:
        raise SystemExit("missing catalog keys:\n" + "\n".join(missing_keys))
    if findings:
        raise SystemExit("unlocalized frontend literals:\n" + "\n".join(findings))


def check_error_codes() -> None:
    backend_source = (ROOT / "backend" / "app" / "core" / "errors.py").read_text(encoding="utf-8")
    backend_codes = set(re.findall(r'^\s{4}([A-Z][A-Z0-9_]+)\s*=\s*"', backend_source, flags=re.MULTILINE))
    frontend_source = (FRONTEND / "i18n.tsx").read_text(encoding="utf-8")
    block_match = re.search(r"const errorMessageKeys:[\s\S]*?= \{([\s\S]*?)\n\};", frontend_source)
    if not block_match:
        raise SystemExit("frontend errorMessageKeys map not found")
    frontend_codes = set(re.findall(r"^\s{2}([A-Z][A-Z0-9_]+):", block_match.group(1), flags=re.MULTILINE))
    missing = sorted(backend_codes - frontend_codes)
    if missing:
        raise SystemExit(f"backend error codes missing frontend localization: {missing}")


def check_required_surfaces() -> None:
    checks = {
        "full-window language switch": (FRONTEND / "components" / "layout" / "TopBar.tsx", "<LanguageSwitch"),
        "compact language switch": (FRONTEND / "pages" / "CompactPage.tsx", "<LanguageSwitch"),
        "localized export request": (FRONTEND / "api" / "exports.ts", "content_locale"),
        "localized export schema": (ROOT / "backend" / "app" / "schemas" / "export.py", "content_locale"),
    }
    for label, (path, marker) in checks.items():
        if marker not in path.read_text(encoding="utf-8"):
            raise SystemExit(f"missing {label}: {path}")


def main() -> None:
    catalog_keys = check_catalogs()
    check_message_usage(catalog_keys)
    check_error_codes()
    check_required_surfaces()
    print(f"i18n_check=ok catalog_keys={len(catalog_keys)} locales=en,zh-CN")


if __name__ == "__main__":
    main()
