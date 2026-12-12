import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth-guard";
import { calculateOrderTotals } from "@/lib/pricing";
import { getPaymentProvider } from "@/lib/providers/payment";
import {
  findCouponByCode,
  getDeliverySettings,
  listOrders,
  listProducts,
  saveDemoOrder,
} from "@/lib/store-service";
import { getServiceRoleSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";
import type { OrderItemRecord, OrderRecord } from "@/lib/types";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
  address: z.object({
    id: z.string().optional(),
    label: z.enum(["Home", "Work", "Other"]).default("Home"),
    recipientName: z.string().min(2),
    phone: z.string().min(8),
    line1: z.string().min(5),
    landmark: z.string().optional(),
    area: z.string().default(""),
    city: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
    lat: z.number().optional(),
    lng: z.number().optional(),
    isDefault: z.boolean().default(false),
  }),
  deliverySlot: z.string().min(3),
  deliveryInstructions: z.string().max(300).optional(),
  paymentMethod: z.enum(["razorpay", "cod"]),
  couponCode: z.string().optional(),
});

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const orders = await listOrders(session.userId, session.role === "admin");
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to place an order." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const [products, settings] = await Promise.all([
    listProducts(false),
    getDeliverySettings(),
  ]);

  // Verify serviceable pincode
  if (!settings.serviceablePincodes.includes(input.address.pincode)) {
    return NextResponse.json(
      {
        error: `Sorry, pincode ${input.address.pincode} is outside our fresh cold-chain zone. Serviceable pincodes: ${settings.serviceablePincodes.join(", ")}`,
      },
      { status: 400 }
    );
  }

  // Authoritative server-side price & stock lookup (never trust client prices)
  const resolvedItems: OrderItemRecord[] = [];
  for (const line of input.items) {
    const product = products.find((p) => p.id === line.productId && !p.isArchived);
    const variant = product?.variants.find((v) => v.id === line.variantId && v.isActive);
    if (!product || !variant) {
      return NextResponse.json(
        { error: "One or more selected products are no longer available." },
        { status: 400 }
      );
    }
    if (variant.stock < line.quantity) {
      return NextResponse.json(
        {
          error: `Insufficient stock for ${product.name} (${variant.label}). Available: ${variant.stock}.`,
        },
        { status: 409 }
      );
    }
    resolvedItems.push({
      id: `oi_${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      quantity: line.quantity,
      lineTotal: variant.price * line.quantity,
    });
  }

  const coupon = input.couponCode ? await findCouponByCode(input.couponCode) : null;
  const pricing = calculateOrderTotals(resolvedItems, settings, coupon, input.couponCode);

  if (pricing.couponError && input.couponCode?.trim()) {
    return NextResponse.json({ error: pricing.couponError }, { status: 400 });
  }

  if (pricing.subtotal < settings.minOrderAmount) {
    return NextResponse.json(
      {
        error: `Minimum order value is ₹${settings.minOrderAmount}. Add ₹${settings.minOrderAmount - pricing.subtotal} more.`,
      },
      { status: 400 }
    );
  }

  const orderId = crypto.randomUUID();
  const orderNumber = `DRZ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();

  const orderRecord: OrderRecord = {
    id: orderId,
    orderNumber,
    userId: session.userId,
    customerName: input.address.recipientName,
    customerPhone: input.address.phone,
    status: "placed",
    paymentMethod: input.paymentMethod,
    paymentStatus: "pending",
    paymentReference: null,
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    discountAmount: pricing.discountAmount,
    totalAmount: pricing.totalAmount,
    couponCode: pricing.appliedCoupon?.code || null,
    deliverySlot: input.deliverySlot,
    deliveryInstructions: input.deliveryInstructions,
    addressSnapshot: {
      ...input.address,
      id: input.address.id || `addr_${Date.now()}`,
    },
    items: resolvedItems,
    createdAt: now,
    updatedAt: now,
  };

  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json(
        { error: "Server Supabase service role key is missing." },
        { status: 500 }
      );
    }

    const { error: orderErr } = await adminSupabase.from("orders").insert({
      id: orderRecord.id,
      order_number: orderRecord.orderNumber,
      user_id: orderRecord.userId,
      customer_name: orderRecord.customerName,
      customer_phone: orderRecord.customerPhone,
      status: orderRecord.status,
      payment_method: orderRecord.paymentMethod,
      payment_status: orderRecord.paymentStatus,
      subtotal: orderRecord.subtotal,
      delivery_fee: orderRecord.deliveryFee,
      discount_amount: orderRecord.discountAmount,
      total_amount: orderRecord.totalAmount,
      coupon_code: orderRecord.couponCode,
      delivery_slot: orderRecord.deliverySlot,
      delivery_instructions: orderRecord.deliveryInstructions,
      address_snapshot: orderRecord.addressSnapshot,
    });

    if (orderErr) {
      return NextResponse.json({ error: orderErr.message }, { status: 500 });
    }

    await adminSupabase.from("order_items").insert(
      resolvedItems.map((item) => ({
        order_id: orderRecord.id,
        product_id: item.productId,
        variant_id: item.variantId,
        product_name: item.productName,
        variant_label: item.variantLabel,
        unit_price: item.unitPrice,
        quantity: item.quantity,
        line_total: item.lineTotal,
      }))
    );

    // Deduct stock server-side
    for (const item of resolvedItems) {
      const prod = products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId);
      if (variant) {
        await adminSupabase
          .from("product_variants")
          .update({ stock: Math.max(0, variant.stock - item.quantity) })
          .eq("id", variant.id);
      }
    }
  } else {
    await saveDemoOrder(orderRecord);
  }

  let paymentOrder = null;
  if (input.paymentMethod === "razorpay") {
    const paymentProvider = getPaymentProvider();
    paymentOrder = await paymentProvider.createOrder({
      orderNumber: orderRecord.orderNumber,
      amountInINR: orderRecord.totalAmount,
      receiptId: orderRecord.id,
    });
  }

  return NextResponse.json(
    {
      order: orderRecord,
      paymentOrder,
      isDemoMode: session.isDemoMode,
    },
    { status: 201 }
  );
}
