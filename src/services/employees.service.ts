import { createClient } from "@/lib/supabase/client";
import type { Employee, EmployeeFormData, ApiResult } from "@/types";

export const employeeService = {
  async list(): Promise<Employee[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("employees")
      .select("*, employee_municipalities(id, municipality_id, allowed_key_type_id, municipality:municipalities(id,name,state), allowed_key_type:key_types(id,name))")
      .order("name");
    if (error) throw new Error(error.message);
    return data as Employee[];
  },

  async getById(id: string): Promise<Employee | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("employees")
      .select("*, employee_municipalities(id, municipality_id, allowed_key_type_id, municipality:municipalities(id,name,state), allowed_key_type:key_types(id,name))")
      .eq("id", id)
      .single();
    if (error) return null;
    return data as Employee;
  },

  /**
   * Creates an employee by calling the secure server-side Route Handler.
   * The Route Handler uses the Supabase Admin client to:
   * 1. Create the Auth user with a default password (no email confirmation)
   * 2. Insert the employee record linked to the Auth user
   */
  async create(form: EmployeeFormData): Promise<ApiResult<Employee>> {
    const res = await fetch("/api/admin/create-employee", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const json = await res.json();
    if (!res.ok) return { error: json.error ?? "Erro ao criar funcionário" };
    return { data: json.data as Employee };
  },

  async update(id: string, form: Partial<EmployeeFormData>): Promise<ApiResult<Employee>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("employees").update(form).eq("id", id).select().single();
    if (error) return { error: error.message };
    return { data: data as Employee };
  },

  async delete(id: string): Promise<ApiResult> {
    const supabase = createClient();
    const { error } = await supabase.from("employees").delete().eq("id", id);
    if (error) return { error: error.message };
    return {};
  },

  /** Employee changes their own password via the server Route Handler */
  async changePassword(newPassword: string): Promise<ApiResult> {
    const res = await fetch("/api/admin/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword }),
    });
    const json = await res.json();
    if (!res.ok) return { error: json.error ?? "Erro ao alterar senha" };
    return {};
  },
};
