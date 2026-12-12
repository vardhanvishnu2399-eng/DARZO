"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageCheck } from "lucide-react";
import { formatINR } from "@/lib/pricing";
import type { OrderRecord } from "@/lib/types";

const STATUS_BADGES: Record<string, string> = {
  placed: "bg-amber-100 text-amber-900",
  confirmed: "bg-sky-100 text-sky-900",
  packed: "bg-indigo-100 text-indigo-900",
  out_for_delivery: "bg-[#FEF3C7] text-[#154734]",
  delivered: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-red-100 text-red-800",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/orders")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unable to load orders");
        setOrders(data.orders || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[#EFE7D4]" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#154734] sm:text-3xl">
          Your Orders
        </h1>
        <p className="text-sm text-[#495D53]">
          Track live delivery progress and revisit past dairy orders.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-300 bg-[#FEF3C7] p-4 text-sm font-semibold">
          {error}{" "}
          <Link href="/account" className="underline">
            Sign in
          </Link>
        </div>
      )}

      {!error && orders.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center">
          <PackageCheck className="mx-auto h-10 w-10 text-[#154734]" />
          <p className="mt-3 text-base font-bold text-[#154734]">No orders yet</p>
          <Link
            href="/products"
            className="mt-4 inline-block rounded-xl bg-[#154734] px-5 py-2.5 text-sm font-bold text-[#FCF9F2]"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm transition hover:border-[#154734]"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-[#154734]">
                    {order.orderNumber}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                      STATUS_BADGES[order.status] || "bg-gray-100"
                    }`}
                  >
                    {order.status.replaceAll("_", " ")}
                  </span>
                  <span className="text-xs text-[#495D53]">
                    • {new Date(order.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#11241B]">
                  {order.items.map((i) => `${i.productName} (${i.variantLabel}) ×${i.quantity}`).join(", ")}
                </p>
                <p className="text-xs text-[#495D53]">
                  Slot: {order.deliverySlot} • Payment: {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-base font-extrabold text-[#11241B]">
                  {formatINR(order.totalAmount)}
                </span>
                <ArrowRight className="h-4 w-4 text-[#154734]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
