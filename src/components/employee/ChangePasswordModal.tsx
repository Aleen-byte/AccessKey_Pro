"use client";
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import Alert from "@/components/ui/Alert";
import { useAuth } from "@/hooks/useAuth";

export default function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ newPassword: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.newPassword || !form.confirm) return setError("Preencha todos os campos");
    if (form.newPassword.length < 6) return setError("A nova senha deve ter pelo menos 6 caracteres");
    if (form.newPassword !== form.confirm) return setError("As senhas não conferem");

    setError(""); setLoading(true);
    try {
      await changePassword(form.newPassword);
      toast.success("Senha alterada com sucesso!");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao alterar senha");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Alterar Senha" onClose={onClose}
      footer={<>
        <button onClick={onClose} style={{
          padding: "8px 16px", fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
          background: "transparent", color: "var(--text-muted)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)", cursor: "pointer",
        }}>Cancelar</button>
        <button onClick={handleSubmit} disabled={loading} style={{
          padding: "8px 20px", fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
          background: loading ? "var(--surface-3)" : "var(--accent-dim)", color: "var(--accent)",
          border: "1px solid rgba(0,196,245,0.18)", borderRadius: "var(--radius-sm)",
          cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1,
          display: "flex", alignItems: "center", gap: 6,
        }}>
          {loading && <span style={{
            width: 12, height: 12, border: "2px solid currentColor", borderTopColor: "transparent",
            borderRadius: "50%", animation: "spin 0.65s linear infinite",
          }} />}
          {loading ? "Salvando..." : "Salvar nova senha"}
        </button>
      </>}
    >
      {error && <Alert type="error">{error}</Alert>}

      <div style={{
        display: "flex", alignItems: "center", gap: 10, marginBottom: 20,
        padding: "11px 14px", background: "var(--accent-dim)",
        border: "1px solid rgba(0,196,245,0.15)", borderRadius: "var(--radius-sm)",
      }}>
        <KeyRound size={15} style={{ color: "var(--accent)", flexShrink: 0 }} />
        <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6 }}>
          Escolha uma senha com pelo menos 6 caracteres. Você usará essa senha no próximo login.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Nova Senha</label>
          <input type="password" placeholder="Mínimo 6 caracteres"
            value={form.newPassword} onChange={e => set("newPassword", e.target.value)}
            autoComplete="new-password" />
        </div>
        <div className="field">
          <label>Confirmar Nova Senha</label>
          <input type="password" placeholder="Repita a nova senha"
            value={form.confirm} onChange={e => set("confirm", e.target.value)}
            autoComplete="new-password" />
        </div>
      </form>
    </Modal>
  );
}
