"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { DairyArtwork } from "@/components/storefront/DairyArtwork";
import { calculateOrderTotals, formatINR } from "@/lib/pricing";
import type { Coupon } from "@/lib/types";

export default function CartPage() {
  const { items, deliverySettings, updateQuantity, removeItem, showToast } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const totals = calculateOrderTotals(items, deliverySettings, appliedCoupon);

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setValidatingCoupon(true);
    setCouponMessage(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponMessage(data.error || "Invalid coupon code");
      } else {
        setAppliedCoupon(data.coupon);
        setCouponMessage(`Applied ${data.coupon.code}!`);
        showToast(`Coupon ${data.coupon.code} applied`);
      }
    } catch {
      setCouponMessage("Could not validate coupon right now.");
    } finally {
      setValidatingCoupon(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center shadow-sm">
        <ShoppingBag className="mx-auto h-12 w-12 text-[#154734]" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#154734]">
          Your DARZO cart is empty
        </h1>
        <p className="mt-2 text-sm text-[#495D53]">
          Add fresh A2 milk, creamy matka curd, malai paneer, or bilona ghee to begin your order.
        </p>
        <Link
          href="/products"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#154734] px-6 py-3 text-sm font-bold text-[#FCF9F2]"
        >
          Browse Dairy Products <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const checkoutHref = appliedCoupon
    ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
    : "/checkout";

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#154734] sm:text-3xl">
        Your Basket ({items.reduce((s, i) => s + i.quantity, 0)} items)
      </h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {totals.freeDeliveryRemaining > 0 ? (
            <div className="rounded-2xl border border-[#F4B41A] bg-[#FEF3C7] px-4 py-3 text-xs font-semibold text-[#11241B]">
              Add <strong>{formatINR(totals.freeDeliveryRemaining)}</strong> more to unlock{" "}
              <strong>FREE chilled delivery</strong>!
            </div>
          ) : (
            <div className="rounded-2xl border border-[#154734]/30 bg-[#E8F3EC] px-4 py-3 text-xs font-bold text-[#154734]">
              You unlocked FREE chilled delivery!
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.variantId}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-white p-3.5 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E5DEC9]">
                  <DairyArtwork
                    type={item.artwork}
                    imageUrl={item.imageUrl}
                    alt={item.productName}
                  />
                </div>
                <div className="min-w-0">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="block truncate text-sm font-bold text-[#11241B] hover:text-[#154734]"
                  >
                    {item.productName}
                  </Link>
                  <span className="text-xs text-[#495D53]">{item.variantLabel}</span>
                  <div className="mt-1 text-sm font-extrabold text-[#154734]">
                    {formatINR(item.unitPrice * item.quantity)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-2 py-1">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                    aria-label={`Decrease ${item.productName}`}
                    className="rounded p-1 text-[#154734] hover:bg-[#EFE7D4]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[18px] text-center text-xs font-bold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                    aria-label={`Increase ${item.productName}`}
                    className="rounded p-1 text-[#154734] hover:bg-[#EFE7D4]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.variantId)}
                  aria-label={`Remove ${item.productName}`}
                  className="rounded-xl p-2 text-[#495D53] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="space-y-4 lg:col-span-5">
          {/* Coupon Box */}
          <form
            onSubmit={handleApplyCoupon}
            className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm"
          >
            <label
              htmlFor="coupon-input"
              className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#154734]"
            >
              <Tag className="h-3.5 w-3.5" />
              Apply Offer Code (Try FRESH50)
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter code e.g. FRESH50"
                className="flex-1 rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm uppercase"
              />
              <button
                type="submit"
                disabled={validatingCoupon}
                className="rounded-xl bg-[#154734] px-4 py-2 text-xs font-bold text-[#FCF9F2] hover:bg-[#0E3224]"
              >
                {validatingCoupon ? "..." : "Apply"}
              </button>
            </div>
            {couponMessage && (
              <p
                className={`mt-2 text-xs font-semibold ${
                  appliedCoupon ? "text-[#154734]" : "text-red-700"
                }`}
              >
                {couponMessage}
              </p>
            )}
          </form>

          {/* Bill Summary */}
          <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#154734]">Bill Summary</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#495D53]">Item Subtotal</dt>
                <dd className="font-semibold">{formatINR(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#495D53]">Chilled Delivery Fee</dt>
                <dd className="font-semibold">
                  {totals.deliveryFee === 0 ? (
                    <span className="text-[#154734]">FREE</span>
                  ) : (
                    formatINR(totals.deliveryFee)
                  )}
                </dd>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#154734]">
                  <dt>Coupon Discount ({appliedCoupon?.code})</dt>
                  <dd className="font-bold">-{formatINR(totals.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5DEC9] pt-3 text-base font-extrabold text-[#11241B]">
                <dt>Total Payable</dt>
                <dd>{formatINR(totals.totalAmount)}</dd>
              </div>
            </dl>

            {totals.subtotal < deliverySettings.minOrderAmount && (
              <p className="text-xs font-semibold text-amber-700">
                Minimum order amount is {formatINR(deliverySettings.minOrderAmount)}.
              </p>
            )}

            <Link
              href={checkoutHref}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#154734] py-3 text-sm font-bold text-[#FCF9F2] transition hover:bg-[#0E3224]"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
