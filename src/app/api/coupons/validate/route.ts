import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateOrderTotals } from "@/lib/pricing";
import { findCouponByCode, getDeliverySettings, listProducts } from "@/lib/store-service";

const schema = z.object({
  code: z.string().min(1),
  items: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string(),
      quantity: z.number().int().min(1),
    })
  ),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const [products, settings, coupon] = await Promise.all([
    listProducts(false),
    getDeliverySettings(),
    findCouponByCode(parsed.data.code),
  ]);

  const pricedLines = parsed.data.items.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    const variant = product?.variants.find((v) => v.id === line.variantId);
    return {
      unitPrice: variant?.price ?? 0,
      quantity: line.quantity,
    };
  });

  const totals = calculateOrderTotals(pricedLines, settings, coupon, parsed.data.code);
  if (totals.couponError) {
    return NextResponse.json({ valid: false, error: totals.couponError, totals }, { status: 400 });
  }

  return NextResponse.json({ valid: true, coupon: totals.appliedCoupon, totals });
}
