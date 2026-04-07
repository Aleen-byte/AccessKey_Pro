import { createClient } from "@/lib/supabase/client";
import type { KeyType, KeyTypeFormData, ApiResult } from "@/types";

export const keyTypeService = {
  async list(): Promise<KeyType[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("key_types").select("*").order("name");
    if (error) throw new Error(error.message);
    return data as KeyType[];
  },

  async create(form: KeyTypeFormData): Promise<ApiResult<KeyType>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("key_types")
      .insert({ name: form.name.trim(), description: form.description?.trim() || null })
      .select().single();
    if (error) return { error: error.message };
    return { data: data as KeyType };
  },

  async update(id: string, form: KeyTypeFormData): Promise<ApiResult<KeyType>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("key_types")
      .update({ name: form.name.trim(), description: form.description?.trim() || null })
      .eq("id", id).select().single();
    if (error) return { error: error.message };
    return { data: data as KeyType };
  },

  async delete(id: string): Promise<ApiResult> {
    const supabase = createClient();
    const { error } = await supabase.from("key_types").delete().eq("id", id);
    if (error) return { error: error.message };
    return {};
  },
};
