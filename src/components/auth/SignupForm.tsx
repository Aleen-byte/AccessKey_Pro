"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import Logo from "@/components/ui/Logo";
import Alert from "@/components/ui/Alert";
import { useAuth } from "@/hooks/useAuth";
import { isValidCPF, formatCPF, formatPhone } from "@/lib/utils";

export default function SignupForm() {
  const router = useRouter();
  //const { signUp } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", cpf: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password || !form.cpf)
      return setError("Preencha todos os campos obrigatórios");
    if (!isValidCPF(form.cpf)) return setError("CPF inválido.");
    if (form.password.length < 6) return setError("Senha deve ter mínimo 6 caracteres.");

    setError(""); setLoading(true);
    try {
     // await signUp(form);
      toast.success("Conta criada! Faça login para continuar.");
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar conta");
    } finally { setLoading(false); }
  };

  const submitBtn = {
    width: "100%", padding: "12px", fontSize: 15, fontWeight: 700,
    fontFamily: "var(--font)", border: "none", borderRadius: "var(--radius-sm)",
    cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center",
    justifyContent: "center", gap: 8, marginTop: 4, transition: "all 0.18s",
    background: loading ? "var(--surface-3)" : "linear-gradient(135deg,#0090c0,#004ee0)",
    color: "white",
    boxShadow: loading ? "none" : "0 4px 18px rgba(0,120,220,0.3)",
  } as React.CSSProperties;

  return (
    <div className="auth-shell">
      <div className="auth-grid-bg" /><div className="auth-glow" />
      <div className="auth-card auth-card--wide">
        <div style={{ marginBottom: 28 }}><Logo /></div>
        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 6 }}>Criar conta</h1>
        <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 28 }}>
          Preencha seus dados para criar uma conta. Municípios e chaves serão atribuídos pelo administrador.
        </p>
        {error && <Alert type="error">{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <div className="field-row">
            <div className="field">
              <label>Nome completo *</label>
              <input placeholder="João Silva" value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="field">
              <label>CPF *</label>
              <input placeholder="000.000.000-00" value={form.cpf}
                onChange={(e) => set("cpf", formatCPF(e.target.value))} maxLength={14} />
            </div>
          </div>
          <div className="field">
            <label>Email *</label>
            <input type="email" placeholder="joao@email.com" value={form.email}
              onChange={(e) => set("email", e.target.value)} autoComplete="email" />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Senha *</label>
              <input type="password" placeholder="Mín. 6 caracteres" value={form.password}
                onChange={(e) => set("password", e.target.value)} autoComplete="new-password" />
            </div>
            <div className="field">
              <label>Telefone</label>
              <input placeholder="(11) 99999-9999" value={form.phone}
                onChange={(e) => set("phone", formatPhone(e.target.value))} maxLength={15} />
            </div>
          </div>
          <button type="submit" disabled={loading} style={submitBtn}>
            {loading && <span style={{ width:14,height:14,border:"2px solid white",borderTopColor:"transparent",borderRadius:"50%",animation:"spin 0.65s linear infinite" }} />}
            {loading ? "Criando conta..." : "Criar conta"}
          </button>
        </form>
        <p style={{ textAlign:"center",marginTop:20,fontSize:14,color:"var(--text-muted)" }}>
          Já tem conta?{" "}
          <Link href="/login" style={{ color:"var(--accent)",fontWeight:600,textDecoration:"none" }}>Entrar</Link>
        </p>
      </div>
    </div>
  );
}
