"use client";

import { useState } from "react";
import { Download, FileText, Calendar } from "lucide-react";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { logService } from "@/services/logs.service";
import { municipalityKeyService } from "@/services/municipalityKeys.service";
import { LOG_TYPES } from "@/lib/constants";
import type { Log } from "@/types";

// ─────────────────────────────────────────────────────────────────────────────

interface ReportStats {
  total: number;
  byType: Record<string, number>;
  municipalitiesCreated: number;
  municipalitiesDeleted: number;
  keysCreated: number;
  keysDeleted: number;
  keysBlocked: number;
  keysUnblocked: number;
  keysExpired: number;
  // expiração calculada por data real (independe de logs)
  keysExpiredInPeriod: number;   // expiraram dentro do período
  keysExpiredBefore: number;     // já estavam expiradas antes do período
  totalExpiredNow: number;       // total atualmente expiradas
  employeesCreated: number;
  employeesDeleted: number;
  municipalitiesAssigned: number;
  municipalitiesRemoved: number;
  logins: number;
  failedLogins: number;
  keyAccesses: number;
}

function buildStats(
  logs: Log[],
  keyExpiry: { inPeriod: number; before: number; totalNow: number }
): ReportStats {
  const byType: Record<string, number> = {};
  logs.forEach(l => { byType[l.type] = (byType[l.type] ?? 0) + 1; });
  const c = (t: string) => byType[t] ?? 0;
  return {
    total: logs.length,
    byType,
    municipalitiesCreated: c("municipality_created"),
    municipalitiesDeleted: c("municipality_deleted"),
    keysCreated: c("key_created"),
    keysDeleted: c("key_deleted"),
    keysBlocked: c("key_blocked"),
    keysUnblocked: c("key_unblocked"),
    keysExpired: c("key_expired"),
    keysExpiredInPeriod: keyExpiry.inPeriod,
    keysExpiredBefore: keyExpiry.before,
    totalExpiredNow: keyExpiry.totalNow,
    employeesCreated: c("employee_created"),
    employeesDeleted: c("employee_deleted"),
    municipalitiesAssigned: c("employee_municipality_assigned"),
    municipalitiesRemoved: c("employee_municipality_removed"),
    logins: c("login"),
    failedLogins: c("failed_login"),
    keyAccesses: c("key_access"),
  };
}

function cleanDesc(description: string | null | undefined): string {
  return (description ?? "").replace(/\s*\[key:[^\]]+\]/g, "").trim();
}

