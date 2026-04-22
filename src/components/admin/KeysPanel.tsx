"use client";
import { useState, useEffect, useRef } from "react";
import { Lock, LockOpen, Trash2, RefreshCw, Eye, EyeOff, Clock } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { useMunicipalityKeys } from "@/hooks/useMunicipalityKeys";
import { logService } from "@/services/logs.service";
import { useAuth } from "@/contexts/auth.context";

export default function KeysPanel() {
  const { session } = useAuth();
  const { data, loading, refetch, toggleBlock, remove } = useMunicipalityKeys();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "blocked">("");
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set());
  const loggedExpiredRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (loading || !session) return;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    data.forEach(k => {
      if (!k.key_date || loggedExpiredRef.current.has(k.id)) return;
      const created = new Date(k.key_date + "T00:00:00");
      const expiry = new Date(created.getTime() + 30 * 86_400_000);
      if (expiry < today) {
        loggedExpiredRef.current.add(k.id);
        logService.add(
          "key_expired",
          session.user.email,
          `Chave expirada: ${k.municipality?.name} / ${k.key_type?.name} (venceu em ${expiry.toLocaleDateString("pt-BR")})`
        ).catch(() => {});
      }
    });
  }, [data, loading, session]);

  const toggleKey = (id: string) => setRevealedKeys(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const handleToggle = async (id: string, current: boolean, label: string) => {
    const action = current ? "desbloquear" : "bloquear";
    if (!confirm(`Deseja ${action} a chave "${label}"?`)) return;
    try {
      await toggleBlock(id, !current);
      await logService.add(
        current ? "key_unblocked" : "key_blocked",
        session?.user.email ?? "admin",
        current ? `Chave desbloqueada: ${label}` : `Chave bloqueada: ${label}`
      ).catch(() => {});
      toast.success(current ? "Chave desbloqueada" : "Chave bloqueada para funcionários");
    } catch { toast.error("Erro ao alterar bloqueio"); }
  };

  const handleDelete = async (id: string, label: string) => {
    if (!confirm(`Remover permanentemente a chave "${label}"?`)) return;
    try {
      await remove(id);
      await logService.add(
        "key_deleted",
        session?.user.email ?? "admin",
        `Chave excluída: ${label}`
      ).catch(() => {});
      toast.success("Chave removida");
    }
    catch { toast.error("Erro ao remover"); }
  };

  const filtered = data
    .filter(k => {
      if (statusFilter === "active" && k.is_blocked) return false;
      if (statusFilter === "blocked" && !k.is_blocked) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !(k.municipality?.name ?? "").toLowerCase().includes(q) &&
          !(k.municipality?.state ?? "").toLowerCase().includes(q) &&
          !(k.key_type?.name ?? "").toLowerCase().includes(q)
        ) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const mA = (a.municipality?.name ?? "").localeCompare(b.municipality?.name ?? "", "pt-BR");
      if (mA !== 0) return mA;
      return (a.key_type?.name ?? "").localeCompare(b.key_type?.name ?? "", "pt-BR");
    });

  return (
    <div>
      <PageHeader
        title="Chaves de Acesso"
        subtitle="Gerencie e bloqueie/desbloqueie chaves por município. Para adicionar chaves, vá em Municípios."
        action={
          <button onClick={refetch} style={{
            display:"flex",alignItems:"center",gap:7,padding:"7px 14px",fontSize:13,fontWeight:600,
            fontFamily:"var(--font)",background:"transparent",color:"var(--text-muted)",
            border:"1px solid var(--border)",borderRadius:"var(--radius-sm)",cursor:"pointer",
          }}><RefreshCw size={13}/> Atualizar</button>
        }
      />

      <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
        <input
          placeholder="Buscar por município, estado ou tipo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            background:"var(--surface-2)", border:"1px solid var(--border)",
            borderRadius:"var(--radius-sm)", padding:"8px 14px", color:"var(--text)",
            fontSize:13, fontFamily:"var(--font)", outline:"none", width:300,
          }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | "active" | "blocked")}
          style={{
            background:"var(--surface-2)", border:"1px solid var(--border)",
            borderRadius:"var(--radius-sm)", padding:"8px 12px", color:"var(--text)",
            fontSize:13, fontFamily:"var(--font)", outline:"none", width:160,
          }}
        >
          <option value="">Todos os status</option>
          <option value="active">✓ Ativas</option>
          <option value="blocked">🔒 Bloqueadas</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display:"flex",justifyContent:"center",padding:60 }}><div className="spinner"/></div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Município</th>
                <th>Estado</th>
                <th>Tipo</th>
                <th>Chave</th>
                <th>Validade</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyState icon="🔑" message={search ? "Nenhuma chave encontrada para esta busca." : "Nenhuma chave cadastrada. Vá em Municípios para adicionar."} />}
              {filtered.map(k => {
                const label = `${k.municipality?.name} / ${k.key_type?.name}`;
                const today = new Date(); today.setHours(0,0,0,0);
                const daysUntilExpiry = k.key_date ? (() => {
                  const created = new Date(k.key_date + "T00:00:00");
                  const expiry = new Date(created.getTime() + 30 * 86_400_000);
                  return Math.floor((expiry.getTime() - today.getTime()) / 86_400_000);
                })() : null;
                const dateColor = daysUntilExpiry === null
                  ? "var(--text-muted)"
                  : daysUntilExpiry < 0
                    ? "var(--danger)"
                    : daysUntilExpiry <= 7
                      ? "var(--gold)"
                      : "var(--text-muted)";
                return (
                  <tr key={k.id}>
                    <td style={{ fontWeight:600 }}>{k.municipality?.name ?? "—"}</td>
                    <td><Badge variant="blue">{k.municipality?.state ?? "—"}</Badge></td>
                    <td><Badge variant="gold">{k.key_type?.name ?? "—"}</Badge></td>
                    <td>
                      <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                        <span style={{ fontFamily:"var(--mono)",fontSize:12,color:"var(--accent)",letterSpacing:"0.5px" }}>
                          {revealedKeys.has(k.id) ? k.key_value : "•".repeat(Math.min(k.key_value?.length ?? 16, 24))}
                        </span>
                        <button onClick={() => toggleKey(k.id)} style={{
                          display:"inline-flex",alignItems:"center",padding:"2px 4px",background:"transparent",
                          border:"none",cursor:"pointer",color:"var(--text-muted)",
                        }}>
                          {revealedKeys.has(k.id) ? <EyeOff size={12}/> : <Eye size={12}/>}
                        </button>
                      </div>
                    </td>
                    <td>
                      {k.key_date ? (
                        <div style={{ display:"inline-flex", alignItems:"center", gap:5, color:dateColor, fontSize:12 }}>
                          <Clock size={12} color={dateColor} />
                          {new Date(k.key_date + "T00:00:00").toLocaleDateString("pt-BR")}
                          {daysUntilExpiry !== null && daysUntilExpiry >= 0 && daysUntilExpiry <= 7 && (
                            <span style={{ fontWeight:700 }}>
                              ({daysUntilExpiry === 0 ? "hoje" : `${daysUntilExpiry}d`})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{ color:"var(--text-muted)", fontSize:12 }}>—</span>
                      )}
                    </td>
                    <td>
                      {k.is_blocked
                        ? <Badge variant="red">🔒 Bloqueada</Badge>
                        : <Badge variant="green">✓ Ativa</Badge>
                      }
                    </td>
                    <td>
                      <div style={{ display:"flex", gap:6 }}>
                        <button onClick={() => handleToggle(k.id, k.is_blocked, label)} style={{
                          display:"inline-flex",alignItems:"center",gap:6,padding:"6px 12px",fontSize:12,
                          fontWeight:600,fontFamily:"var(--font)",cursor:"pointer",
                          background: k.is_blocked ? "var(--success-dim)" : "var(--gold-dim)",
                          color: k.is_blocked ? "var(--success)" : "var(--gold)",
                          border: `1px solid ${k.is_blocked ? "rgba(0,212,138,0.2)" : "rgba(245,166,35,0.2)"}`,
                          borderRadius:"var(--radius-sm)",
                        }}>
                          {k.is_blocked ? <><LockOpen size={12}/> Desbloquear</> : <><Lock size={12}/> Bloquear</>}
                        </button>
                        <button onClick={() => handleDelete(k.id, label)} style={{
                          display:"inline-flex",alignItems:"center",justifyContent:"center",
                          padding:"6px 10px",background:"var(--danger-dim)",color:"var(--danger)",
                          border:"1px solid rgba(240,76,106,0.2)",borderRadius:"var(--radius-sm)",cursor:"pointer",
                        }}><Trash2 size={13}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
