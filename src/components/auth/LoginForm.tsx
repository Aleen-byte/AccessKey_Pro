"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Logo from "@/components/ui/Logo";
import Alert from "@/components/ui/Alert";
import { useAuth } from "@/hooks/useAuth";

export default function LoginForm() {
  const router = useRouter();
  const { signIn, employee } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (employee) {
      router.replace(employee.role === "admin" ? "/dashboard" : "/portal");
    }
  }, [employee, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return setError("Preencha email e senha");
    setError(""); setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Bem-vindo!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Credenciais inválidas");
    } finally {
      setLoading(false);
    }
  };

  const btnStyle: React.CSSProperties = {
    width: "100%", padding: "12px", fontSize: 15, fontWeight: 700,
    fontFamily: "var(--font)", border: "none", borderRadius: "var(--radius-sm)",
    cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1,
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    transition: "all 0.18s", marginTop: 4,
    background: loading ? "var(--surface-3)" : "linear-gradient(135deg,#0090c0,#004ee0)",
    color: "white",
    boxShadow: loading ? "none" : "0 4px 18px rgba(0,120,220,0.3)",
  };

  return (
    <div className="auth-shell">
      <div className="auth-grid-bg" /><div className="auth-glow" />
      <div className="auth-card">
        <div style={{ marginBottom: 28 }}><Logo /></div>

        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 6 }}>
          Acesso ao Sistema
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 28 }}>
          Entre com as credenciais fornecidas pelo administrador
        </p>

        {error && <Alert type="error">{error}</Alert>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Email</label>
            <input type="email" placeholder="seu@email.com" value={email}
              onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div className="field">
            <label>Senha</label>
            <input type="password" placeholder="••••••••" value={password}
              onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <button type="submit" disabled={loading} style={btnStyle}>
            {loading && (
              <span style={{
                width: 14, height: 14, border: "2px solid white",
                borderTopColor: "transparent", borderRadius: "50%",
                animation: "spin 0.65s linear infinite",
              }} />
            )}
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div style={{
          marginTop: 20, padding: "11px 14px",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
          fontSize: 12, color: "var(--text-muted)", lineHeight: 1.7, textAlign: "center",
        }}>
          Não possui acesso? Contate o administrador do sistema.
        </div>
      </div>
    </div>
  );
}
