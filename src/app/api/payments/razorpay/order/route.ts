import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth-guard";
import { getPaymentProvider } from "@/lib/providers/payment";
import { getOrderById } from "@/lib/store-service";

const schema = z.object({
  orderId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
  }

  const order = await getOrderById(parsed.data.orderId);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (order.userId !== session.userId && session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const provider = getPaymentProvider();
  const paymentOrder = await provider.createOrder({
    orderNumber: order.orderNumber,
    amountInINR: order.totalAmount,
    receiptId: order.id,
  });

  return NextResponse.json({ paymentOrder });
}
