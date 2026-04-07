import { type ReactNode } from "react";

type Color = "blue" | "gold" | "green" | "red";

const accent: Record<Color, string> = {
  blue: "var(--accent)",
  gold: "var(--gold)",
  green: "var(--success)",
  red: "var(--danger)",
};

interface StatCardProps {
  icon: ReactNode;
  value: number | string;
  label: string;
  color?: Color;
}

export default function StatCard({ icon, value, label, color = "blue" }: StatCardProps) {
  return (
    <div
      className="card"
      style={{
        position: "relative",
        overflow: "hidden",
        paddingTop: 20,
      }}
    >
      {/* top accent bar */}
      <div
        style={{
          position: "absolute",
          top: 0, left: 0, right: 0,
          height: 2,
          background: accent[color],
        }}
      />
      <div style={{ fontSize: 26, marginBottom: 12 }}>{icon}</div>
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: "-1px",
          fontFamily: "var(--mono)",
          marginBottom: 4,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>{label}</div>
    </div>
  );
}
