import { KeyRound } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md";
}

export default function Logo({ size = "md" }: LogoProps) {
  const iconSize = size === "sm" ? 16 : 20;
  const boxSize = size === "sm" ? 28 : 36;
  const textSize = size === "sm" ? 13 : 16;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: boxSize,
          height: boxSize,
          background: "linear-gradient(135deg, var(--accent), #0055dd)",
          borderRadius: size === "sm" ? 7 : 9,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        <KeyRound size={iconSize} color="white" />
      </div>
      <span style={{ fontWeight: 700, fontSize: textSize, letterSpacing: "-0.3px" }}>
        Access<span style={{ color: "var(--accent)" }}>Key</span> Pro
      </span>
    </div>
  );
}
