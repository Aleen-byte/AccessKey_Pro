"use client";
import { useState } from "react";
import { Moon, Sun, Check, KeyRound, Shield } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import Alert from "@/components/ui/Alert";
import { useTheme } from "@/contexts/theme.context";
import { useAuth } from "@/hooks/useAuth";

export default function SettingsPanel() {
  const { theme, toggleTheme } = useTheme();
  const { changePassword } = useAuth();

  const [pw, setPw] = useState({ newPassword: "", confirm: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.newPassword || !pw.confirm) return setPwError("Preencha todos os campos");
    if (pw.newPassword.length < 6) return setPwError("A senha deve ter pelo menos 6 caracteres");
    if (pw.newPassword !== pw.confirm) return setPwError("As senhas não conferem");
    setPwError(""); setPwLoading(true);
    try {
      await changePassword(pw.newPassword);
      toast.success("Senha alterada com sucesso!");
      setPw({ newPassword: "", confirm: "" });
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Erro ao alterar senha");
    } finally {
      setPwLoading(false);
    }
  };

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: 11, fontWeight: 700, textTransform: "uppercase",
    letterSpacing: "0.9px", color: "var(--text-muted)", marginBottom: 12,
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <PageHeader title="Configurações" subtitle="Preferências da conta e do sistema" />

      {/* ── TEMA ── */}
      <div className="card" style={{ marginBottom: 16 }}>
        <p style={sectionLabelStyle}>Tema</p>
        <div style={{ display: "flex", gap: 10 }}>
          {([
            { value: "dark",  label: "Escuro", Icon: Moon },
            { value: "light", label: "Claro",  Icon: Sun  },
          ] as const).map(({ value, label, Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                onClick={() => { if (theme !== value) toggleTheme(); }}
                style={{
                  flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
                  gap: 8, padding: "13px 16px", borderRadius: "var(--radius-sm)",
                  cursor: "pointer", fontFamily: "var(--font)", fontSize: 13, fontWeight: 600,
                  background: active ? "var(--accent-dim)" : "var(--surface-2)",
                  color: active ? "var(--accent)" : "var(--text-muted)",
                  border: active ? "1px solid var(--accent-glow)" : "1px solid var(--border)",
                  transition: "all 0.18s",
                }}
              >
                <Icon size={15} />
                {label}
                {active && <Check size={13} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── ALTERAR SENHA ── */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <Shield size={15} style={{ color: "var(--accent)" }} />
          <p style={{ ...sectionLabelStyle, marginBottom: 0 }}>Alterar Senha</p>
        </div>

        <div style={{
          display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 18,
          padding: "11px 14px", background: "var(--accent-dim)",
          border: "1px solid var(--accent-glow)", borderRadius: "var(--radius-sm)",
        }}>
          <KeyRound size={14} style={{ color: "var(--accent)", flexShrink: 0, marginTop: 2 }} />
          <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.65 }}>
            Escolha uma senha com pelo menos 6 caracteres. Você usará essa senha no próximo login.
          </p>
        </div>

        {pwError && <Alert type="error">{pwError}</Alert>}

        <form onSubmit={handleChangePassword}>
          <div className="field-row">
            <div className="field">
              <label>Nova Senha</label>
              <input type="password" placeholder="Mínimo 6 caracteres"
                value={pw.newPassword}
                onChange={e => setPw(f => ({ ...f, newPassword: e.target.value }))}
                autoComplete="new-password" />
            </div>
            <div className="field">
              <label>Confirmar Nova Senha</label>
              <input type="password" placeholder="Repita a nova senha"
                value={pw.confirm}
                onChange={e => setPw(f => ({ ...f, confirm: e.target.value }))}
                autoComplete="new-password" />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" disabled={pwLoading} style={{
              padding: "9px 20px", fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
              background: "var(--accent-dim)", color: "var(--accent)",
              border: "1px solid var(--accent-glow)", borderRadius: "var(--radius-sm)",
              cursor: pwLoading ? "not-allowed" : "pointer", opacity: pwLoading ? 0.6 : 1,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              {pwLoading && (
                <span style={{
                  width: 12, height: 12, border: "2px solid currentColor",
                  borderTopColor: "transparent", borderRadius: "50%",
                  animation: "spin 0.65s linear infinite",
                }} />
              )}
              {pwLoading ? "Salvando..." : "Salvar nova senha"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
