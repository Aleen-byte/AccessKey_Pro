import { createClient } from "@/lib/supabase/client";
import type { Log, LogType } from "@/types";

// ─────────────────────────────────────────────────────────────────────────────
// LOGS SERVICE
// ─────────────────────────────────────────────────────────────────────────────

export const logService = {
  async countToday(): Promise<number> {
    const supabase = createClient();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { count, error } = await supabase
      .from("logs")
      .select("*", { count: "exact", head: true })
      .gte("created_at", today.toISOString());
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  async list(limit = 200): Promise<Log[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return data as Log[];
  },

  async add(
    type: LogType,
    userEmail: string,
    description: string
  ): Promise<void> {
    const supabase = createClient();
    await supabase.from("logs").insert({ type, user_email: userEmail, description });
  },

  async addKeyExpiredOnce(
    keyId: string,
    userEmail: string,
    description: string
  ): Promise<void> {
    const supabase = createClient();
    const marker = `[key:${keyId}]`;
    const { count } = await supabase
      .from("logs")
      .select("*", { count: "exact", head: true })
      .eq("type", "key_expired")
      .like("description", `%${marker}%`);
    if (count && count > 0) return;
    await supabase
      .from("logs")
      .insert({ type: "key_expired", user_email: userEmail, description: `${description} ${marker}` });
  },

  async listByDateRange(from: string, to: string): Promise<Log[]> {
    const supabase = createClient();
    const toDate = new Date(to);
    toDate.setDate(toDate.getDate() + 1);
    const { data, error } = await supabase
      .from("logs")
      .select("*")
      .gte("created_at", new Date(from + "T00:00:00").toISOString())
      .lt("created_at", toDate.toISOString())
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data as Log[];
  },

  async deleteAll(): Promise<void> {
    const supabase = createClient();
    await supabase.from("logs").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  },
};
