import { createClient } from "@/lib/supabase/client";
import type { Municipality, MunicipalityFormData, ApiResult } from "@/types";

export const municipalityService = {
  async list(): Promise<Municipality[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipalities")
      .select("*, municipality_keys(id, key_type_id, key_value, is_blocked, key_date, key_type:key_types(id,name))")
      .order("name");
    if (error) throw new Error(error.message);
    return data as Municipality[];
  },

  async getById(id: string): Promise<Municipality | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipalities")
      .select("*, municipality_keys(id, key_type_id, key_value, is_blocked, key_date, key_type:key_types(id,name))")
      .eq("id", id)
      .single();
    if (error) return null;
    return data as Municipality;
  },

  async create(form: MunicipalityFormData): Promise<ApiResult<Municipality>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipalities")
      .insert({ name: form.name, state: form.state.toUpperCase(), cnpj: form.cnpj?.trim() || null })
      .select()
      .single();
    if (error) return { error: error.message };
    return { data: data as Municipality };
  },

  async update(id: string, form: MunicipalityFormData): Promise<ApiResult<Municipality>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipalities")
      .update({ name: form.name, state: form.state.toUpperCase(), cnpj: form.cnpj?.trim() || null })
      .eq("id", id)
      .select()
      .single();
    if (error) return { error: error.message };
    return { data: data as Municipality };
  },

  async delete(id: string): Promise<ApiResult> {
    const supabase = createClient();
    const { error } = await supabase.from("municipalities").delete().eq("id", id);
    if (error) return { error: error.message };
    return {};
  },
};
