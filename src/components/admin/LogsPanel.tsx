"use client";

import { useState } from "react";
import { RefreshCw, Trash2, X, FileBarChart } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import ReportModal from "@/components/admin/ReportModal";
import { useLogs } from "@/hooks/useLogs";
import { logService } from "@/services/logs.service";
import { formatDate } from "@/lib/utils";
import { LOG_TYPES } from "@/lib/constants";

const inputStyle: React.CSSProperties = {
  background: "var(--surface-2)", border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)", padding: "8px 12px", color: "var(--text)",
  fontSize: 13, fontFamily: "var(--font)", outline: "none",
};

export default function LogsPanel() {
  const { data, loading, refetch } = useLogs();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  const handleClear = async () => {
    if (!confirm("Apagar todos os logs? Esta ação não pode ser desfeita.")) return;
    try {
      await logService.deleteAll();
      await refetch();
      toast.success("Logs apagados");
    } catch {
      toast.error("Erro ao apagar logs");
    }
  };

  const clearFilters = () => { setSearch(""); setTypeFilter(""); setDateFilter(""); };
  const hasFilters = search || typeFilter || dateFilter;

  const filtered = data.filter((log) => {
    if (typeFilter && log.type !== typeFilter) return false;
    if (dateFilter) {
      const logDate = new Date(log.created_at).toISOString().slice(0, 10);
      if (logDate !== dateFilter) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      if (
        !log.user_email.toLowerCase().includes(q) &&
        !(log.description ?? "").toLowerCase().includes(q)
      ) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHeader
        title="Logs do Sistema"
        subtitle={`${filtered.length} de ${data.length} eventos`}
        action={
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setReportOpen(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 13px", fontSize: 13, fontWeight: 600,
                fontFamily: "var(--font)",
                background: "var(--accent-dim)", color: "var(--accent)",
                border: "1px solid rgba(0,196,245,0.18)",
                borderRadius: "var(--radius-sm)", cursor: "pointer",
              }}
            >
              <FileBarChart size={13} /> Relatório
            </button>
            <button
              onClick={refetch}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 13px", fontSize: 13, fontWeight: 600,
                fontFamily: "var(--font)",
                background: "transparent", color: "var(--text-muted)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)", cursor: "pointer",
              }}
            >
              <RefreshCw size={13} /> Atualizar
            </button>
            <button
              onClick={handleClear}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 13px", fontSize: 13, fontWeight: 600,
                fontFamily: "var(--font)",
                background: "var(--danger-dim)", color: "var(--danger)",
                border: "1px solid rgba(240,76,106,0.2)",
                borderRadius: "var(--radius-sm)", cursor: "pointer",
              }}
            >
              <Trash2 size={13} /> Limpar
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <input
          placeholder="Buscar usuário ou descrição..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ ...inputStyle, width: 260 }}
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          style={{ ...inputStyle, width: 160 }}
        >
          <option value="">Todos os tipos</option>
          {Object.entries(LOG_TYPES).map(([key, cfg]) => (
            <option key={key} value={key}>{cfg.label}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          style={{ ...inputStyle, width: 160, colorScheme: "dark" }}
        />
        {hasFilters && (
          <button
            onClick={clearFilters}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              padding: "8px 12px", fontSize: 12, fontWeight: 600,
              fontFamily: "var(--font)", background: "transparent",
              color: "var(--text-muted)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)", cursor: "pointer",
            }}
          >
            <X size={12} /> Limpar filtros
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
          <div className="spinner" />
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Usuário</th>
                <th>Descrição</th>
                <th>Data/Hora</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <EmptyState
                  icon="📋"
                  message={hasFilters ? "Nenhum log encontrado para os filtros aplicados." : "Nenhum evento registrado"}
                />
              )}
              {filtered.map((log) => {
                const cfg = LOG_TYPES[log.type as keyof typeof LOG_TYPES] ?? { label: log.type, variant: "gray" };
                return (
                  <tr key={log.id}>
                    <td>
                      <Badge variant={cfg.variant as "blue" | "gold" | "green" | "red" | "gray"}>
                        {cfg.label}
                      </Badge>
                    </td>
                    <td style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{log.user_email}</td>
                    <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{log.description}</td>
                    <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{formatDate(log.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {reportOpen && <ReportModal onClose={() => setReportOpen(false)} />}
    </div>
  );
}
