"use client";

import {
  createContext, useContext, useEffect, useState, useCallback, type ReactNode,
} from "react";
import { authService, employeeService } from "@/services/auth.service";
import { employeeService as empSvc } from "@/services/employees.service";
import { logService } from "@/services/logs.service";
import type { AuthSession, Employee } from "@/types";

interface AuthContextValue {
  session: AuthSession | null;
  employee: Employee | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshEmployee: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      try {
        const supabaseSession = await authService.getSession();
        if (supabaseSession?.user) {
          const emp = await employeeService.getByAuthId(supabaseSession.user.id);
          if (emp) {
            setSession({
              user: { id: supabaseSession.user.id, email: supabaseSession.user.email! },
              employee: emp,
            });
          }
        }
      } catch {
        // No session
      } finally {
        setLoading(false);
      }
    };

    restore();

    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, supabaseSession) => {
        if (event === "SIGNED_OUT" || !supabaseSession) setSession(null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const authSession = await authService.signIn(email, password);
      setSession(authSession);
      await logService.add("login", email, `Login de ${authSession.employee.role}`);
    } catch (err) {
      await logService.add("failed_login", email, "Tentativa de login falhou").catch(() => {});
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (session?.employee?.email) {
      await logService.add("logout", session.employee.email, "Logout").catch(() => {});
    }
    await authService.signOut();
    setSession(null);
  }, [session]);

  const refreshEmployee = useCallback(async () => {
    if (!session?.user?.id) return;
    const emp = await employeeService.getByAuthId(session.user.id);
    if (emp) setSession(prev => prev ? { ...prev, employee: emp } : null);
  }, [session]);

  const changePassword = useCallback(async (newPassword: string) => {
    const result = await empSvc.changePassword(newPassword);
    if (result.error) throw new Error(result.error);
  }, []);

  return (
    <AuthContext.Provider value={{
      session,
      employee: session?.employee ?? null,
      loading,
      signIn,
      signOut,
      refreshEmployee,
      changePassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
