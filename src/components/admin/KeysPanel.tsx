"use client";
import { useState, useEffect } from "react";
import { Lock, LockOpen, Trash2, RefreshCw, Eye, EyeOff, Clock, Pencil } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { useMunicipalityKeys } from "@/hooks/useMunicipalityKeys";
import { logService } from "@/services/logs.service";
import { useAuth } from "@/contexts/auth.context";
import type { MunicipalityKey } from "@/types";

export default function KeysPanel() {
  const { session } = useAuth();
  const { data, loading, refetch, update, toggleBlock, remove } = useMunicipalityKeys();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "blocked" | "expired">("");
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set());
  const [revealAll, setRevealAll] = useState(false);
  const [editingKey, setEditingKey] = useState<MunicipalityKey | null>(null);
  const [editMode, setEditMode] = useState<"edit" | "new">("edit");
  const [editValue, setEditValue] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    if (loading || !session) return;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    data.forEach(k => {
      if (!k.key_date) return;
      const created = new Date(k.key_date + "T00:00:00");
      const expiry = new Date(created.getTime() + 30 * 86_400_000);
      if (expiry < today) {
        logService.addKeyExpiredOnce(
          k.id,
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
    } catch { toast.error("Erro ao remover"); }
  };

  const openEdit = (k: MunicipalityKey, mode: "edit" | "new") => {
    setEditingKey(k);
    setEditMode(mode);
    setEditValue(mode === "edit" ? k.key_value : "");
    setEditDate(k.key_date ?? "");
  };

  const handleEditSave = async () => {
    if (!editingKey) return;
    if (!editValue.trim()) { toast.error("Informe o valor da chave"); return; }
    setEditSaving(true);
    const label = `${editingKey.municipality?.name} / ${editingKey.key_type?.name}`;
    try {
      await update(editingKey.id, { key_value: editValue.trim(), key_date: editDate || null });
      if (editMode === "edit") {
        const changes: string[] = [];
        if (editValue.trim() !== editingKey.key_value) changes.push("valor");
        if ((editDate || null) !== (editingKey.key_date ?? null)) changes.push("data de criação");
        const changeDesc = changes.length > 0
          ? ` — ${changes.join(" e ")} alterado${changes.length > 1 ? "s" : ""}`
          : "";
        await logService.add(
          "key_updated",
          session?.user.email ?? "admin",
          `Chave editada: ${label}${changeDesc}`
        ).catch(() => {});
        toast.success("Chave atualizada com sucesso");
      } else {
        await logService.add(
          "key_updated",
          session?.user.email ?? "admin",
          `Chave substituída: ${label} — nova chave definida${editDate ? ` (criação: ${new Date(editDate + "T00:00:00").toLocaleDateString("pt-BR")})` : ""}`
        ).catch(() => {});
        toast.success("Nova chave salva com sucesso");
      }
      setEditingKey(null);
    } catch {
      toast.error("Erro ao salvar alterações");
    } finally {
      setEditSaving(false);
    }
  };

  const today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const getIsExpired = (k: MunicipalityKey) => {
    if (!k.key_date) return false;
    const expiry = new Date(new Date(k.key_date + "T00:00:00").getTime() + 30 * 86_400_000);
    return expiry < today0;
  };

  const filtered = data
    .filter(k => {
      const expired = getIsExpired(k);
      if (statusFilter === "active" && (k.is_blocked || expired)) return false;
      if (statusFilter === "blocked" && !k.is_blocked) return false;
      if (statusFilter === "expired" && !expired) return false;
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
        subtitle={`${data.length} cadastradas\n Gerencie e bloqueie/desbloqueie chaves por município. Para adicionar chaves, vá em Municípios.`}
        action={
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={() => setRevealAll(v => !v)} className="btn-refresh">
              {revealAll ? <><EyeOff size={13}/> Ocultar Todas</> : <><Eye size={13}/> Revelar Todas</>}
            </button>
            <button onClick={refetch} className="btn-refresh">
              <RefreshCw size={13}/> Atualizar
            </button>
          </div>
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
          <option value="expired">⏰ Vencidas</option>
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
                const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0;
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
                          {(revealAll || revealedKeys.has(k.id)) ? k.key_value : "•".repeat(Math.min(k.key_value?.length ?? 16, 24))}
                        </span>
                        <button onClick={() => toggleKey(k.id)} className="btn-reveal">
                          {(revealAll || revealedKeys.has(k.id)) ? <EyeOff size={12}/> : <Eye size={12}/>}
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
                      {isExpired
                        ? <Badge variant="gold">⏰ Vencida</Badge>
                        : k.is_blocked
                          ? <Badge variant="red">🔒 Bloqueada</Badge>
                          : <Badge variant="green">✓ Ativa</Badge>
                      }
                    </td>
                    <td>
                      <div style={{ display:"flex", gap:6 }}>
                        <button
                          onClick={() => openEdit(k, "edit")}
                          title="Editar chave"
                          className="btn-action btn-edit"
                        >
                          <Pencil size={13}/>
                        </button>
                        <button
                          onClick={() => !isExpired && handleToggle(k.id, k.is_blocked, label)}
                          disabled={isExpired}
                          title={isExpired ? "Chave vencida — não pode ser bloqueada/desbloqueada" : undefined}
                          className={`btn-action ${isExpired ? "btn-block--expired" : k.is_blocked ? "btn-block--unlock" : "btn-block--lock"}`}
                        >
                          {k.is_blocked ? <><LockOpen size={12}/> Desbloquear</> : <><Lock size={12}/> Bloquear</>}
                        </button>
                        <button
                          onClick={() => handleDelete(k.id, label)}
                          className="btn-action btn-delete"
                        >
                          <Trash2 size={13}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editingKey && (
        <div
          className="edit-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setEditingKey(null); }}
        >
          <div className="edit-modal">
            <div>
              <h3 style={{ margin:0, fontSize:16, fontWeight:700, color:"var(--text)", fontFamily:"var(--font)" }}>
                Editar Chave
              </h3>
              <p style={{ margin:"4px 0 0", fontSize:13, color:"var(--text-muted)", fontFamily:"var(--font)" }}>
                {editingKey.municipality?.name} / {editingKey.key_type?.name}
              </p>
            </div>

            <div className="edit-modal-tabs">
              {(["edit", "new"] as const).map(m => (
                <button
                  key={m}
                  onClick={() => {
                    setEditMode(m);
                    setEditValue(m === "edit" ? editingKey.key_value : "");
                  }}
                  className={`edit-modal-tab${editMode === m ? " edit-modal-tab--active" : ""}`}
                >
                  {m === "edit" ? "Editar existente" : "Nova chave"}
                </button>
              ))}
            </div>

            {editMode === "new" && (
              <p className="edit-modal-warning">
                ⚠ A chave atual será substituída pelo novo valor informado.
              </p>
            )}

            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div>
                <label className="edit-modal-label">
                  {editMode === "edit" ? "Valor da chave" : "Nova chave"}
                </label>
                <input
                  type="text"
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  placeholder={editMode === "edit" ? "Valor atual da chave" : "Digite a nova chave"}
                  className="edit-modal-input"
                  style={{ fontFamily:"var(--mono)" }}
                />
              </div>
              <div>
                <label className="edit-modal-label">
                  Data de criação (validade 30 dias)
                </label>
                <input
                  type="date"
                  value={editDate}
                  onChange={e => setEditDate(e.target.value)}
                  className="edit-modal-input"
                />
              </div>
            </div>

            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
              <button onClick={() => setEditingKey(null)} className="btn-ghost">
                Cancelar
              </button>
              <button onClick={handleEditSave} disabled={editSaving} className="btn-primary">
                {editSaving ? "Salvando..." : editMode === "edit" ? "Salvar alterações" : "Substituir chave"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
