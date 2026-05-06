"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogOut, User, MapPin, Key, Settings } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/ui/Logo";
import Badge from "@/components/ui/Badge";
import CopyButton from "@/components/ui/CopyButton";
import SettingsModal from "./SettingsModal";
import { useAuth } from "@/hooks/useAuth";
import { useInactivityLogout } from "@/hooks/useInactivityLogout";
import { logService } from "@/services/logs.service";
import { employeeMunicipalityService } from "@/services/employeeMunicipalities.service";
import type { EmployeeMunicipality } from "@/types";

// ── SINGLE KEY ROW INSIDE A MUNICIPALITY CARD ────────────────────────────────
function KeyRow({ link, onView, first }: { link: EmployeeMunicipality; onView: () => void; first?: boolean }) {
  const [visible, setVisible] = useState(false);
  const key = link.resolved_key;

  const handleReveal = () => {
    if (!visible) onView();
    setVisible(v => !v);
  };

  const isSingle = !link.allowed_key_type_id;

  return (
    <div style={{
      borderTop: first ? "none" : "1px solid rgba(0,196,245,0.15)",
      paddingTop: first ? 0 : 16, marginTop: first ? 0 : 16,
    }}>
      {/* Key type label — mirrors the original card's key-type badge position */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Key size={14} style={{ color: "var(--accent)" }} />
          {link.allowed_key_type
            ? <Badge variant="gold">{link.allowed_key_type.name}</Badge>
            : <span style={{ fontSize: 12, color: "var(--text-muted)", fontStyle: "italic" }}>Sem tipo de chave atribuído</span>
          }
        </div>
      </div>

      {!link.allowed_key_type_id ? null : !key ? (
        <p style={{ fontSize: 12, color: "var(--danger)", margin: 0 }}>
          🔒 Chave bloqueada ou não disponível.
        </p>
      ) : !visible ? (
        <button onClick={handleReveal} style={{
          display: "flex", alignItems: "center", gap: 8, padding: "9px 18px", fontSize: 13,
          fontWeight: 600, fontFamily: "var(--font)", width: "100%", justifyContent: "center",
          background: "rgba(0,196,245,0.1)", color: "var(--accent)",
          border: "1px solid rgba(0,196,245,0.18)", borderRadius: "var(--radius-sm)", cursor: "pointer",
        }}>
          <Eye size={14} /> Ver chave
        </button>
      ) : (
        <>
          <div style={{
            fontFamily: "var(--mono)", fontSize: 16, fontWeight: 500, color: "var(--accent)",
            letterSpacing: "1.5px", wordBreak: "break-all", marginBottom: 12,
          }}>{key.key_value}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <CopyButton value={key.key_value} size="md" />
            <button onClick={() => setVisible(false)} style={{
              display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px",
              fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
              background: "transparent", color: "var(--text-muted)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)", cursor: "pointer",
            }}>
              <EyeOff size={13} /> Ocultar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── MUNICIPALITY CARD (groups all keys of the same municipality) ───────────────
function MunicipalityCard({ links, onView }: { links: EmployeeMunicipality[]; onView: (link: EmployeeMunicipality) => void }) {
  const muni = links[0].municipality;

  return (
    <div style={{
      background: "linear-gradient(135deg,rgba(0,80,160,0.15),rgba(0,196,245,0.07))",
      border: "1px solid rgba(0,196,245,0.18)", borderRadius: "var(--radius)",
      padding: 20, position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", top: "-40%", right: "-5%", width: 180, height: 180,
        background: "radial-gradient(circle,rgba(0,196,245,0.09),transparent 70%)", pointerEvents: "none",
      }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: links.length > 1 ? 4 : 12 }}>
        <MapPin size={14} style={{ color: "var(--accent)" }} />
        <span style={{ fontSize: 15, fontWeight: 700 }}>{muni?.name}</span>
        <Badge variant="blue">{muni?.state}</Badge>
        {links.length > 1 && (
          <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)" }}>
            {links.length} chaves
          </span>
        )}
      </div>
      <div>
        {links.map((link, i) => (
          <KeyRow key={link.id} link={link} onView={() => onView(link)} first={i === 0} />
        ))}
      </div>
    </div>
  );
}

// ── MAIN PORTAL ───────────────────────────────────────────────────────────────
export default function EmployeePortal() {
  const router = useRouter();
  const { employee, signOut } = useAuth();
  const [links, setLinks] = useState<EmployeeMunicipality[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const initials = employee?.name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() ?? "FN";
  useInactivityLogout();

  useEffect(() => {
    if (!employee?.id) return;
    employeeMunicipalityService.listForPortal(employee.id)
      .then(setLinks)
      .finally(() => setLoadingLinks(false));
  }, [employee?.id]);

  const handleKeyView = async (link: EmployeeMunicipality) => {
    if (employee?.email && link.municipality) {
      await logService.add(
        "key_access", employee.email,
        `Chave "${link.allowed_key_type?.name}" de ${link.municipality.name} visualizada`
      ).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success("Sessão encerrada");
    router.push("/login");
  };

  return (
    <div className="emp-shell">
      {/* Top bar */}
      <div className="emp-topbar">
        <Logo size="sm" />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Badge variant="blue" className="emp-badge">Funcionário</Badge>
          <button onClick={() => setShowSettings(true)} className="emp-topbar-btn emp-topbar-btn--settings">
            <Settings size={13} /> <span className="btn-label">Configurações</span>
          </button>
          <button onClick={handleSignOut} className="emp-topbar-btn emp-topbar-btn--logout">
            <LogOut size={13} /> <span className="btn-label">Sair</span>
          </button>
        </div>
      </div>

      <div className="emp-content">
        {/* Welcome */}
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.5px" }}>
            Olá, {employee?.name?.split(" ")[0]} 👋
          </h2>
          <p style={{ fontSize: 14, color: "var(--text-muted)", marginTop: 4 }}>
            Seu painel de acesso pessoal
          </p>
        </div>

        {/* Profile card */}
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <User size={15} style={{ color: "var(--accent)" }} />
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Meu Perfil</h3>
            </div>
            <div style={{
              width: 40, height: 40,
              background: "linear-gradient(135deg,var(--gold),#a05000)",
              borderRadius: "50%", display: "grid", placeItems: "center",
              fontWeight: 700, fontSize: 14, color: "white",
            }}>{initials}</div>
          </div>
          <div className="profile-grid">
            {[
              { label: "Nome", value: employee?.name },
              { label: "Email", value: employee?.email },
              { label: "CPF", value: employee?.cpf, mono: true },
              { label: "Telefone", value: employee?.phone || "—" },
            ].map(({ label, value, mono }) => (
              <div key={label}>
                <div style={{
                  fontSize: 11, fontWeight: 700, textTransform: "uppercase",
                  letterSpacing: "0.8px", color: "var(--text-muted)", marginBottom: 4,
                }}>{label}</div>
                <div style={{
                  fontSize: mono ? "13px" : "14px",
                  fontWeight: 500,
                  fontFamily: mono ? "var(--mono)" : undefined,
                } as React.CSSProperties}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Municipalities & Keys */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <Key size={15} style={{ color: "var(--accent)" }} />
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>Meus Municípios e Chaves</h3>
          </div>

          {loadingLinks ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
              <div className="spinner" />
            </div>
          ) : links.length === 0 ? (
            <div className="card" style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
              <div style={{ fontSize: 32, marginBottom: 10, opacity: 0.3 }}>🏙️</div>
              <p style={{ fontSize: 13 }}>Você ainda não está associado a nenhum município.</p>
              <p style={{ fontSize: 12, marginTop: 4 }}>Contate o administrador.</p>
            </div>
          ) : (() => {
            const grouped = links.reduce<Record<string, EmployeeMunicipality[]>>((acc, link) => {
              const key = link.municipality_id;
              if (!acc[key]) acc[key] = [];
              acc[key].push(link);
              return acc;
            }, {});
            return (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {Object.values(grouped).map(group => (
                  <MunicipalityCard key={group[0].municipality_id} links={group} onView={handleKeyView} />
                ))}
              </div>
            );
          })()}
        </div>

        <div style={{
          padding: "13px 18px", border: "1px solid var(--border)", borderRadius: "var(--radius)",
          textAlign: "center", fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6,
        }}>
          ⚠️ Acesso restrito ao seu perfil e chaves. Para alterações, contate o administrador.
        </div>
      </div>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  );
}
