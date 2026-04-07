import { createClient } from "@supabase/supabase-js";

/**
 * Supabase Admin Client — usa a SERVICE ROLE KEY.
 * NUNCA expor no client-side. Usar apenas em Route Handlers / Server Actions.
 *
 * Capacidades extras vs anon client:
 * - supabase.auth.admin.createUser() — cria usuário sem enviar email de confirmação
 * - supabase.auth.admin.deleteUser() — deleta usuário do Auth
 * - Ignora RLS (acesso total ao banco)
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY não configurada. Adicione ao .env.local."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