function exportCSV(logs: Log[], from: string, to: string) {
  const header = "Tipo,Usuário,Descrição,Data/Hora\n";
  const rows = logs.map(l => {
    const type = LOG_TYPES[l.type as keyof typeof LOG_TYPES]?.label ?? l.type;
    const date = new Date(l.created_at).toLocaleString("pt-BR");
    const desc = `"${cleanDesc(l.description).replace(/"/g, '""')}"`;
    return `${type},${l.user_email},${desc},${date}`;
  });
  const csv = header + rows.join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `relatorio_${from}_${to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────────────────────

const cardStyle: React.CSSProperties = {
  background: "var(--surface-2)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)",
  padding: "14px 18px",
};

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.7px",
  color: "var(--text-muted)",
  marginBottom: 4,
};

const valueStyle: React.CSSProperties = {
  fontSize: 26,
  fontWeight: 700,
  color: "var(--text)",
  lineHeight: 1,
};

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div style={cardStyle}>
      <div style={labelStyle}>{label}</div>
      <div style={{ ...valueStyle, color: color ?? "var(--text)" }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ReportModal({ onClose }: { onClose: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  const defaultFrom = firstOfMonth.toISOString().slice(0, 10);

  const [mode, setMode] = useState<"month" | "custom">("month");
  const [monthValue, setMonthValue] = useState(today.slice(0, 7)); // YYYY-MM
  const [customFrom, setCustomFrom] = useState(defaultFrom);
  const [customTo, setCustomTo] = useState(today);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<Log[] | null>(null);
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [dateRange, setDateRange] = useState<{ from: string; to: string } | null>(null);

  const getRange = (): { from: string; to: string } => {
    if (mode === "month") {
      const [y, m] = monthValue.split("-").map(Number);
      const from = `${y}-${String(m).padStart(2, "0")}-01`;
      const lastDay = new Date(y, m, 0).getDate();
      const to = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      return { from, to };
    }
    return { from: customFrom, to: customTo };
  };

  const handleGenerate = async () => {
    const { from, to } = getRange();
    if (from > to) return toast.error("Data inicial deve ser anterior à data final");
    setLoading(true);
    try {
      const [data, allKeys] = await Promise.all([
        logService.listByDateRange(from, to),
        municipalityKeyService.listAll(),
      ]);

      const today0 = new Date(); today0.setHours(0, 0, 0, 0);
      const fromDate = new Date(from + "T00:00:00");
      const toDate = new Date(to + "T00:00:00"); toDate.setHours(23, 59, 59, 999);

      let inPeriod = 0, before = 0, totalNow = 0;
      allKeys.forEach(k => {
        if (!k.key_date) return;
        const expiry = new Date(new Date(k.key_date + "T00:00:00").getTime() + 30 * 86_400_000);
        if (expiry < today0) totalNow++;
        if (expiry >= fromDate && expiry <= toDate) inPeriod++;
        else if (expiry < fromDate) before++;
      });

      setLogs(data);
      setStats(buildStats(data, { inPeriod, before, totalNow }));
      setDateRange({ from, to });
    } catch {
      toast.error("Erro ao gerar relatório");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!logs || !dateRange) return;
    exportCSV(logs, dateRange.from, dateRange.to);
    toast.success("CSV exportado");
  };

  const inputStyle: React.CSSProperties = {
    background: "var(--surface-2)", border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)", padding: "8px 12px", color: "var(--text)",
    fontSize: 13, fontFamily: "var(--font)", outline: "none",
  };

  const tabBtn = (active: boolean, onClick: () => void, label: string) => (
    <button onClick={onClick} style={{
      padding: "7px 16px", fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
      borderRadius: "var(--radius-sm)", cursor: "pointer",
      background: active ? "var(--accent-dim)" : "transparent",
      color: active ? "var(--accent)" : "var(--text-muted)",
      border: active ? "1px solid rgba(0,196,245,0.18)" : "1px solid var(--border)",
    }}>{label}</button>
  );

  const sectionTitle = (title: string) => (
    <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.7px",
      color: "var(--text-muted)", marginBottom: 10, marginTop: 20 }}>
      {title}
    </div>
  );

  const grid = (cols: number) => ({
    display: "grid",
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gap: 10,
  } as React.CSSProperties);

  return (
    <Modal
      title="Relatório de Atividades"
      onClose={onClose}
      maxWidth={700}
      scrollable
      footer={
        stats ? (
          <button onClick={handleExport} style={{
            display: "inline-flex", alignItems: "center", gap: 7,
            padding: "8px 18px", fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
            background: "var(--success-dim)", color: "var(--success)",
            border: "1px solid rgba(0,212,138,0.2)", borderRadius: "var(--radius-sm)", cursor: "pointer",
          }}>
            <Download size={14} /> Exportar CSV
          </button>
        ) : undefined
      }
    >
      {/* Period selector */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, alignItems: "center", flexWrap: "wrap" }}>
        {tabBtn(mode === "month", () => setMode("month"), "Mensal")}
        {tabBtn(mode === "custom", () => setMode("custom"), "Intervalo")}

        {mode === "month" ? (
          <input
            type="month"
            value={monthValue}
            max={today.slice(0, 7)}
            onChange={e => setMonthValue(e.target.value)}
            style={{ ...inputStyle, colorScheme: "dark", width: 160 }}
          />
        ) : (
          <>
            <input type="date" value={customFrom} max={today}
              onChange={e => setCustomFrom(e.target.value)}
              style={{ ...inputStyle, colorScheme: "dark", width: 150 }} />
            <span style={{ color: "var(--text-muted)", fontSize: 13 }}>até</span>
            <input type="date" value={customTo} max={today}
              onChange={e => setCustomTo(e.target.value)}
              style={{ ...inputStyle, colorScheme: "dark", width: 150 }} />
          </>
        )}

        <button onClick={handleGenerate} disabled={loading} style={{
          display: "inline-flex", alignItems: "center", gap: 7,
          padding: "8px 18px", fontSize: 13, fontWeight: 600, fontFamily: "var(--font)",
          background: "var(--accent-dim)", color: "var(--accent)",
          border: "1px solid rgba(0,196,245,0.18)", borderRadius: "var(--radius-sm)",
          cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1,
        }}>
          <FileText size={14} /> {loading ? "Gerando..." : "Gerar"}
        </button>
      </div>

      {/* Period label */}
      {dateRange && (
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 16,
          padding: "8px 14px", background: "var(--surface-2)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--text-muted)" }}>
          <Calendar size={13} />
          {new Date(dateRange.from + "T12:00:00").toLocaleDateString("pt-BR")}
          {" — "}
          {new Date(dateRange.to + "T12:00:00").toLocaleDateString("pt-BR")}
          <span style={{ marginLeft: "auto", fontWeight: 700, color: "var(--text)" }}>
            {stats?.total} eventos
          </span>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <>
          {sectionTitle("Resumo Geral")}
          <div style={grid(4)}>
            <StatCard label="Total de Eventos" value={stats.total} />
            <StatCard label="Acessos a Chaves" value={stats.keyAccesses} color="var(--gold)" />
            <StatCard label="Logins" value={stats.logins} color="var(--accent)" />
            <StatCard label="Falhas de Login" value={stats.failedLogins} color="var(--danger)" />
          </div>

          {sectionTitle("Municípios")}
          <div style={grid(3)}>
            <StatCard label="Criados" value={stats.municipalitiesCreated} color="var(--success)" />
            <StatCard label="Excluídos" value={stats.municipalitiesDeleted} color="var(--danger)" />
            <StatCard label="Atribuições" value={stats.municipalitiesAssigned} color="var(--accent)" />
          </div>

          {sectionTitle("Chaves")}
          <div style={grid(3)}>
            <StatCard label="Criadas" value={stats.keysCreated} color="var(--success)" />
            <StatCard label="Excluídas" value={stats.keysDeleted} color="var(--danger)" />
            <StatCard label="Bloqueadas" value={stats.keysBlocked} color="var(--gold)" />
            <StatCard label="Desbloqueadas" value={stats.keysUnblocked} color="var(--success)" />
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.7px",
            color: "var(--text-muted)", margin: "14px 0 10px" }}>
            Expiração de Chaves
          </div>
          <div style={grid(3)}>
            <StatCard label="Expiraram no período" value={stats.keysExpiredInPeriod} color="var(--danger)" />
            <StatCard label="Já expiradas antes do período" value={stats.keysExpiredBefore} color="var(--gold)" />
            <StatCard label="Total expiradas hoje" value={stats.totalExpiredNow} color="var(--danger)" />
          </div>

          {sectionTitle("Funcionários")}
          <div style={grid(3)}>
            <StatCard label="Criados" value={stats.employeesCreated} color="var(--success)" />
            <StatCard label="Excluídos" value={stats.employeesDeleted} color="var(--danger)" />
            <StatCard label="Municípios Removidos" value={stats.municipalitiesRemoved} color="var(--gold)" />
          </div>

          {sectionTitle("Eventos por Tipo")}
          <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
            {Object.entries(stats.byType)
              .sort((a, b) => b[1] - a[1])
              .map(([type, count], i) => {
                const cfg = LOG_TYPES[type as keyof typeof LOG_TYPES] ?? { label: type, variant: "gray" };
                return (
                  <div key={type} style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "9px 14px",
                    borderTop: i > 0 ? "1px solid var(--border)" : undefined,
                  }}>
                    <Badge variant={cfg.variant as "blue" | "gold" | "green" | "red" | "gray" | "purple"}>
                      {cfg.label}
                    </Badge>
                    <div style={{ flex: 1, height: 4, background: "var(--surface-3)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{
                        height: "100%", borderRadius: 2,
                        width: `${Math.max(2, Math.round((count / stats.total) * 100))}%`,
                        background: "var(--accent)",
                      }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 13, minWidth: 28, textAlign: "right" }}>{count}</span>
                    <span style={{ fontSize: 11, color: "var(--text-muted)", minWidth: 36, textAlign: "right" }}>
                      {Math.round((count / stats.total) * 100)}%
                    </span>
                  </div>
                );
              })}
          </div>

          {/* Recent log table */}
          {logs && logs.length > 0 && (
            <>
              {sectionTitle(`Últimos ${Math.min(logs.length, 50)} eventos`)}
              <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      {["Tipo", "Usuário", "Descrição", "Data"].map(h => (
                        <th key={h} style={{ padding: "8px 12px", textAlign: "left", fontSize: 11,
                          fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px",
                          color: "var(--text-muted)", background: "var(--surface-2)" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logs.slice(0, 50).map((log, i) => {
                      const cfg = LOG_TYPES[log.type as keyof typeof LOG_TYPES] ?? { label: log.type, variant: "gray" };
                      return (
                        <tr key={log.id} style={{ borderTop: i > 0 ? "1px solid var(--border)" : undefined }}>
                          <td style={{ padding: "7px 12px" }}>
                            <Badge variant={cfg.variant as "blue" | "gold" | "green" | "red" | "gray"}>
                              {cfg.label}
                            </Badge>
                          </td>
                          <td style={{ padding: "7px 12px", fontSize: 12, fontFamily: "var(--mono)", color: "var(--text-muted)" }}>
                            {log.user_email}
                          </td>
                          <td style={{ padding: "7px 12px", fontSize: 12, color: "var(--text-muted)", maxWidth: 240 }}>
                            {cleanDesc(log.description)}
                          </td>
                          <td style={{ padding: "7px 12px", fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                            {new Date(log.created_at).toLocaleString("pt-BR")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {logs?.length === 0 && (
            <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)", fontSize: 14 }}>
              Nenhum evento registrado neste período.
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
