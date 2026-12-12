import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth-guard";
import { listCoupons, updateLocalDatabase } from "@/lib/store-service";
import { getServiceRoleSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  code: z.string().min(3).max(20),
  description: z.string().min(3),
  discountType: z.enum(["flat", "percent"]),
  discountValue: z.number().int().min(1),
  minOrderAmount: z.number().int().min(0).default(0),
  maxDiscountAmount: z.number().int().min(1).nullable().optional(),
});

const toggleSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function GET() {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }
  const coupons = await listCoupons(true);
  return NextResponse.json({ coupons });
}

export async function POST(req: Request) {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid coupon data" }, { status: 400 });
  }

  const d = parsed.data;
  const code = d.code.trim().toUpperCase();

  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json({ error: "Service role key missing" }, { status: 500 });
    }
    const { data, error } = await adminSupabase
      .from("coupons")
      .insert({
        code,
        description: d.description,
        discount_type: d.discountType,
        discount_value: d.discountValue,
        min_order_amount: d.minOrderAmount,
        max_discount_amount: d.maxDiscountAmount ?? null,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ coupon: data }, { status: 201 });
  }

  const coupon = {
    id: `cpn-${Date.now()}`,
    code,
    description: d.description,
    discountType: d.discountType,
    discountValue: d.discountValue,
    minOrderAmount: d.minOrderAmount,
    maxDiscountAmount: d.maxDiscountAmount ?? null,
    isActive: true,
    expiresAt: null,
  };
  updateLocalDatabase((db) => {
    db.coupons.unshift(coupon);
  });
  return NextResponse.json({ coupon }, { status: 201 });
}

export async function PATCH(req: Request) {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const body = await req.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json({ error: "Service role key missing" }, { status: 500 });
    }
    await adminSupabase
      .from("coupons")
      .update({ is_active: parsed.data.isActive })
      .eq("id", parsed.data.id);
    return NextResponse.json({ ok: true });
  }

  let updated = null;
  updateLocalDatabase((db) => {
    const coupon = db.coupons.find((c) => c.id === parsed.data.id);
    if (coupon) {
      coupon.isActive = parsed.data.isActive;
      updated = coupon;
    }
  });
  return NextResponse.json({ coupon: updated });
}
