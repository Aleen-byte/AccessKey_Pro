"use client";
import { useState, useEffect, useCallback } from "react";
import { municipalityKeyService } from "@/services/municipalityKeys.service";
import type { MunicipalityKey, MunicipalityKeyFormData } from "@/types";

export function useMunicipalityKeys(municipalityId?: string) {
  const [data, setData] = useState<MunicipalityKey[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      const result = municipalityId
        ? await municipalityKeyService.listByMunicipality(municipalityId)
        : await municipalityKeyService.listAll();
      setData(result);
    } finally {
      setLoading(false);
    }
  }, [municipalityId]);

  useEffect(() => { fetch(); }, [fetch]);

  const create = useCallback(async (form: MunicipalityKeyFormData) => {
    const r = await municipalityKeyService.create(form);
    if (r.error) throw new Error(r.error);
    await fetch();
    return r.data!;
  }, [fetch]);

  const update = useCallback(async (id: string, form: Partial<MunicipalityKeyFormData>) => {
    const r = await municipalityKeyService.update(id, form);
    if (r.error) throw new Error(r.error);
    await fetch();
    return r.data!;
  }, [fetch]);

  const toggleBlock = useCallback(async (id: string, blocked: boolean) => {
    const r = await municipalityKeyService.toggleBlock(id, blocked);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  const remove = useCallback(async (id: string) => {
    const r = await municipalityKeyService.delete(id);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  return { data, loading, refetch: fetch, create, update, toggleBlock, remove };
}
