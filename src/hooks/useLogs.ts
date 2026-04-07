"use client";

import { useState, useEffect, useCallback } from "react";
import { logService } from "@/services/logs.service";
import type { Log } from "@/types";

export function useLogs() {
  const [data, setData] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      const result = await logService.list();
      setData(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, refetch: fetch };
}
