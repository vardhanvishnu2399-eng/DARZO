import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/providers/payment";
import { updateLocalDatabase } from "@/lib/store-service";
import { getServiceRoleSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  const provider = getPaymentProvider();

  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          notes?: { orderNumber?: string; orderId?: string };
        };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed webhook JSON" }, { status: 400 });
  }

  const paymentEntity = event.payload?.payment?.entity;
  const orderNumber = paymentEntity?.notes?.orderNumber;
  const paymentId = paymentEntity?.id;

  if (event.event === "payment.captured" && orderNumber) {
    if (isServerSupabaseConfigured()) {
      const adminSupabase = getServiceRoleSupabase();
      if (adminSupabase) {
        await adminSupabase
          .from("orders")
          .update({ payment_status: "paid", status: "confirmed" })
          .eq("order_number", orderNumber);
      }
    } else {
      updateLocalDatabase((db) => {
        const order = db.orders.find((o) => o.orderNumber === orderNumber);
        if (order) {
          order.paymentStatus = "paid";
          order.paymentReference = paymentId || "verified_webhook";
          if (order.status === "placed") order.status = "confirmed";
          order.updatedAt = new Date().toISOString();
        }
      });
    }
  }

  return NextResponse.json({ received: true });
}
