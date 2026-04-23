import { type ReactNode } from "react";

type BadgeVariant = "blue" | "gold" | "green" | "red" | "gray" | "purple";

const styles: Record<BadgeVariant, { bg: string; color: string; border: string }> = {
  blue:   { bg: "var(--accent-dim)",   color: "var(--accent)",   border: "rgba(0,196,245,0.18)" },
  gold:   { bg: "var(--gold-dim)",     color: "var(--gold)",     border: "rgba(245,166,35,0.2)" },
  green:  { bg: "var(--success-dim)",  color: "var(--success)",  border: "rgba(0,212,138,0.2)"  },
  red:    { bg: "var(--danger-dim)",   color: "var(--danger)",   border: "rgba(240,76,106,0.2)" },
  gray:   { bg: "rgba(255,255,255,0.05)", color: "var(--text-muted)", border: "var(--border)"    },
  purple: { bg: "rgba(160,80,255,0.1)",   color: "#c084fc",          border: "rgba(160,80,255,0.2)" },
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export default function Badge({ variant = "blue", children, className }: BadgeProps) {
  const s = styles[variant];
  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 9px",
        borderRadius: 100,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.3px",
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}
