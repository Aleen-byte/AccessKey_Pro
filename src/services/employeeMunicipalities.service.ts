import { createClient } from "@/lib/supabase/client";
import type { EmployeeMunicipality, EmployeeMunicipalityFormData, ApiResult } from "@/types";

export const employeeMunicipalityService = {
  async listByEmployee(employeeId: string): Promise<EmployeeMunicipality[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("employee_municipalities")
      .select("*, municipality:municipalities(id,name,state), allowed_key_type:key_types(id,name)")
      .eq("employee_id", employeeId)
      .order("created_at");
    if (error) throw new Error(error.message);
    return data as EmployeeMunicipality[];
  },

  /** Used by employee portal: fetch all links + resolve keys */
  async listForPortal(employeeId: string): Promise<EmployeeMunicipality[]> {
    const supabase = createClient();

    const { data: links, error } = await supabase
      .from("employee_municipalities")
      .select("*, municipality:municipalities(id,name,state), allowed_key_type:key_types(id,name)")
      .eq("employee_id", employeeId)
      .order("created_at");

    if (error || !links) return [];

    // Fetch all non-blocked keys for involved municipalities
    const muniIds = links.map((l) => l.municipality_id);
    const { data: keys } = await supabase
      .from("municipality_keys")
      .select("*, key_type:key_types(id,name)")
      .in("municipality_id", muniIds)
      .eq("is_blocked", false);

    const keyList = (keys ?? []) as import("@/types").MunicipalityKey[];

    // Resolve which key each link gets
    return links.map((link) => ({
      ...link,
      resolved_key: link.allowed_key_type_id
        ? (keyList.find(
            (k) =>
              k.municipality_id === link.municipality_id &&
              k.key_type_id === link.allowed_key_type_id
          ) ?? null)
        : null,
    })) as EmployeeMunicipality[];
  },

  async add(form: EmployeeMunicipalityFormData): Promise<ApiResult<EmployeeMunicipality>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("employee_municipalities")
      .insert({
        employee_id: form.employee_id,
        municipality_id: form.municipality_id,
        allowed_key_type_id: form.allowed_key_type_id || null,
      })
      .select("*, municipality:municipalities(id,name,state), allowed_key_type:key_types(id,name)")
      .single();
    if (error) return { error: error.message };
    return { data: data as EmployeeMunicipality };
  },

  async updateKeyType(id: string, keyTypeId: string | null): Promise<ApiResult<EmployeeMunicipality>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("employee_municipalities")
      .update({ allowed_key_type_id: keyTypeId })
      .eq("id", id)
      .select("*, municipality:municipalities(id,name,state), allowed_key_type:key_types(id,name)")
      .single();
    if (error) return { error: error.message };
    return { data: data as EmployeeMunicipality };
  },

  async delete(id: string): Promise<ApiResult> {
    const supabase = createClient();
    const { error } = await supabase
      .from("employee_municipalities").delete().eq("id", id);
    if (error) return { error: error.message };
    return {};
  },
};
