import CopyButton from "./CopyButton";

interface KeyDisplayProps {
  value: string;
}

export default function KeyDisplay({ value }: KeyDisplayProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
        padding: "7px 12px",
      }}
    >
      <span
        style={{
          fontFamily: "var(--mono)",
          fontSize: 12,
          color: "var(--accent)",
          flex: 1,
          letterSpacing: "1px",
        }}
      >
        {value}
      </span>
      <CopyButton value={value} />
    </div>
  );
}
