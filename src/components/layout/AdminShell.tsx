"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, MapPin, Users, Key, ScrollText, LogOut, Settings, Menu, X,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import Badge from "@/components/ui/Badge";
import { useAuth } from "@/hooks/useAuth";
import { useInactivityLogout } from "@/hooks/useInactivityLogout";
import { toast } from "sonner";

const NAV = [
  { href: "/dashboard",      label: "Visão Geral",  Icon: LayoutDashboard },
  { href: "/municipalities", label: "Municípios",   Icon: MapPin },
  { href: "/employees",      label: "Funcionários", Icon: Users },
  { href: "/keys",           label: "Chaves",       Icon: Key },
  { href: "/logs",           label: "Logs",         Icon: ScrollText },
];

const NAV_BOTTOM = [
  { href: "/settings", label: "Configurações", Icon: Settings },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard":      "Visão Geral",
  "/municipalities": "Municípios",
  "/employees":      "Funcionários",
  "/keys":           "Chaves de Acesso",
  "/logs":           "Logs do Sistema",
  "/settings":       "Configurações",
};

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { employee, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  useInactivityLogout();

  const initials = employee?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "AD";

  const handleSignOut = async () => {
    await signOut();
    toast.success("Sessão encerrada");
    router.push("/login");
  };

  const closeSidebar = () => setMenuOpen(false);

  const pageTitle = PAGE_TITLES[pathname] ?? "Dashboard";

  return (
    <div className="admin-shell">
      {/* ── SIDEBAR OVERLAY (mobile) ── */}
      {menuOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      {/* ── SIDEBAR ── */}
      <aside className={`sidebar${menuOpen ? " sidebar--open" : ""}`}>
        <div
          style={{
            padding: "18px 16px 14px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <Logo size="sm" />
        </div>

        {/* Navigation */}
        <nav style={{ padding: "14px 10px", flex: 1 }}>
          <p
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "1px",
              textTransform: "uppercase",
              color: "var(--text-dim)",
              padding: "0 8px",
              marginBottom: 8,
            }}
          >
            Sistema
          </p>
          {NAV.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={closeSidebar}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 10px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: 13,
                  fontWeight: 500,
                  textDecoration: "none",
                  color: active ? "var(--accent)" : "var(--text-muted)",
                  background: active ? "var(--accent-dim)" : "transparent",
                  border: active ? "1px solid rgba(0,196,245,0.14)" : "1px solid transparent",
                  transition: "all 0.15s",
                  marginBottom: 2,
                }}
              >
                <Icon size={15} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom nav */}
        <nav style={{ padding: "0 10px 10px" }}>
          {NAV_BOTTOM.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={closeSidebar}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 10px", borderRadius: "var(--radius-sm)",
                  fontSize: 13, fontWeight: 500, textDecoration: "none",
                  color: active ? "var(--accent)" : "var(--text-muted)",
                  background: active ? "var(--accent-dim)" : "transparent",
                  border: active ? "1px solid rgba(0,196,245,0.14)" : "1px solid transparent",
                  transition: "all 0.15s",
                }}
              >
                <Icon size={15} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div
          style={{
            padding: 14,
            borderTop: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 10px",
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              marginBottom: 10,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                background: "linear-gradient(135deg, var(--gold), #b06000)",
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                fontSize: 11,
                fontWeight: 700,
                color: "white",
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {employee?.name}
              </div>
              <div style={{ fontSize: 11, color: "var(--gold)", fontWeight: 600 }}>Admin</div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              width: "100%",
              padding: "8px 12px",
              fontSize: 13,
              fontWeight: 600,
              fontFamily: "var(--font)",
              background: "var(--danger-dim)",
              color: "var(--danger)",
              border: "1px solid rgba(240,76,106,0.2)",
              borderRadius: "var(--radius-sm)",
              cursor: "pointer",
              transition: "all 0.18s",
            }}
          >
            <LogOut size={13} />
            Sair
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="admin-main">
        {/* Top bar */}
        <div className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              className="menu-btn"
              onClick={() => setMenuOpen(o => !o)}
              aria-label="Menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h1 style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.3px" }}>
              {pageTitle}
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Badge variant="gold">Admin</Badge>
            <span className="topbar-email" style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {employee?.email}
            </span>
          </div>
        </div>

        {/* Page content */}
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
