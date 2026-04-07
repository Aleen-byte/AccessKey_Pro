import { type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

type AlertType = "error" | "success" | "info";

const cfg: Record<AlertType, { bg: string; border: string; color: string; Icon: typeof Info }> = {
  error:   { bg: "var(--danger-dim)",  border: "rgba(240,76,106,0.25)",  color: "var(--danger)",  Icon: AlertCircle },
  success: { bg: "var(--success-dim)", border: "rgba(0,212,138,0.25)",   color: "var(--success)", Icon: CheckCircle2 },
  info:    { bg: "var(--accent-dim)",  border: "rgba(0,196,245,0.2)",    color: "var(--accent)",  Icon: Info },
};

interface AlertProps {
  type?: AlertType;
  children: ReactNode;
}

export default function Alert({ type = "error", children }: AlertProps) {
  const { bg, border, color, Icon } = cfg[type];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        padding: "10px 14px",
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: "var(--radius-sm)",
        fontSize: 13,
        color,
        marginBottom: 16,
        lineHeight: 1.5,
      }}
    >
      <Icon size={15} style={{ marginTop: 1, flexShrink: 0 }} />
      <span>{children}</span>
    </div>
  );
}
