export function StatusPill({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  tone?: "neutral" | "good" | "warn";
}) {
  return (
    <span className="status-pill" data-tone={tone}>
      <span>{label}</span>
      <strong>{value}</strong>
    </span>
  );
}
