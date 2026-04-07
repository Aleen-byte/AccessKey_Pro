"use client";
import { useState, useEffect, useCallback } from "react";
import { municipalityService } from "@/services/municipalities.service";
import type { Municipality, MunicipalityFormData } from "@/types";

export function useMunicipalities() {
  const [data, setData] = useState<Municipality[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      setData(await municipalityService.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar municípios");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const create = useCallback(async (form: MunicipalityFormData) => {
    const r = await municipalityService.create(form);
    if (r.error) throw new Error(r.error);
    await fetch(); return r.data!;
  }, [fetch]);

  const update = useCallback(async (id: string, form: MunicipalityFormData) => {
    const r = await municipalityService.update(id, form);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  const remove = useCallback(async (id: string) => {
    const r = await municipalityService.delete(id);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch, create, update, remove };
}
