import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const DEFAULT_PASSWORD = "senha123456";

export async function POST(req: NextRequest) {
  try {
    // 1. Verify caller is an authenticated admin
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const { data: caller } = await supabase
      .from("employees")
      .select("role")
      .eq("auth_user_id", user.id)
      .single();

    if (caller?.role !== "admin") {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    // 2. Parse request body
    const body = await req.json();
    const { name, email, cpf, phone, role = "employee" } = body as {
      name: string;
      email: string;
      cpf: string;
      phone?: string;
      role?: string;
    };

    if (!name || !email || !cpf) {
      return NextResponse.json(
        { error: "Nome, email e CPF são obrigatórios" },
        { status: 400 }
      );
    }

    // 3. Check CPF uniqueness before creating anything
    const { data: existingCpf } = await supabase
      .from("employees")
      .select("id")
      .eq("cpf", cpf)
      .maybeSingle();

    if (existingCpf) {
      return NextResponse.json({ error: "CPF já cadastrado" }, { status: 400 });
    }

    // 4. Create Auth user with admin client (no email confirmation required)
    const adminClient = createAdminClient();
    const { data: authData, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password: DEFAULT_PASSWORD,
      email_confirm: true, // mark email as confirmed immediately
      user_metadata: { name },
    });

    if (createError || !authData.user) {
      // Handle "already exists" gracefully
      if (createError?.message?.includes("already been registered")) {
        return NextResponse.json(
          { error: "Email já cadastrado no sistema de autenticação" },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: createError?.message ?? "Erro ao criar usuário" },
        { status: 500 }
      );
    }

    const authUserId = authData.user.id;

    // 5. Insert employee record linked to the new Auth user
    const { data: employee, error: insertError } = await adminClient
      .from("employees")
      .insert({
        auth_user_id: authUserId,
        name,
        email,
        cpf,
        phone: phone ?? "",
        role,
      })
      .select()
      .single();

    if (insertError) {
      // Rollback: delete the Auth user we just created
      await adminClient.auth.admin.deleteUser(authUserId).catch(() => {});
      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: employee }, { status: 201 });
  } catch (err) {
    console.error("[create-employee]", err);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
