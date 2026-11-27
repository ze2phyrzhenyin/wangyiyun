import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ApiClientError } from "./api/client";
import { LanguageSwitch } from "./components/common/LanguageSwitch";
import {
  CopyProvider,
  localizeError,
  localizeSystemText,
  useCopy,
} from "./i18n";

function LocaleHarness() {
  const { locale, t, formatCount } = useCopy();
  const [query, setQuery] = useState("");
  return (
    <div>
      <LanguageSwitch />
      <label>
        {t("搜索歌曲")}
        <input
          aria-label={t("搜索歌曲")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <output data-testid="locale">{locale}</output>
      <output data-testid="brand">{t("云村回声")}</output>
      <output data-testid="count">{formatCount(2, "comment")}</output>
      <output data-testid="system-label">
        {localizeSystemText("现场版", t)}
      </output>
      <output data-testid="error">
        {localizeError(
          new ApiClientError({
            code: "NETEASE_TIMEOUT",
            message: "网易云请求超时",
            recoverable: true,
          }),
          t,
          "请求失败",
        )}
      </output>
      <p data-testid="source-content">晴天 · 周杰伦 · 原始评论</p>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  Object.defineProperty(window.navigator, "languages", {
    configurable: true,
    value: ["en-US"],
  });
  document.documentElement.lang = "en";
  document.title = "";
  document.head.innerHTML = '<meta name="description" content="">';
});

afterEach(() => {
  cleanup();
});

describe("Cloud Village Echoes locale runtime", () => {
  it("opens a clean non-Chinese browser in English and synchronizes metadata", async () => {
    render(
      <CopyProvider>
        <LocaleHarness />
      </CopyProvider>,
    );

    expect(screen.getByTestId("locale").textContent).toBe("en");
    expect(screen.getByTestId("brand").textContent).toBe(
      "Cloud Village Echoes",
    );
    expect(screen.getByTestId("count").textContent).toBe("2 comments");
    expect(screen.getByTestId("system-label").textContent).toBe("Live version");
    expect(screen.getByTestId("error").textContent).toContain("took too long");
    expect(screen.getByTestId("source-content").textContent).toBe(
      "晴天 · 周杰伦 · 原始评论",
    );
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
      expect(document.title).toBe(
        "Cloud Village Echoes · Public Music Comments",
      );
      expect(
        document.querySelector<HTMLMetaElement>('meta[name="description"]')
          ?.content,
      ).toContain("NetEase Cloud Music comments");
    });
  });

  it("honors a saved Chinese preference", async () => {
    window.localStorage.setItem("cloud-village-echoes-locale", "zh-CN");
    render(
      <CopyProvider>
        <LocaleHarness />
      </CopyProvider>,
    );

    expect(screen.getByTestId("locale").textContent).toBe("zh-CN");
    expect(screen.getByTestId("brand").textContent).toBe("云村回声");
    expect(screen.getByTestId("count").textContent).toBe("2 条评论");
    await waitFor(() => expect(document.documentElement.lang).toBe("zh-CN"));
  });

  it("switches with one tap and retains live form state", async () => {
    const user = userEvent.setup();
    render(
      <CopyProvider>
        <LocaleHarness />
      </CopyProvider>,
    );

    await user.type(screen.getByRole("textbox"), "1901371647");
    await user.click(screen.getByRole("button", { name: "中文" }));

    expect(screen.getByRole("textbox")).toHaveProperty("value", "1901371647");
    expect(screen.getByTestId("locale").textContent).toBe("zh-CN");
    expect(window.localStorage.getItem("cloud-village-echoes-locale")).toBe(
      "zh-CN",
    );
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("zh-CN");
      expect(document.title).toBe("云村回声 · 网易云评论工具");
    });
  });
});
