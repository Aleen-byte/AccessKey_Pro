"use client";
import { useState, useEffect, useCallback } from "react";
import { employeeService } from "@/services/employees.service";
import type { Employee, EmployeeFormData } from "@/types";

export function useEmployees() {
  const [data, setData] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      setData(await employeeService.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar funcionários");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const create = useCallback(async (form: EmployeeFormData) => {
    const r = await employeeService.create(form);
    if (r.error) throw new Error(r.error);
    await fetch(); return r.data!;
  }, [fetch]);

  const update = useCallback(async (id: string, form: Partial<EmployeeFormData>) => {
    const r = await employeeService.update(id, form);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  const remove = useCallback(async (id: string) => {
    const r = await employeeService.delete(id);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch, create, update, remove };
}
