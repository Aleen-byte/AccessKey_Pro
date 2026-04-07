import { createClient } from "@/lib/supabase/client";
import type { Employee, AuthSession } from "@/types";

const supabase = createClient();

export const authService = {
  async signIn(email: string, password: string): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      throw new Error("Email ou senha incorretos. Verifique suas credenciais.");
    }

    const employee = await employeeService.getByAuthId(data.user.id);
    if (!employee) {
      // Auth user exists but no employee record — shouldn't happen in normal flow
      await supabase.auth.signOut();
      throw new Error("Conta não encontrada. Contate o administrador.");
    }

    return { user: { id: data.user.id, email: data.user.email! }, employee };
  },

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  },

  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  },

  onAuthStateChange(callback: (event: string, session: unknown) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },
};

export const employeeService = {
  async getByAuthId(authUserId: string): Promise<Employee | null> {
    const { data, error } = await supabase
      .from("employees")
      .select("*")
      .eq("auth_user_id", authUserId)
      .single();
    if (error) return null;
    return data as Employee;
  },
};
