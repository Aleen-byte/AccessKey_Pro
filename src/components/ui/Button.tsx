"use client";

import { type ReactNode, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "ghost" | "danger" | "accent" | "gold" | "success";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantStyles: Record<Variant, string> = {
  primary: `
    background: linear-gradient(135deg, #0090c0, #0050ee);
    color: white;
    box-shadow: 0 4px 18px rgba(0,130,220,0.28);
  `,
  ghost: `
    background: transparent;
    color: var(--text-muted);
    border: 1px solid var(--border);
  `,
  danger: `
    background: var(--danger-dim);
    color: var(--danger);
    border: 1px solid rgba(240,76,106,0.2);
  `,
  accent: `
    background: var(--accent-dim);
    color: var(--accent);
    border: 1px solid rgba(0,196,245,0.18);
  `,
  gold: `
    background: var(--gold-dim);
    color: var(--gold);
    border: 1px solid rgba(245,166,35,0.2);
  `,
  success: `
    background: var(--success-dim);
    color: var(--success);
    border: 1px solid rgba(0,212,138,0.2);
  `,
};

const sizeStyles: Record<Size, { padding: string; fontSize: string }> = {
  sm: { padding: "6px 13px", fontSize: "13px" },
  md: { padding: "10px 18px", fontSize: "14px" },
  lg: { padding: "13px 24px", fontSize: "15px" },
};

export default function Button({
  variant = "ghost",
  size = "md",
  loading = false,
  fullWidth = false,
  children,
  disabled,
  style,
  className,
  ...props
}: ButtonProps) {
  const sz = sizeStyles[size];

  return (
    <button
      disabled={disabled || loading}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        padding: sz.padding,
        fontSize: sz.fontSize,
        fontWeight: 600,
        fontFamily: "var(--font)",
        borderRadius: "var(--radius-sm)",
        border: "none",
        cursor: disabled || loading ? "not-allowed" : "pointer",
        opacity: disabled || loading ? 0.55 : 1,
        transition: "all 0.18s",
        whiteSpace: "nowrap",
        width: fullWidth ? "100%" : undefined,
        ...style,
      }}
      className={cn(
        `btn-${variant}`,
        className
      )}
      {...props}
    >
      {loading && (
        <span
          style={{
            width: 14,
            height: 14,
            border: "2px solid currentColor",
            borderTopColor: "transparent",
            borderRadius: "50%",
            animation: "spin 0.65s linear infinite",
            opacity: 0.7,
          }}
        />
      )}
      {children}
    </button>
  );
}

// Inline styles injected via globals.css already handle hover via CSS classes.
// We add the class name above so globals.css hover rules apply.
