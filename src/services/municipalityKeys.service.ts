import { createClient } from "@/lib/supabase/client";
import type { MunicipalityKey, MunicipalityKeyFormData, ApiResult } from "@/types";

export const municipalityKeyService = {
  async listAll(): Promise<MunicipalityKey[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipality_keys")
      .select("*, key_type:key_types(id,name), municipality:municipalities(id,name,state)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data as MunicipalityKey[];
  },

  async listByMunicipality(municipalityId: string): Promise<MunicipalityKey[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipality_keys")
      .select("*, key_type:key_types(id,name)")
      .eq("municipality_id", municipalityId)
      .order("created_at");
    if (error) throw new Error(error.message);
    return data as MunicipalityKey[];
  },

  async create(form: MunicipalityKeyFormData): Promise<ApiResult<MunicipalityKey>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipality_keys")
      .insert({
        municipality_id: form.municipality_id,
        key_type_id: form.key_type_id,
        key_value: form.key_value.trim(),
        is_blocked: false,
        ...(form.key_date ? { key_date: form.key_date } : {}),
      })
      .select("*, key_type:key_types(id,name)")
      .single();
    if (error) return { error: error.message };
    return { data: data as MunicipalityKey };
  },

  async update(id: string, form: Partial<MunicipalityKeyFormData>): Promise<ApiResult<MunicipalityKey>> {
    const supabase = createClient();
    const payload: Record<string, unknown> = {};
    if (form.key_type_id) payload.key_type_id = form.key_type_id;
    if (form.key_value) payload.key_value = form.key_value.trim();
    if (form.key_date !== undefined) payload.key_date = form.key_date ?? null;
    const { data, error } = await supabase
      .from("municipality_keys")
      .update(payload).eq("id", id)
      .select("*, key_type:key_types(id,name)").single();
    if (error) return { error: error.message };
    return { data: data as MunicipalityKey };
  },

  async toggleBlock(id: string, blocked: boolean): Promise<ApiResult> {
    const supabase = createClient();
    const { error } = await supabase
      .from("municipality_keys")
      .update({ is_blocked: blocked })
      .eq("id", id);
    if (error) return { error: error.message };
    return {};
  },

  async delete(id: string): Promise<ApiResult> {
    const supabase = createClient();
    const { error } = await supabase.from("municipality_keys").delete().eq("id", id);
    if (error) return { error: error.message };
    return {};
  },
};
