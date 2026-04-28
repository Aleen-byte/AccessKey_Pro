"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, Key, Settings } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Alert from "@/components/ui/Alert";
import { useMunicipalities } from "@/hooks/useMunicipalities";
import { useKeyTypes } from "@/hooks/useKeyTypes";
import { useMunicipalityKeys } from "@/hooks/useMunicipalityKeys";
import { logService } from "@/services/logs.service";
import { useAuth } from "@/contexts/auth.context";
import type { Municipality, MunicipalityFormData, KeyTypeFormData, MunicipalityKey } from "@/types";

// ── KEY TYPES MANAGER MODAL ──────────────────────────────────────────────────
function KeyTypesModal({ onClose }: { onClose: () => void }) {
  const { data: keyTypes, loading, create, update, remove } = useKeyTypes();
  const [form, setForm] = useState<KeyTypeFormData>({ name: "", description: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const reset = () => { setForm({ name: "", description: "" }); setEditing(null); setErr(""); };

  const handleSave = async () => {
    if (!form.name.trim()) return setErr("Nome obrigatório");
    setSaving(true); setErr("");
    try {
      if (editing) { await update(editing, form); toast.success("Tipo atualizado"); }
      else { await create(form); toast.success("Tipo criado"); }
      reset();
    } catch (e) { setErr(e instanceof Error ? e.message : "Erro"); }
    finally { setSaving(false); }
  };

  const startEdit = (kt: { id: string; name: string; description?: string | null }) => {
    setEditing(kt.id); setForm({ name: kt.name, description: kt.description ?? "" }); setErr("");
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remover tipo "${name}"? Chaves vinculadas serão afetadas.`)) return;
    try { await remove(id); toast.success("Tipo removido"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Erro"); }
  };

  const inputStyle = {
    width:"100%", background:"var(--surface-2)", border:"1px solid var(--border)",
    borderRadius:"var(--radius-sm)", padding:"9px 12px", color:"var(--text)",
    fontSize:13, fontFamily:"var(--font)", outline:"none",
  } as React.CSSProperties;

  return (
    <Modal title="Tipos de Chave" onClose={onClose} maxWidth={520}>
      {err && <Alert type="error">{err}</Alert>}
      {/* Form */}
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        <input style={{...inputStyle,flex:1}} placeholder="Nome do tipo (ex: Master)" value={form.name}
          onChange={(e) => setForm(f=>({...f,name:e.target.value}))} />
        <input style={{...inputStyle,flex:1}} placeholder="Descrição (opcional)" value={form.description}
          onChange={(e) => setForm(f=>({...f,description:e.target.value}))} />
        <button onClick={handleSave} disabled={saving} style={{
          padding:"9px 14px", fontSize:13, fontWeight:600, fontFamily:"var(--font)",
          background:"var(--accent-dim)", color:"var(--accent)",
          border:"1px solid rgba(0,196,245,0.18)", borderRadius:"var(--radius-sm)",
          cursor:saving?"not-allowed":"pointer", whiteSpace:"nowrap",
        }}>
          {editing ? "Atualizar" : "Adicionar"}
        </button>
        {editing && <button onClick={reset} style={{
          padding:"9px 12px", fontSize:13, fontFamily:"var(--font)",
          background:"transparent", color:"var(--text-muted)",
          border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", cursor:"pointer",
        }}>✕</button>}
      </div>
      {/* List */}
      {loading ? <div style={{textAlign:"center",padding:24}}><div className="spinner" style={{margin:"0 auto"}} /></div> : (
        <div style={{ border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", overflow:"hidden" }}>
          {keyTypes.length === 0 ? (
            <div style={{ padding:24, textAlign:"center", color:"var(--text-muted)", fontSize:13 }}>
              Nenhum tipo cadastrado. Adicione um acima.
            </div>
          ) : keyTypes.map((kt, i) => (
            <div key={kt.id} style={{
              display:"flex", alignItems:"center", gap:10, padding:"10px 14px",
              borderTop: i > 0 ? "1px solid var(--border)" : undefined,
            }}>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:600 }}>{kt.name}</div>
                {kt.description && <div style={{ fontSize:11, color:"var(--text-muted)" }}>{kt.description}</div>}
              </div>
              <button onClick={() => startEdit(kt)} style={{
                padding:"5px 10px", fontSize:12, fontFamily:"var(--font)",
                background:"transparent", color:"var(--text-muted)",
                border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", cursor:"pointer",
              }}><Pencil size={11} /></button>
              <button onClick={() => handleDelete(kt.id, kt.name)} style={{
                padding:"5px 10px", fontSize:12, fontFamily:"var(--font)",
                background:"var(--danger-dim)", color:"var(--danger)",
                border:"1px solid rgba(240,76,106,0.2)", borderRadius:"var(--radius-sm)", cursor:"pointer",
              }}><Trash2 size={11} /></button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

// ── MANAGE KEYS MODAL (per municipality) ─────────────────────────────────────
function ManageKeysModal({ municipality, onClose }: { municipality: Municipality; onClose: () => void }) {
  const { session } = useAuth();
  const { data: keyTypes } = useKeyTypes();
  const { data: keys, loading, create, remove } = useMunicipalityKeys(municipality.id);
  const [form, setForm] = useState({ key_type_id: "", key_value: "", key_date: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  // Available types = those not yet assigned to this municipality
  const usedTypeIds = new Set(keys.map(k => k.key_type_id));
  const availableTypes = keyTypes.filter(kt => !usedTypeIds.has(kt.id));

  const handleAdd = async () => {
    if (!form.key_type_id) return setErr("Selecione o tipo de chave");
    if (!form.key_value.trim()) return setErr("Informe o valor da chave");
    setSaving(true); setErr("");
    try {
      await create({
        municipality_id: municipality.id,
        key_type_id: form.key_type_id,
        key_value: form.key_value,
        key_date: form.key_date || null,
      });
      const keyTypeName = keyTypes.find(kt => kt.id === form.key_type_id)?.name ?? form.key_type_id;
      await logService.add(
        "key_created",
        session?.user.email ?? "admin",
        `Chave tipo "${keyTypeName}" criada para ${municipality.name} - ${municipality.state}`
      ).catch(() => {});
      setForm({ key_type_id: "", key_value: "", key_date: "" });
      toast.success("Chave adicionada");
    } catch (e) { setErr(e instanceof Error ? e.message : "Erro ao salvar"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (k: MunicipalityKey) => {
    if (!confirm(`Remover chave do tipo "${k.key_type?.name}"?`)) return;
    try {
      await remove(k.id);
      await logService.add(
        "key_deleted",
        session?.user.email ?? "admin",
        `Chave tipo "${k.key_type?.name}" removida de ${municipality.name} - ${municipality.state}`
      ).catch(() => {});
      toast.success("Chave removida");
    }
    catch { toast.error("Erro ao remover"); }
  };

  const inputStyle = {
    background:"var(--surface-2)", border:"1px solid var(--border)",
    borderRadius:"var(--radius-sm)", padding:"9px 12px", color:"var(--text)",
    fontSize:13, fontFamily:"var(--font)", outline:"none",
  } as React.CSSProperties;

  return (
    <Modal title={`Chaves — ${municipality.name}`} onClose={onClose} maxWidth={560}>
      {err && <Alert type="error">{err}</Alert>}
      {/* Add form */}
      {availableTypes.length > 0 ? (
        <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
          <select style={{...inputStyle,flex:"0 0 180px"}} value={form.key_type_id}
            onChange={(e) => setForm(f=>({...f,key_type_id:e.target.value}))}>
            <option value="">Tipo de chave...</option>
            {availableTypes.map(kt => <option key={kt.id} value={kt.id}>{kt.name}</option>)}
          </select>
          <input style={{...inputStyle,flex:1,minWidth:140}} placeholder="Valor da chave"
            value={form.key_value} onChange={(e) => setForm(f=>({...f,key_value:e.target.value}))} />
          <input type="date" style={{...inputStyle,flex:"0 0 150px"}} title="Data de validade (opcional)"
            value={form.key_date} onChange={(e) => setForm(f=>({...f,key_date:e.target.value}))} />
          <button onClick={handleAdd} disabled={saving} style={{
            padding:"9px 14px", fontSize:13, fontWeight:600, fontFamily:"var(--font)",
            background:"var(--accent-dim)", color:"var(--accent)",
            border:"1px solid rgba(0,196,245,0.18)", borderRadius:"var(--radius-sm)",
            cursor:saving?"not-allowed":"pointer",
          }}>
            <Plus size={13} /> Adicionar
          </button>
        </div>
      ) : (
        <div style={{ marginBottom:16, padding:"10px 14px", background:"var(--surface-2)",
          border:"1px solid var(--border)", borderRadius:"var(--radius-sm)",
          fontSize:12, color:"var(--text-muted)" }}>
          {keyTypes.length === 0
            ? "Crie tipos de chave primeiro (botão «Tipos de Chave» na tela principal)."
            : "Todos os tipos disponíveis já foram atribuídos a este município."}
        </div>
      )}
      {/* Keys list */}
      {loading ? <div style={{textAlign:"center",padding:24}}><div className="spinner" style={{margin:"0 auto"}} /></div> : (
        <div style={{ border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", overflow:"hidden" }}>
          {keys.length === 0 ? (
            <div style={{ padding:24, textAlign:"center", color:"var(--text-muted)", fontSize:13 }}>
              Nenhuma chave cadastrada para este município.
            </div>
          ) : keys.map((k, i) => {
            const now0 = new Date(); now0.setHours(0, 0, 0, 0);
            const expired = k.key_date
              ? new Date(new Date(k.key_date + "T00:00:00").getTime() + 30 * 86_400_000) < now0
              : false;
            return (
            <div key={k.id} style={{
              display:"flex", alignItems:"center", gap:10, padding:"11px 14px",
              borderTop: i > 0 ? "1px solid var(--border)" : undefined,
            }}>
              {/* left: badges + value */}
              <div style={{ display:"flex", alignItems:"center", gap:6, flex:1, minWidth:0 }}>
                <Badge variant={expired ? "gold" : k.is_blocked ? "red" : "blue"}>
                  {expired ? "⏰ " : k.is_blocked ? "🔒 " : ""}{k.key_type?.name ?? "—"}
                </Badge>
                <span style={{
                  fontFamily:"var(--mono)", fontSize:12, color:"var(--accent)", letterSpacing:"0.5px",
                  overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
                }}>
                  {k.key_value}
                </span>
              </div>
              {/* right: date + delete */}
              <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
                {k.key_date && (
                  <span style={{ fontSize:11, color:"var(--text-muted)", whiteSpace:"nowrap" }}>
                    {new Date(k.key_date + "T00:00:00").toLocaleDateString("pt-BR")}
                  </span>
                )}
                <button onClick={() => handleDelete(k)} style={{
                  padding:"5px 10px", background:"var(--danger-dim)", color:"var(--danger)",
                  border:"1px solid rgba(240,76,106,0.2)", borderRadius:"var(--radius-sm)",
                  cursor:"pointer", fontSize:12, fontFamily:"var(--font)", flexShrink:0,
                }}><Trash2 size={11} /></button>
              </div>
            </div>
          );})}
        </div>
      )}
    </Modal>
  );
}

// ── MAIN PANEL ────────────────────────────────────────────────────────────────
const EMPTY_FORM: MunicipalityFormData = { name: "", state: "", cnpj: "" };

export default function MunicipalitiesPanel() {
  const { session } = useAuth();
  const { data, loading, create, update, remove, refetch } = useMunicipalities();
  const [search, setSearch] = useState("");
  const [editModal, setEditModal] = useState<"add" | { edit: Municipality } | null>(null);
  const [keysModal, setKeysModal] = useState<Municipality | null>(null);
  const [keyTypesOpen, setKeyTypesOpen] = useState(false);
  const [form, setForm] = useState<MunicipalityFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");

  const set = (k: keyof MunicipalityFormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setForm(EMPTY_FORM); setFormErr(""); setEditModal("add"); };
  const openEdit = (m: Municipality) => { setForm({ name:m.name, state:m.state, cnpj:m.cnpj ?? "" }); setFormErr(""); setEditModal({ edit:m }); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.state.trim()) return setFormErr("Nome e estado obrigatórios");
    if (form.state.length !== 2) return setFormErr("Estado deve ter 2 letras");
    setSaving(true); setFormErr("");
    try {
      if (editModal === "add") {
        await create(form);
        await logService.add(
          "municipality_created",
          session?.user.email ?? "admin",
          `Município "${form.name} - ${form.state}" criado`
        ).catch(() => {});
        toast.success("Município criado!");
      } else if (editModal && "edit" in editModal) {
        await update(editModal.edit.id, form);
        toast.success("Atualizado!");
      }
      setEditModal(null);
    } catch (e) { setFormErr(e instanceof Error ? e.message : "Erro"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remover "${name}"?`)) return;
    try {
      await remove(id);
      await logService.add(
        "municipality_deleted",
        session?.user.email ?? "admin",
        `Município "${name}" excluído`
      ).catch(() => {});
      toast.success("Município removido");
    }
    catch (e) { toast.error(e instanceof Error ? e.message : "Erro"); }
  };

  const filtered = data.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.state.toLowerCase().includes(search.toLowerCase())
  );

  const iconBtn = (onClick: () => void, icon: React.ReactNode, color: string, bg = "transparent") => (
    <button onClick={onClick} style={{
      display:"inline-flex",alignItems:"center",justifyContent:"center",
      padding:"6px 10px", borderRadius:"var(--radius-sm)",
      border:"1px solid var(--border)", background:bg, color, cursor:"pointer",
    }}>{icon}</button>
  );

  return (
    <div>
      <PageHeader
        title="Municípios"
        subtitle={`${data.length} cadastrados`}
        action={
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={() => setKeyTypesOpen(true)} style={{
              display:"flex",alignItems:"center",gap:7,padding:"8px 14px",fontSize:13,fontWeight:600,
              fontFamily:"var(--font)",background:"var(--gold-dim)",color:"var(--gold)",
              border:"1px solid rgba(245,166,35,0.2)",borderRadius:"var(--radius-sm)",cursor:"pointer",
            }}>
              <Settings size={13} /> Tipos de Chave
            </button>
            <button onClick={openAdd} style={{
              display:"flex",alignItems:"center",gap:7,padding:"8px 14px",fontSize:13,fontWeight:600,
              fontFamily:"var(--font)",background:"var(--accent-dim)",color:"var(--accent)",
              border:"1px solid rgba(0,196,245,0.18)",borderRadius:"var(--radius-sm)",cursor:"pointer",
            }}>
              <Plus size={13} /> Adicionar
            </button>
          </div>
        }
      />

      <div style={{ marginBottom:16 }}>
        <input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)}
          style={{ background:"var(--surface-2)",border:"1px solid var(--border)",borderRadius:"var(--radius-sm)",
            padding:"8px 14px",color:"var(--text)",fontSize:13,fontFamily:"var(--font)",outline:"none",width:260 }} />
      </div>

      {loading ? <div style={{display:"flex",justifyContent:"center",padding:60}}><div className="spinner"/></div> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Estado</th><th>Chaves</th><th>Ações</th></tr></thead>
            <tbody>
              {filtered.length === 0 && <EmptyState icon="🏙️" message="Nenhum município" />}
              {filtered.map(m => {
                const keys = m.municipality_keys ?? [];
                const now0 = new Date(); now0.setHours(0, 0, 0, 0);
                const keyIsExpired = (k: MunicipalityKey) => {
                  if (!k.key_date) return false;
                  const expiry = new Date(new Date(k.key_date + "T00:00:00").getTime() + 30 * 86_400_000);
                  return expiry < now0;
                };
                return (
                  <tr key={m.id}>
                    <td style={{ fontWeight:600 }}>{m.name}</td>
                    <td><Badge variant="blue">{m.state}</Badge></td>
                    <td>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                        {keys.length === 0
                          ? <span style={{ fontSize:12, color:"var(--text-muted)" }}>Sem chaves</span>
                          : keys.map(k => {
                            const expired = keyIsExpired(k);
                            return (
                              <span key={k.id} style={{
                                display:"inline-flex",alignItems:"center",gap:5,
                                padding:"3px 9px",borderRadius:100,fontSize:11,fontWeight:600,
                                background: expired ? "var(--gold-dim)" : k.is_blocked ? "var(--danger-dim)" : "var(--success-dim)",
                                color: expired ? "var(--gold)" : k.is_blocked ? "var(--danger)" : "var(--success)",
                                border:`1px solid ${expired ? "rgba(245,166,35,0.2)" : k.is_blocked ? "rgba(240,76,106,0.2)" : "rgba(0,212,138,0.2)"}`,
                              }}>
                                {k.key_type?.name ?? "?"}
                                {expired ? " ⏰" : k.is_blocked ? " 🔒" : ""}
                              </span>
                            );
                          })
                        }
                      </div>
                    </td>
                    <td>
                      <div style={{ display:"flex", gap:6 }}>
                        <button onClick={() => setKeysModal(m)} style={{
                          display:"inline-flex",alignItems:"center",gap:5,padding:"6px 11px",fontSize:12,
                          fontWeight:600,fontFamily:"var(--font)",background:"var(--accent-dim)",color:"var(--accent)",
                          border:"1px solid rgba(0,196,245,0.18)",borderRadius:"var(--radius-sm)",cursor:"pointer",
                        }}><Key size={12}/> Chaves</button>
                        {iconBtn(() => openEdit(m), <Pencil size={13}/>, "var(--text-muted)")}
                        {iconBtn(() => handleDelete(m.id, m.name), <Trash2 size={13}/>, "var(--danger)")}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit/Add Municipality Modal */}
      {editModal && (
        <Modal title={editModal === "add" ? "Novo Município" : "Editar Município"} onClose={() => setEditModal(null)}
          footer={<>
            <button onClick={() => setEditModal(null)} style={{
              padding:"8px 16px",fontSize:13,fontWeight:600,fontFamily:"var(--font)",
              background:"transparent",color:"var(--text-muted)",border:"1px solid var(--border)",
              borderRadius:"var(--radius-sm)",cursor:"pointer",
            }}>Cancelar</button>
            <button onClick={handleSave} disabled={saving} style={{
              padding:"8px 18px",fontSize:13,fontWeight:600,fontFamily:"var(--font)",
              background:"var(--accent-dim)",color:"var(--accent)",border:"1px solid rgba(0,196,245,0.18)",
              borderRadius:"var(--radius-sm)",cursor:saving?"not-allowed":"pointer",opacity:saving?0.6:1,
            }}>{saving ? "Salvando..." : "Salvar"}</button>
          </>}>
          {formErr && <Alert type="error">{formErr}</Alert>}
          <div className="field-row">
            <div className="field">
              <label>Nome *</label>
              <input placeholder="São Paulo" value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="field">
              <label>Estado * (2 letras)</label>
              <input placeholder="SP" value={form.state}
                onChange={(e) => set("state", e.target.value.toUpperCase())} maxLength={2} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>CNPJ</label>
              <input placeholder="00.000.000/0000-00" value={form.cnpj ?? ""}
                onChange={(e) => set("cnpj", e.target.value)} maxLength={18} />
            </div>
          </div>
        </Modal>
      )}

      {keyTypesOpen && <KeyTypesModal onClose={() => setKeyTypesOpen(false)} />}
      {keysModal && <ManageKeysModal municipality={keysModal} onClose={() => { setKeysModal(null); refetch(); }} />}
    </div>
  );
}
