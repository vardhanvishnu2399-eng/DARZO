import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth-guard";
import { listCategories, updateLocalDatabase } from "@/lib/store-service";
import { getServiceRoleSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().min(2),
  description: z.string().default(""),
  artwork: z.enum(["milk", "curd", "paneer", "ghee", "butter", "cheese", "sweets", "buttermilk"]).default("milk"),
});

export async function GET() {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }
  const categories = await listCategories(true);
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid category payload" }, { status: 400 });
  }

  const slug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json({ error: "Service role key missing" }, { status: 500 });
    }
    const { data, error } = await adminSupabase
      .from("categories")
      .insert({
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        artwork: parsed.data.artwork,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ category: data }, { status: 201 });
  }

  const db = updateLocalDatabase((state) => {
    state.categories.push({
      id: `cat-${Date.now()}`,
      name: parsed.data.name,
      slug,
      description: parsed.data.description,
      artwork: parsed.data.artwork,
      sortOrder: state.categories.length + 1,
      isActive: true,
    });
  });
  const category = db.categories[db.categories.length - 1];
  return NextResponse.json({ category }, { status: 201 });
}
