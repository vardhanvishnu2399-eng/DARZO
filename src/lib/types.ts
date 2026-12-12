export type UserRole = "customer" | "admin";

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "razorpay" | "cod";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type DairyArtworkType =
  | "milk"
  | "curd"
  | "paneer"
  | "ghee"
  | "butter"
  | "cheese"
  | "sweets"
  | "buttermilk";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  artwork: DairyArtworkType;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  label: string; // e.g. "500 ml", "1 L", "250 g"
  weightGrams: number;
  price: number; // INR
  mrp: number;
  stock: number;
  sku: string;
  isActive: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  shortTag: string;
  description: string;
  originNote: string;
  shelfLife: string;
  artwork: DairyArtworkType;
  imageUrl?: string | null;
  isFeatured: boolean;
  isBestSeller: boolean;
  isOrganic: boolean;
  isArchived: boolean;
  rating: number;
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  productSlug: string;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  artwork: DairyArtworkType;
  imageUrl?: string | null;
  maxStock: number;
}

export interface Address {
  id: string;
  label: "Home" | "Work" | "Other";
  recipientName: string;
  phone: string;
  line1: string;
  landmark?: string;
  area: string;
  city: string;
  pincode: string;
  lat?: number;
  lng?: number;
  isDefault: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: "flat" | "percent";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  isActive: boolean;
  expiresAt?: string | null;
}

export interface DeliverySettings {
  baseDeliveryFee: number;
  freeDeliveryThreshold: number;
  minOrderAmount: number;
  serviceablePincodes: string[];
  deliverySlots: string[];
  estimatedMinutes: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string | null;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  couponCode?: string | null;
  deliverySlot: string;
  deliveryInstructions?: string;
  addressSnapshot: Address;
  items: OrderItemRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface PriceCalculationResult {
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  freeDeliveryRemaining: number;
  appliedCoupon: Coupon | null;
  couponError?: string;
}
