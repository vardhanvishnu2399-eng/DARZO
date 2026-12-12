"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, MapPin, Package, Truck, XCircle } from "lucide-react";
import { formatINR } from "@/lib/pricing";
import type { OrderRecord, OrderStatus } from "@/lib/types";

const TRACKING_STEPS: Array<{ key: OrderStatus; label: string; desc: string }> = [
  { key: "placed", label: "Placed", desc: "Order received by DARZO dairy hub" },
  { key: "confirmed", label: "Confirmed", desc: "Fresh batch allocated & verified" },
  { key: "packed", label: "Packed", desc: "Sealed in 4°C insulated crate" },
  { key: "out_for_delivery", label: "Out for Delivery", desc: "Rider is on the way to your doorstep" },
  { key: "delivered", label: "Delivered", desc: "Handed over safely" },
];

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const isMockPayment = searchParams.get("mockPayment") === "1";

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${params.id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Order not found");
        setOrder(data.order);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return <div className="h-80 animate-pulse rounded-3xl bg-[#EFE7D4]" />;
  }

  if (error || !order) {
    return (
      <div className="rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center">
        <p className="text-base font-bold text-red-700">{error || "Order not found"}</p>
        <Link
          href="/orders"
          className="mt-4 inline-block rounded-xl bg-[#154734] px-5 py-2.5 text-sm font-bold text-[#FCF9F2]"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const currentIdx = TRACKING_STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#154734] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all orders
      </Link>

      {/* Confirmation Banner */}
      <div className="rounded-3xl bg-[#154734] p-6 text-[#FCF9F2] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {isCancelled ? (
              <XCircle className="h-8 w-8 text-red-300" />
            ) : (
              <CheckCircle2 className="h-8 w-8 text-[#F4B41A]" />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F4B41A]">
                {isCancelled ? "Order Cancelled" : "Order Tracking"}
              </p>
              <h1 className="font-display text-2xl font-extrabold">{order.orderNumber}</h1>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs text-[#E7E2D4]">Total Amount</p>
            <p className="text-2xl font-extrabold text-[#F4B41A]">
              {formatINR(order.totalAmount)}
            </p>
          </div>
        </div>

        {isMockPayment && (
          <p className="mt-3 rounded-xl bg-[#0E3224] px-3 py-2 text-xs text-[#FDE68A]">
            Development Payment Mode: No real Razorpay charge was processed. Connect live Razorpay keys and webhooks to capture real payments.
          </p>
        )}
      </div>

      {/* Live Status Stepper */}
      <section className="rounded-3xl border border-[#E5DEC9] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#154734]">
          <Truck className="h-4 w-4" />
          Delivery Progress
        </h2>

        {isCancelled ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
            This order has been marked as <strong>Cancelled</strong>.
          </div>
        ) : (
          <ol className="space-y-4">
            {TRACKING_STEPS.map((step, idx) => {
              const completed = idx <= currentIdx;
              const current = idx === currentIdx;
              return (
                <li key={step.key} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      completed
                        ? "bg-[#154734] text-[#F4B41A]"
                        : "border border-[#E5DEC9] bg-[#FCF9F2] text-[#495D53]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        current ? "text-[#154734]" : completed ? "text-[#11241B]" : "text-[#495D53]"
                      }`}
                    >
                      {step.label} {current && "• Current Status"}
                    </p>
                    <p className="text-xs text-[#495D53]">{step.desc}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Items & Address */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#154734]">
            <Package className="h-4 w-4" />
            Items Ordered
          </h2>
          <ul className="space-y-2 border-b border-[#E5DEC9] pb-3 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.productName} ({item.variantLabel}) × {item.quantity}
                </span>
                <span className="font-bold">{formatINR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#495D53]">Subtotal</dt>
              <dd className="font-semibold">{formatINR(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#495D53]">Delivery Fee</dt>
              <dd className="font-semibold">
                {order.deliveryFee === 0 ? "FREE" : formatINR(order.deliveryFee)}
              </dd>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#154734]">
                <dt>Discount ({order.couponCode})</dt>
                <dd className="font-bold">-{formatINR(order.discountAmount)}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#154734]">
            <MapPin className="h-4 w-4" />
            Delivery &amp; Payment Details
          </h2>
          <div className="space-y-2 text-xs text-[#495D53]">
            <p className="text-sm font-bold text-[#11241B]">
              {order.customerName} ({order.customerPhone})
            </p>
            <p>
              {order.addressSnapshot.line1}, {order.addressSnapshot.area},{" "}
              {order.addressSnapshot.city} — {order.addressSnapshot.pincode}
            </p>
            <p>
              <strong>Slot:</strong> {order.deliverySlot}
            </p>
            {order.deliveryInstructions && (
              <p>
                <strong>Instructions:</strong> {order.deliveryInstructions}
              </p>
            )}
            <p>
              <strong>Payment:</strong> {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
