"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, MapPin, Plus, ShieldCheck, Truck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { useCart } from "@/components/cart/CartContext";
import { calculateOrderTotals, formatINR } from "@/lib/pricing";
import type { Coupon, PaymentMethod } from "@/lib/types";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCoupon = searchParams.get("coupon") || "";

  const { user, addresses, addAddress } = useAuth();
  const { items, deliverySettings, clearCart, showToast } = useCart();

  const [selectedAddressId, setSelectedAddressId] = useState(addresses[0]?.id || "");
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: "Home" as "Home" | "Work" | "Other",
    recipientName: user?.fullName || "",
    phone: user?.phone || "",
    line1: "",
    landmark: "",
    area: "",
    city: "Tirupati",
    pincode: "517501",
  });

  const [deliverySlot, setDeliverySlot] = useState(deliverySettings.deliverySlots[0]);
  const [instructions, setInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedAddressId && addresses[0]) {
      setSelectedAddressId(addresses[0].id);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (!initialCoupon || items.length === 0) return;
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: initialCoupon,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.valid && data.coupon) setAppliedCoupon(data.coupon);
      })
      .catch(() => {});
  }, [initialCoupon, items]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center">
        <h1 className="font-display text-2xl font-bold text-[#154734]">No items to check out</h1>
        <Link
          href="/products"
          className="mt-4 inline-block rounded-xl bg-[#154734] px-6 py-3 text-sm font-bold text-[#FCF9F2]"
        >
          Browse Dairy Products
        </Link>
      </div>
    );
  }

  const totals = calculateOrderTotals(items, deliverySettings, appliedCoupon);
  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  async function handleSaveNewAddress(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const geoRes = await fetch("/api/maps/geocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: `${newAddr.line1}, ${newAddr.pincode}` }),
    });
    const geo = await geoRes.json();

    const created = await addAddress({
      ...newAddr,
      area: newAddr.area || geo.area || "Local Area",
      city: newAddr.city || geo.city || "Tirupati",
      lat: geo.lat,
      lng: geo.lng,
      isDefault: false,
    });
    setSelectedAddressId(created.id);
    setShowNewAddress(false);
    showToast("Saved delivery address");
  }

  async function handlePlaceOrder() {
    if (!user) {
      router.push("/account?next=/checkout");
      return;
    }
    if (!selectedAddress) {
      setErrorMsg("Please select or add a delivery address.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          address: selectedAddress,
          deliverySlot,
          deliveryInstructions: instructions,
          paymentMethod,
          couponCode: appliedCoupon?.code || couponCode.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to place order.");
        return;
      }

      clearCart();
      showToast(`Order ${data.order.orderNumber} placed!`);
      const paymentParam = data.paymentOrder?.isMock ? "?mockPayment=1" : "";
      router.push(`/orders/${data.order.id}${paymentParam}`);
    } catch {
      setErrorMsg("Network error placing order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#154734] sm:text-3xl">
        Checkout
      </h1>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F4B41A] bg-[#FEF3C7] p-4">
          <p className="text-sm font-semibold text-[#11241B]">
            Please sign in to save your order history and track delivery.
          </p>
          <Link
            href="/account"
            className="rounded-xl bg-[#154734] px-4 py-2 text-xs font-bold text-[#FCF9F2]"
          >
            Sign In / Sign Up
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Address Selection */}
          <section className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#154734]">
                <MapPin className="h-4 w-4" />
                1. Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress(!showNewAddress)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#154734] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                {showNewAddress ? "Cancel" : "Add New"}
              </button>
            </div>

            {showNewAddress && (
              <form
                onSubmit={handleSaveNewAddress}
                className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-[#E5DEC9] bg-[#FCF9F2] p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  placeholder="Recipient Full Name"
                  value={newAddr.recipientName}
                  onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-white px-3 py-2 text-sm"
                />
                <input
                  type="tel"
                  placeholder="Phone (+91...)"
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="House / Flat / Street Line"
                  value={newAddr.line1}
                  onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Area / Locality"
                  value={newAddr.area}
                  onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })}
                  className="rounded-xl border border-[#E5DEC9] bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="6-Digit Pincode (e.g. 517501)"
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                  pattern="\d{6}"
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#154734] py-2 text-xs font-bold text-[#FCF9F2] sm:col-span-2"
                >
                  Verify &amp; Save Address
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {addresses.map((addr) => {
                const selected = addr.id === selectedAddress?.id;
                const serviceable = deliverySettings.serviceablePincodes.includes(addr.pincode);
                return (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition ${
                      selected
                        ? "border-[#154734] bg-[#F5EFE1]"
                        : "border-[#E5DEC9] bg-[#FCF9F2] hover:border-[#154734]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryAddress"
                      checked={selected}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1 h-4 w-4 accent-[#154734]"
                    />
                    <div className="flex-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#154734] px-2 py-0.5 text-[11px] font-bold text-[#FCF9F2]">
                          {addr.label}
                        </span>
                        <span className="font-bold text-[#11241B]">{addr.recipientName}</span>
                        <span className="text-xs text-[#495D53]">{addr.phone}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#495D53]">
                        {addr.line1}, {addr.area}, {addr.city} — <strong>{addr.pincode}</strong>
                      </p>
                      {!serviceable && (
                        <p className="mt-1 text-xs font-bold text-red-700">
                          Pincode {addr.pincode} is outside current cold-chain zone.
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* 2. Delivery Slot & Instructions */}
          <section className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#154734]">
              <Truck className="h-4 w-4" />
              2. Delivery Slot &amp; Instructions
            </h2>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {deliverySettings.deliverySlots.map((slot) => (
                <label
                  key={slot}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                    deliverySlot === slot
                      ? "border-[#154734] bg-[#F5EFE1] text-[#154734]"
                      : "border-[#E5DEC9] bg-[#FCF9F2] text-[#11241B]"
                  }`}
                >
                  <input
                    type="radio"
                    name="deliverySlot"
                    checked={deliverySlot === slot}
                    onChange={() => setDeliverySlot(slot)}
                    className="h-4 w-4 accent-[#154734]"
                  />
                  {slot}
                </label>
              ))}
            </div>

            <div>
              <label
                htmlFor="delivery-instructions"
                className="mb-1 block text-xs font-bold text-[#495D53]"
              >
                Delivery Instructions (optional)
              </label>
              <input
                id="delivery-instructions"
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Leave milk inside insulated doorstep pouch, do not ring bell"
                className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2.5 text-sm"
              />
            </div>
          </section>

          {/* 3. Payment Method */}
          <section className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#154734]">
              <CreditCard className="h-4 w-4" />
              3. Payment Method
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 ${
                  paymentMethod === "razorpay"
                    ? "border-[#154734] bg-[#F5EFE1]"
                    : "border-[#E5DEC9] bg-[#FCF9F2]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "razorpay"}
                  onChange={() => setPaymentMethod("razorpay")}
                  className="mt-1 h-4 w-4 accent-[#154734]"
                />
                <div>
                  <span className="block text-sm font-bold text-[#11241B]">
                    Razorpay (UPI / Cards)
                  </span>
                  <span className="block text-xs text-[#495D53]">
                    Server-verified payment interface (mock mode when keys unset)
                  </span>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 ${
                  paymentMethod === "cod"
                    ? "border-[#154734] bg-[#F5EFE1]"
                    : "border-[#E5DEC9] bg-[#FCF9F2]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 h-4 w-4 accent-[#154734]"
                />
                <div>
                  <span className="block text-sm font-bold text-[#11241B]">
                    Cash / UPI on Delivery
                  </span>
                  <span className="block text-xs text-[#495D53]">
                    Pay when your chilled crate arrives
                  </span>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#154734]">Order Summary</h2>

            <ul className="max-h-56 space-y-2 overflow-y-auto border-b border-[#E5DEC9] pb-3 text-xs">
              {items.map((item) => (
                <li key={item.variantId} className="flex justify-between gap-2">
                  <span>
                    <strong>{item.productName}</strong> ({item.variantLabel}) × {item.quantity}
                  </span>
                  <span className="font-bold">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#495D53]">Subtotal</dt>
                <dd className="font-semibold">{formatINR(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#495D53]">Delivery Fee</dt>
                <dd className="font-semibold">
                  {totals.deliveryFee === 0 ? "FREE" : formatINR(totals.deliveryFee)}
                </dd>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#154734]">
                  <dt>Discount ({appliedCoupon?.code})</dt>
                  <dd className="font-bold">-{formatINR(totals.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5DEC9] pt-3 text-base font-extrabold text-[#11241B]">
                <dt>Total (Server-Verified)</dt>
                <dd>{formatINR(totals.totalAmount)}</dd>
              </div>
            </dl>

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handlePlaceOrder}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#154734] py-3.5 text-sm font-extrabold text-[#FCF9F2] transition hover:bg-[#0E3224] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4 text-[#F4B41A]" />
              {submitting
                ? "Creating Order..."
                : `Place Order • ${formatINR(totals.totalAmount)}`}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#495D53]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#154734]" />
              Prices, stock &amp; discounts are verified server-side before order confirmation.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-[#EFE7D4]" />}>
      <CheckoutContent />
    </Suspense>
  );
}
