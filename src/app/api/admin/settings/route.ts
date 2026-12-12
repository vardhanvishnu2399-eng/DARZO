import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth-guard";
import { getDeliverySettings, updateLocalDatabase } from "@/lib/store-service";
import { getServiceRoleSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  baseDeliveryFee: z.number().int().min(0),
  freeDeliveryThreshold: z.number().int().min(0),
  minOrderAmount: z.number().int().min(0),
  serviceablePincodes: z.array(z.string().regex(/^\d{6}$/)).min(1),
  estimatedMinutes: z.number().int().min(10).max(240).default(28),
});

export async function GET() {
  const settings = await getDeliverySettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
  }

  const d = parsed.data;
  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json({ error: "Service role key missing" }, { status: 500 });
    }
    await adminSupabase
      .from("delivery_settings")
      .update({
        base_delivery_fee: d.baseDeliveryFee,
        free_delivery_threshold: d.freeDeliveryThreshold,
        min_order_amount: d.minOrderAmount,
        serviceable_pincodes: d.serviceablePincodes,
        estimated_minutes: d.estimatedMinutes,
      })
      .eq("id", 1);
    const settings = await getDeliverySettings();
    return NextResponse.json({ settings });
  }

  const db = updateLocalDatabase((state) => {
    state.deliverySettings = {
      ...state.deliverySettings,
      baseDeliveryFee: d.baseDeliveryFee,
      freeDeliveryThreshold: d.freeDeliveryThreshold,
      minOrderAmount: d.minOrderAmount,
      serviceablePincodes: d.serviceablePincodes,
      estimatedMinutes: d.estimatedMinutes,
    };
  });
  return NextResponse.json({ settings: db.deliverySettings });
}
