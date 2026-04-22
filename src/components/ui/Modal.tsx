"use client";

import { type ReactNode, useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number;
  scrollable?: boolean;
}

export default function Modal({ title, onClose, children, footer, maxWidth = 480, scrollable = false }: ModalProps) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal" style={{
        maxWidth,
        ...(scrollable ? {
          display: "flex",
          flexDirection: "column",
          maxHeight: "calc(100vh - 80px)",
          padding: 0,
          overflow: "hidden",
        } : {}),
      }}>
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          ...(scrollable
            ? { padding: "22px 28px 18px", borderBottom: "1px solid var(--border)", flexShrink: 0 }
            : { marginBottom: 22 }),
        }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.4px" }}>{title}</h2>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "1px solid var(--border)",
              borderRadius: 6,
              padding: "4px 8px",
              color: "var(--text-muted)",
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Content */}
        <div style={scrollable ? {
          overflowY: "auto",
          flex: 1,
          padding: "20px 28px",
        } : {}}>
          {children}
        </div>

        {footer && (
          <div style={{
            display: "flex", gap: 10, justifyContent: "flex-end",
            ...(scrollable
              ? { padding: "16px 28px", borderTop: "1px solid var(--border)", flexShrink: 0 }
              : { marginTop: 24 }),
          }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
