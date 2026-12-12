import { cookies } from "next/headers";
import { getServerSupabase, isServerSupabaseConfigured } from "./supabase/server";
import type { UserRole } from "./types";

export interface AuthSessionContext {
  userId: string;
  email: string;
  role: UserRole;
  isDemoMode: boolean;
}

export async function getAuthSession(): Promise<AuthSessionContext | null> {
  if (isServerSupabaseConfigured()) {
    const supabase = await getServerSupabase();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, email")
      .eq("id", user.id)
      .single();

    return {
      userId: user.id,
      email: profile?.email || user.email || "",
      role: profile?.role === "admin" ? "admin" : "customer",
      isDemoMode: false,
    };
  }

  // Safe local/demo fallback when Supabase credentials are not configured
  const cookieStore = await cookies();
  const demoRole = cookieStore.get("darzo_demo_role")?.value;
  const demoEmail = cookieStore.get("darzo_demo_email")?.value;
  if (!demoRole) {
    return {
      userId: "demo-customer-001",
      email: "aarav@darzo.demo",
      role: "customer",
      isDemoMode: true,
    };
  }
  return {
    userId: demoRole === "admin" ? "demo-admin-001" : "demo-customer-001",
    email: demoEmail || (demoRole === "admin" ? "admin@darzo.demo" : "aarav@darzo.demo"),
    role: demoRole === "admin" ? "admin" : "customer",
    isDemoMode: true,
  };
}

export async function requireAdminSession(): Promise<
  { ok: true; session: AuthSessionContext } | { ok: false; status: number; error: string }
> {
  const session = await getAuthSession();
  if (!session) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  if (session.role !== "admin") {
    return { ok: false, status: 403, error: "Admin role required." };
  }
  return { ok: true, session };
}
