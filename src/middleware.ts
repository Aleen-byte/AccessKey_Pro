import { type NextRequest, NextResponse } from "next/server";
import { createMiddlewareClient } from "@/lib/supabase/middleware";

// /signup is no longer a public route — only admins create employees
const PUBLIC_ROUTES = ["/login"];
const ADMIN_ROUTES = ["/dashboard", "/municipalities", "/employees", "/keys", "/logs", "/settings"];
const EMPLOYEE_ROUTES = ["/portal"];

export async function middleware(request: NextRequest) {
  const { supabase, response } = await createMiddlewareClient(request);
  const { pathname } = request.nextUrl;

  const { data: { user } } = await supabase.auth.getUser();

  const isPublic = PUBLIC_ROUTES.some(r => pathname.startsWith(r));
  const isAdminRoute = ADMIN_ROUTES.some(r => pathname.startsWith(r));
  const isEmployeeRoute = EMPLOYEE_ROUTES.some(r => pathname.startsWith(r));

  // Block /signup entirely — redirect to login
  if (pathname.startsWith("/signup")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Not authenticated → redirect to login
  if (!user && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Authenticated on a public route → redirect to dashboard/portal
  if (user && isPublic) {
    const { data: emp } = await supabase
      .from("employees").select("role").eq("auth_user_id", user.id).single();
    const dest = emp?.role === "admin" ? "/dashboard" : "/portal";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // Enforce role on protected routes
  if (user && (isAdminRoute || isEmployeeRoute)) {
    const { data: emp } = await supabase
      .from("employees").select("role").eq("auth_user_id", user.id).single();
    const role = emp?.role ?? "employee";

    if (role === "employee" && isAdminRoute) {
      return NextResponse.redirect(new URL("/portal", request.url));
    }
    if (role === "admin" && isEmployeeRoute) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Root redirect
  if (pathname === "/") {
    if (!user) return NextResponse.redirect(new URL("/login", request.url));
    const { data: emp } = await supabase
      .from("employees").select("role").eq("auth_user_id", user.id).single();
    const dest = emp?.role === "admin" ? "/dashboard" : "/portal";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
