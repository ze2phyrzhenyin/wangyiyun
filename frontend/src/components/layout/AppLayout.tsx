import type { ReactNode } from "react";
import { useCopy } from "../../i18n";

export function AppLayout({ children }: { children: ReactNode }) {
  const { t } = useCopy();
  return (
    <main className="app-shell">
      <div className="page-frame">
        {children}
        <footer className="app-footer" aria-label={t("开发者联系方式")}>
          <span>{t("开发者联系方式")}</span>
          <span>{t("微信 cebasmonde")}</span>
          <span>{t("邮箱 zephyr2515 at gmail dot com")}</span>
        </footer>
      </div>
    </main>
  );
}
