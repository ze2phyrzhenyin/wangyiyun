import { type MessageKey, useCopy } from "../../i18n";

export function LoadingState({ label = "正在听见回声" }: { label?: MessageKey }) {
  const { t } = useCopy();

  return (
    <div className="loading-state" aria-live="polite">
      <span />
      <strong>{t(label)}</strong>
    </div>
  );
}
