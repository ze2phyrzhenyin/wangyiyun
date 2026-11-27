import { useEffect, useMemo, useState } from "react";
import { useCopy } from "../../i18n";

const MIN_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 500;

export function PageSizeSelector({
  value,
  options,
  allowCustom,
  disabled,
  onChange,
}: {
  value: number;
  options: number[];
  allowCustom: boolean;
  disabled?: boolean;
  onChange(value: number): void;
}) {
  const normalizedOptions = useMemo(
    () =>
      [...new Set(options)]
        .filter((item) => item >= MIN_PAGE_SIZE && item <= MAX_PAGE_SIZE)
        .sort((a, b) => a - b),
    [options],
  );
  const valueIsPreset = normalizedOptions.includes(value);
  const [customOpen, setCustomOpen] = useState(!valueIsPreset);
  const [customValue, setCustomValue] = useState(String(value));
  const [error, setError] = useState("");
  const { t, formatCount } = useCopy();

  useEffect(() => {
    setCustomValue(String(value));
    setCustomOpen(!normalizedOptions.includes(value));
  }, [normalizedOptions, value]);

  function commitCustom(raw: string) {
    const next = Number(raw);
    if (
      !Number.isInteger(next) ||
      next < MIN_PAGE_SIZE ||
      next > MAX_PAGE_SIZE
    ) {
      setError(
        t("输入数量范围", {
          minimum: MIN_PAGE_SIZE,
          maximum: MAX_PAGE_SIZE,
        }),
      );
      return;
    }
    setError("");
    onChange(next);
  }

  return (
    <label className="page-size-selector">
      <span>{t("每次显示")}</span>
      <div className="page-size-row">
        <select
          disabled={disabled}
          value={valueIsPreset && !customOpen ? String(value) : "custom"}
          onChange={(event) => {
            if (event.target.value === "custom") {
              setCustomOpen(true);
              return;
            }
            setCustomOpen(false);
            setError("");
            onChange(Number(event.target.value));
          }}
        >
          {normalizedOptions.map((item) => (
            <option value={item} key={item}>
              {formatCount(item, "comment")}
            </option>
          ))}
          {allowCustom && <option value="custom">{t("自定义")}</option>}
        </select>
        {allowCustom && customOpen && (
          <input
            disabled={disabled}
            type="number"
            min={MIN_PAGE_SIZE}
            max={MAX_PAGE_SIZE}
            value={customValue}
            onChange={(event) => {
              setCustomValue(event.target.value);
              commitCustom(event.target.value);
            }}
            onBlur={() => commitCustom(customValue)}
            aria-invalid={Boolean(error)}
          />
        )}
      </div>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
