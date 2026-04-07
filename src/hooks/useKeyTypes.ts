"use client";
import { useState, useEffect, useCallback } from "react";
import { keyTypeService } from "@/services/keyTypes.service";
import type { KeyType, KeyTypeFormData } from "@/types";

export function useKeyTypes() {
  const [data, setData] = useState<KeyType[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setData(await keyTypeService.list());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const create = useCallback(async (form: KeyTypeFormData) => {
    const r = await keyTypeService.create(form);
    if (r.error) throw new Error(r.error);
    await fetch();
    return r.data!;
  }, [fetch]);

  const update = useCallback(async (id: string, form: KeyTypeFormData) => {
    const r = await keyTypeService.update(id, form);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  const remove = useCallback(async (id: string) => {
    const r = await keyTypeService.delete(id);
    if (r.error) throw new Error(r.error);
    await fetch();
  }, [fetch]);

  return { data, loading, refetch: fetch, create, update, remove };
}
