"use client";

import { useEffect, useState } from "react";
import { MapPin, Users, Key, ScrollText } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { municipalityService } from "@/services/municipalities.service";
import { employeeService } from "@/services/employees.service";
import { logService } from "@/services/logs.service";
import { municipalityKeyService } from "@/services/municipalityKeys.service";
import { formatDate } from "@/lib/utils";
import { LOG_TYPES } from "@/lib/constants";
import type { Municipality, Employee, Log, MunicipalityKey } from "@/types";

export default function OverviewPanel() {
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [keys, setKeys] = useState<MunicipalityKey[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      municipalityService.list(),
      employeeService.list(),
      logService.list(8),
      municipalityKeyService.listAll(),
      logService.countToday(),
    ]).then(([m, e, l, k, tc]) => {
      setMunicipalities(m);
      setEmployees(e);
      setLogs(l);
      setKeys(k);
      setTodayCount(tc);
    }).finally(() => setLoading(false));
  }, []);

  const today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const isExpired = (k: MunicipalityKey) => {
    if (!k.key_date) return false;
    const expiry = new Date(new Date(k.key_date + "T00:00:00").getTime() + 30 * 86_400_000);
    return expiry < today0;
  };
  const expiredKeys = keys.filter(isExpired).length;
  const blockedKeys = keys.filter(k => k.is_blocked && !isExpired(k)).length;
  const activeKeys = keys.filter(k => !k.is_blocked && !isExpired(k)).length;

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <StatCard icon={<MapPin size={22} />} value={municipalities.length} label="Municípios" color="blue" />
        <StatCard icon={<Users size={22} />} value={employees.length} label="Funcionários" color="gold" />
        <StatCard
          icon={<Key size={22} />}
          value={activeKeys}
          label={(() => {
            const parts = [blockedKeys > 0 ? `${blockedKeys} bloq.` : "", expiredKeys > 0 ? `${expiredKeys} venc.` : ""].filter(Boolean);
            return `Chaves Ativas${parts.length > 0 ? ` (${parts.join(", ")})` : ""}`;
          })()}
          color="green"
        />
        <StatCard icon={<ScrollText size={22} />} value={todayCount} label="Eventos Hoje" color="red" />
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h2 style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.3px", marginBottom: 18 }}>
          Atividade Recente
        </h2>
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
              {logs.length === 0 && <EmptyState icon="📋" message="Sem eventos registrados" />}
              {logs.map((log) => {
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
      </div>
    </div>
  );
}
