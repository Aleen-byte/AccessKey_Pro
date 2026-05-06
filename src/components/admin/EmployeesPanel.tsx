"use client";
import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, MapPin, X, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Alert from "@/components/ui/Alert";
import { useEmployees } from "@/hooks/useEmployees";
import { useKeyTypes } from "@/hooks/useKeyTypes";
import { municipalityService } from "@/services/municipalities.service";
import { municipalityKeyService } from "@/services/municipalityKeys.service";
import { employeeMunicipalityService } from "@/services/employeeMunicipalities.service";
import { logService } from "@/services/logs.service";
import { useAuth } from "@/contexts/auth.context";
import { formatCPF, formatPhone } from "@/lib/utils";
import type { Employee, EmployeeFormData, Municipality, EmployeeMunicipality, MunicipalityKey } from "@/types";

const EMPTY_FORM: EmployeeFormData = { name:"", email:"", cpf:"", phone:"", role:"employee" };

// ── MANAGE MUNICIPALITIES MODAL ───────────────────────────────────────────────
function ManageMunicipalitiesModal({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const { session } = useAuth();
  const { data: keyTypes } = useKeyTypes();
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [links, setLinks] = useState<EmployeeMunicipality[]>([]);
  const [availableKeys, setAvailableKeys] = useState<Record<string, MunicipalityKey[]>>({});
  const [form, setForm] = useState({ municipality_id:"", allowed_key_type_id:"" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const loadLinks = async () => {
    const data = await employeeMunicipalityService.listByEmployee(employee.id);
    setLinks(data);
  };

  useEffect(() => {
    municipalityService.list().then(setMunicipalities).catch(()=>{});
    loadLinks();
  }, [employee.id]);

  // When municipality changes, load its available key types
  useEffect(() => {
    if (!form.municipality_id) return;
    if (availableKeys[form.municipality_id]) return;
    municipalityKeyService.listByMunicipality(form.municipality_id).then(keys => {
      setAvailableKeys(prev => ({ ...prev, [form.municipality_id]: keys }));
    });
  }, [form.municipality_id]);

  const muniKeys = availableKeys[form.municipality_id] ?? [];

  const handleAdd = async () => {
    if (!form.municipality_id) return setErr("Selecione um município");
    const duplicate = links.some(
      l => l.municipality_id === form.municipality_id &&
           (l.allowed_key_type_id ?? "") === (form.allowed_key_type_id ?? "")
    );
    if (duplicate) return setErr("Este funcionário já possui acesso a essa chave neste município");
    setSaving(true); setErr("");
    try {
      await employeeMunicipalityService.add({
        employee_id: employee.id,
        municipality_id: form.municipality_id,
        allowed_key_type_id: form.allowed_key_type_id || null,
      });
      const muniName = municipalities.find(m => m.id === form.municipality_id)?.name ?? form.municipality_id;
      const keyTypeName = keyTypes.find(kt => kt.id === form.allowed_key_type_id)?.name;
      await logService.add(
        "employee_municipality_assigned",
        session?.user.email ?? "admin",
        `Município "${muniName}" atribuído ao funcionário "${employee.name}"${keyTypeName ? ` com chave tipo "${keyTypeName}"` : ""}`
      ).catch(() => {});
      await loadLinks();
      setForm({ municipality_id:"", allowed_key_type_id:"" });
      toast.success("Município associado");
    } catch (e) { setErr(e instanceof Error ? e.message : "Erro"); }
    finally { setSaving(false); }
  };

  const handleUpdateKeyType = async (link: EmployeeMunicipality, keyTypeId: string) => {
    const duplicate = links.some(
      l => l.id !== link.id &&
           l.municipality_id === link.municipality_id &&
           (l.allowed_key_type_id ?? "") === (keyTypeId ?? "")
    );
    if (duplicate) { toast.error("Este funcionário já possui acesso a essa chave neste município"); return; }
    try {
      await employeeMunicipalityService.updateKeyType(link.id, keyTypeId || null);
      await loadLinks();
      toast.success("Tipo de chave atualizado");
    } catch { toast.error("Erro ao atualizar"); }
  };

  const handleRemove = async (link: EmployeeMunicipality) => {
    if (!confirm(`Remover "${link.municipality?.name}" deste funcionário?`)) return;
    try {
      await employeeMunicipalityService.delete(link.id);
      await logService.add(
        "employee_municipality_removed",
        session?.user.email ?? "admin",
        `Município "${link.municipality?.name}" removido do funcionário "${employee.name}"`
      ).catch(() => {});
      await loadLinks();
      toast.success("Município removido");
    } catch { toast.error("Erro ao remover"); }
  };

  const inputStyle = {
    background:"var(--surface-2)", border:"1px solid var(--border)", borderRadius:"var(--radius-sm)",
    padding:"8px 12px", color:"var(--text)", fontSize:13, fontFamily:"var(--font)", outline:"none",
  } as React.CSSProperties;

  return (
    <Modal title={`Municípios — ${employee.name}`} onClose={onClose} maxWidth={580}>
      {err && <Alert type="error">{err}</Alert>}

      {/* Add link */}
      {municipalities.length === 0 ? (
        <div style={{ marginBottom:16, padding:"10px 14px", background:"var(--surface-2)",
          border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", fontSize:12, color:"var(--text-muted)" }}>
          Nenhum município cadastrado.
        </div>
      ) : (
        <div style={{ marginBottom:16 }}>
          <p style={{ fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.7px", color:"var(--text-muted)", marginBottom:8 }}>
            Adicionar Município
          </p>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <select style={{...inputStyle,flex:"0 0 170px"}} value={form.municipality_id}
              onChange={(e) => setForm(f=>({...f,municipality_id:e.target.value,allowed_key_type_id:""}))}>
              <option value="">Selecione...</option>
              {municipalities.map(m => <option key={m.id} value={m.id}>{m.name} — {m.state}</option>)}
            </select>
            <select style={{...inputStyle,flex:"0 0 170px"}} value={form.allowed_key_type_id}
              disabled={!form.municipality_id || muniKeys.length === 0}
              onChange={(e) => setForm(f=>({...f,allowed_key_type_id:e.target.value}))}>
              <option value="">Sem chave atribuída</option>
              {muniKeys.map(k => <option key={k.id} value={k.key_type_id}>{k.key_type?.name ?? k.key_type_id}</option>)}
            </select>
            <button onClick={handleAdd} disabled={saving} style={{
              display:"flex",alignItems:"center",gap:6,padding:"8px 14px",fontSize:13,fontWeight:600,
              fontFamily:"var(--font)",background:"var(--accent-dim)",color:"var(--accent)",
              border:"1px solid rgba(0,196,245,0.18)",borderRadius:"var(--radius-sm)",
              cursor:saving?"not-allowed":"pointer",
            }}><Plus size={13}/> Associar</button>
          </div>
          {form.municipality_id && muniKeys.length === 0 && (
            <p style={{ fontSize:11, color:"var(--text-muted)", marginTop:6 }}>
              Este município não possui chaves cadastradas ainda.
            </p>
          )}
        </div>
      )}

      {/* Current links */}
      <p style={{ fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.7px", color:"var(--text-muted)", marginBottom:8 }}>
        Municípios Associados ({links.length})
      </p>
      <div style={{ border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", overflow:"hidden" }}>
        {links.length === 0 ? (
          <div style={{ padding:20, textAlign:"center", color:"var(--text-muted)", fontSize:13 }}>
            Sem municípios associados.
          </div>
        ) : links.map((link, i) => {
          // load keys for this municipality on demand
          const mKeys = availableKeys[link.municipality_id];
          if (!mKeys) {
            municipalityKeyService.listByMunicipality(link.municipality_id).then(keys => {
              setAvailableKeys(prev => ({ ...prev, [link.municipality_id]: keys }));
            });
          }
          return (
            <div key={link.id} style={{
              display:"flex",alignItems:"center",gap:10,padding:"11px 14px",
              borderTop: i>0?"1px solid var(--border)":undefined,
            }}>
              <MapPin size={14} style={{ color:"var(--accent)",flexShrink:0 }}/>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:600 }}>{link.municipality?.name} — {link.municipality?.state}</div>
              </div>
              <select
                value={link.allowed_key_type_id ?? ""}
                onChange={(e) => handleUpdateKeyType(link, e.target.value)}
                style={{...inputStyle,width:160,padding:"6px 10px",fontSize:12}}
              >
                <option value="">Sem chave</option>
                {(mKeys ?? []).map(k => (
                  <option key={k.id} value={k.key_type_id}>{k.key_type?.name ?? "Tipo"}</option>
                ))}
              </select>
              <button onClick={() => handleRemove(link)} style={{
                display:"inline-flex",alignItems:"center",justifyContent:"center",
                padding:"6px 9px",background:"var(--danger-dim)",color:"var(--danger)",
                border:"1px solid rgba(240,76,106,0.2)",borderRadius:"var(--radius-sm)",cursor:"pointer",
              }}><X size={12}/></button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

// ── MAIN PANEL ────────────────────────────────────────────────────────────────
export default function EmployeesPanel() {
  const { session } = useAuth();
  const { data, loading, create, update, remove } = useEmployees();
  const [search, setSearch] = useState("");
  const [revealedCpfs, setRevealedCpfs] = useState<Set<string>>(new Set());
  const [editModal, setEditModal] = useState<"add" | { edit: Employee } | null>(null);
  const [muniModal, setMuniModal] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");

  const set = (k: keyof EmployeeFormData, v: string) => setForm(f=>({...f,[k]:v}));
  const toggleCpf = (id: string) => setRevealedCpfs(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const openAdd = () => { setForm(EMPTY_FORM); setFormErr(""); setEditModal("add"); };
  const openEdit = (emp: Employee) => {
    setForm({ name:emp.name,email:emp.email,cpf:emp.cpf,phone:emp.phone ?? "",role:emp.role });
    setFormErr(""); setEditModal({ edit:emp });
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.cpf) return setFormErr("Nome, email e CPF são obrigatórios");
    setSaving(true); setFormErr("");
    try {
      if (editModal === "add") {
        await create(form);
        await logService.add(
          "employee_created",
          session?.user.email ?? "admin",
          `Funcionário "${form.name}" (${form.email}) criado`
        ).catch(() => {});
        toast.success("Funcionário cadastrado!");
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
        "employee_deleted",
        session?.user.email ?? "admin",
        `Funcionário "${name}" excluído`
      ).catch(() => {});
      toast.success("Funcionário removido");
    }
    catch { toast.error("Erro ao remover"); }
  };

  const filtered = data.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase()) ||
    e.cpf?.includes(search)
  );

  return (
    <div>
      <PageHeader title="Funcionários" subtitle={`${data.length} cadastrados`}
        action={
          <button onClick={openAdd} style={{
            display:"flex",alignItems:"center",gap:7,padding:"8px 15px",fontSize:13,fontWeight:600,
            fontFamily:"var(--font)",background:"var(--accent-dim)",color:"var(--accent)",
            border:"1px solid rgba(0,196,245,0.18)",borderRadius:"var(--radius-sm)",cursor:"pointer",
          }}><Plus size={14}/> Adicionar</button>
        }
      />

      <div style={{ marginBottom:16 }}>
        <input placeholder="Buscar por nome, email ou CPF..." value={search}
          onChange={(e)=>setSearch(e.target.value)}
          style={{ background:"var(--surface-2)",border:"1px solid var(--border)",borderRadius:"var(--radius-sm)",
            padding:"8px 14px",color:"var(--text)",fontSize:13,fontFamily:"var(--font)",outline:"none",width:300 }} />
      </div>

      {loading ? <div style={{display:"flex",justifyContent:"center",padding:60}}><div className="spinner"/></div> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Email</th><th>CPF</th><th>Municípios</th><th>Perfil</th><th>Ações</th></tr></thead>
            <tbody>
              {filtered.length === 0 && <EmptyState icon="👤" message="Nenhum funcionário" />}
              {filtered.map(emp => {
                const muniCount = emp.employee_municipalities?.length ?? 0;
                return (
                  <tr key={emp.id}>
                    <td style={{ fontWeight:600 }}>{emp.name}</td>
                    <td style={{ color:"var(--text-muted)",fontSize:13 }}>{emp.email}</td>
                    <td style={{ fontFamily:"var(--mono)",fontSize:12 }}>
                      <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                        <span>{revealedCpfs.has(emp.id) ? emp.cpf : "•••.•••.•••-••"}</span>
                        <button onClick={() => toggleCpf(emp.id)} style={{
                          display:"inline-flex",alignItems:"center",padding:"2px 4px",background:"transparent",
                          border:"none",cursor:"pointer",color:"var(--text-muted)",
                        }}>
                          {revealedCpfs.has(emp.id) ? <EyeOff size={12}/> : <Eye size={12}/>}
                        </button>
                      </div>
                    </td>
                    <td>
                      <button onClick={() => setMuniModal(emp)} style={{
                        display:"inline-flex",alignItems:"center",gap:5,padding:"4px 10px",fontSize:12,
                        fontWeight:600,fontFamily:"var(--font)",background:"var(--accent-dim)",color:"var(--accent)",
                        border:"1px solid rgba(0,196,245,0.18)",borderRadius:"var(--radius-sm)",cursor:"pointer",
                      }}><MapPin size={11}/> {muniCount} município{muniCount !== 1 ? "s" : ""}</button>
                    </td>
                    <td><Badge variant={emp.role==="admin"?"gold":"blue"}>{emp.role==="admin"?"Admin":"Funcionário"}</Badge></td>
                    <td>
                      <div style={{ display:"flex",gap:6 }}>
                        <button onClick={() => openEdit(emp)} style={{
                          padding:"6px 10px",border:"1px solid var(--border)",background:"transparent",
                          color:"var(--text-muted)",borderRadius:"var(--radius-sm)",cursor:"pointer",
                        }}><Pencil size={13}/></button>
                        <button onClick={() => handleDelete(emp.id, emp.name)} style={{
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

      {editModal && (
        <Modal title={editModal==="add"?"Novo Funcionário":"Editar Funcionário"} onClose={()=>setEditModal(null)}
          footer={<>
            <button onClick={()=>setEditModal(null)} style={{
              padding:"8px 16px",fontSize:13,fontWeight:600,fontFamily:"var(--font)",
              background:"transparent",color:"var(--text-muted)",border:"1px solid var(--border)",
              borderRadius:"var(--radius-sm)",cursor:"pointer",
            }}>Cancelar</button>
            <button onClick={handleSave} disabled={saving} style={{
              padding:"8px 18px",fontSize:13,fontWeight:600,fontFamily:"var(--font)",
              background:"var(--accent-dim)",color:"var(--accent)",border:"1px solid rgba(0,196,245,0.18)",
              borderRadius:"var(--radius-sm)",cursor:saving?"not-allowed":"pointer",opacity:saving?0.6:1,
            }}>{saving?"Salvando...":"Salvar"}</button>
          </>}>
          {formErr && <Alert type="error">{formErr}</Alert>}
          <div className="field-row">
            <div className="field"><label>Nome *</label>
              <input placeholder="João Silva" value={form.name} onChange={e=>set("name",e.target.value)}/></div>
            <div className="field"><label>CPF *</label>
              <input placeholder="000.000.000-00" value={form.cpf}
                onChange={e=>set("cpf",formatCPF(e.target.value))} maxLength={14}/></div>
          </div>
          <div className="field"><label>Email *</label>
            <input type="email" placeholder="joao@email.com" value={form.email} onChange={e=>set("email",e.target.value)}/></div>
          <div className="field-row">
            <div className="field"><label>Telefone</label>
              <input placeholder="(11) 99999-9999" value={form.phone}
                onChange={e=>set("phone",formatPhone(e.target.value))} maxLength={15}/></div>
            <div className="field"><label>Perfil</label>
              <select value={form.role} onChange={e=>set("role",e.target.value)}>
                <option value="employee">Funcionário</option>
                <option value="admin">Admin</option>
              </select></div>
          </div>
        </Modal>
      )}

      {muniModal && <ManageMunicipalitiesModal employee={muniModal} onClose={() => setMuniModal(null)} />}
    </div>
  );
}
