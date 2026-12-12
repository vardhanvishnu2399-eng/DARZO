import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isServerSupabaseConfigured } from "@/lib/supabase/server";

const schema = z.object({
  role: z.enum(["customer", "admin"]),
  email: z.string().email().optional(),
});

export async function POST(req: Request) {
  if (isServerSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo role switching is disabled when Supabase Auth is active." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const cookieStore = await cookies();
  cookieStore.set("darzo_demo_role", parsed.data.role, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  if (parsed.data.email) {
    cookieStore.set("darzo_demo_email", parsed.data.email, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  }

  return NextResponse.json({ ok: true, role: parsed.data.role });
}
