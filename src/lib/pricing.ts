import type { Coupon, DeliverySettings, PriceCalculationResult } from "./types";

export interface PricedLineInput {
  unitPrice: number;
  quantity: number;
}

export function calculateOrderTotals(
  items: PricedLineInput[],
  settings: DeliverySettings,
  coupon?: Coupon | null,
  rawCouponCode?: string
): PriceCalculationResult {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(0, item.quantity),
    0
  );

  const deliveryFee =
    subtotal === 0 || subtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.baseDeliveryFee;

  const freeDeliveryRemaining = Math.max(0, settings.freeDeliveryThreshold - subtotal);

  let discountAmount = 0;
  let appliedCoupon: Coupon | null = null;
  let couponError: string | undefined;

  if (rawCouponCode && rawCouponCode.trim().length > 0 && !coupon) {
    couponError = `Coupon "${rawCouponCode.trim().toUpperCase()}" is invalid or expired.`;
  } else if (coupon) {
    if (!coupon.isActive) {
      couponError = `Coupon "${coupon.code}" is currently inactive.`;
    } else if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      couponError = `Coupon "${coupon.code}" has expired.`;
    } else if (subtotal < coupon.minOrderAmount) {
      couponError = `Add ₹${coupon.minOrderAmount - subtotal} more to apply ${coupon.code}.`;
    } else {
      appliedCoupon = coupon;
      if (coupon.discountType === "flat") {
        discountAmount = Math.min(subtotal, coupon.discountValue);
      } else {
        const rawPct = Math.round((subtotal * coupon.discountValue) / 100);
        discountAmount = coupon.maxDiscountAmount
          ? Math.min(rawPct, coupon.maxDiscountAmount, subtotal)
          : Math.min(rawPct, subtotal);
      }
    }
  }

  const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);

  return {
    subtotal,
    deliveryFee,
    discountAmount,
    totalAmount,
    freeDeliveryRemaining,
    appliedCoupon,
    couponError,
  };
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
