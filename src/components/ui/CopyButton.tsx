"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface CopyButtonProps {
  value: string;
  size?: "sm" | "md";
}

export default function CopyButton({ value, size = "sm" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handle = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback for browsers without clipboard API
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pad = size === "sm" ? "5px 11px" : "8px 14px";
  const fs = size === "sm" ? 12 : 13;

  return (
    <button
      onClick={handle}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: pad,
        fontSize: fs,
        fontWeight: 600,
        fontFamily: "var(--font)",
        background: copied ? "var(--success-dim)" : "var(--accent-dim)",
        color: copied ? "var(--success)" : "var(--accent)",
        border: `1px solid ${copied ? "rgba(0,212,138,0.2)" : "rgba(0,196,245,0.18)"}`,
        borderRadius: "var(--radius-sm)",
        cursor: "pointer",
        transition: "all 0.18s",
        whiteSpace: "nowrap",
      }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copiado" : "Copiar"}
    </button>
  );
}
