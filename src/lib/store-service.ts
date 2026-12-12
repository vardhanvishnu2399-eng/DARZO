import { readLocalDatabase, resetLocalDatabase, writeLocalDatabase, type LocalDatabaseSchema } from "./local-db";
import { getServerSupabase, getServiceRoleSupabase, isServerSupabaseConfigured } from "./supabase/server";
import type {
  Category,
  Coupon,
  DeliverySettings,
  OrderRecord,
  OrderStatus,
  Product,
} from "./types";

export type DatabaseEngine = "supabase" | "local_json";

export function getActiveDatabaseEngine(): DatabaseEngine {
  return isServerSupabaseConfigured() ? "supabase" : "local_json";
}

export async function listCategories(includeInactive = false): Promise<Category[]> {
  if (isServerSupabaseConfigured()) {
    const supabase = await getServerSupabase();
    if (supabase) {
      let query = supabase.from("categories").select("*").order("sort_order", { ascending: true });
      if (!includeInactive) query = query.eq("is_active", true);
      const { data } = await query;
      if (data && data.length > 0) {
        return data.map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description,
          artwork: row.artwork,
          sortOrder: row.sort_order,
          isActive: row.is_active,
        }));
      }
    }
  }
  const db = readLocalDatabase();
  return includeInactive ? db.categories : db.categories.filter((c) => c.isActive);
}

export async function listProducts(includeArchived = false): Promise<Product[]> {
  if (isServerSupabaseConfigured()) {
    const supabase = await getServerSupabase();
    if (supabase) {
      let query = supabase
        .from("products")
        .select("*, product_variants(*)")
        .order("created_at", { ascending: false });
      if (!includeArchived) query = query.eq("is_archived", false);
      const { data } = await query;
      if (data && data.length > 0) {
        return data.map((row) => ({
          id: row.id,
          categoryId: row.category_id,
          name: row.name,
          slug: row.slug,
          shortTag: row.short_tag,
          description: row.description,
          originNote: row.origin_note,
          shelfLife: row.shelf_life,
          artwork: row.artwork,
          imageUrl: row.image_url,
          isFeatured: row.is_featured,
          isBestSeller: row.is_best_seller,
          isOrganic: row.is_organic,
          isArchived: row.is_archived,
          rating: Number(row.rating),
          variants: (row.product_variants || []).map(
            (v: {
              id: string;
              product_id: string;
              label: string;
              weight_grams: number;
              price: number;
              mrp: number;
              stock: number;
              sku: string;
              is_active: boolean;
            }) => ({
              id: v.id,
              productId: v.product_id,
              label: v.label,
              weightGrams: v.weight_grams,
              price: v.price,
              mrp: v.mrp,
              stock: v.stock,
              sku: v.sku,
              isActive: v.is_active,
            })
          ),
        }));
      }
    }
  }
  const db = readLocalDatabase();
  return includeArchived ? db.products : db.products.filter((p) => !p.isArchived);
}

export async function getDeliverySettings(): Promise<DeliverySettings> {
  if (isServerSupabaseConfigured()) {
    const supabase = await getServerSupabase();
    if (supabase) {
      const { data } = await supabase.from("delivery_settings").select("*").eq("id", 1).single();
      if (data) {
        return {
          baseDeliveryFee: data.base_delivery_fee,
          freeDeliveryThreshold: data.free_delivery_threshold,
          minOrderAmount: data.min_order_amount,
          serviceablePincodes: data.serviceable_pincodes,
          deliverySlots: data.delivery_slots,
          estimatedMinutes: data.estimated_minutes,
        };
      }
    }
  }
  return readLocalDatabase().deliverySettings;
}

export async function listCoupons(includeInactive = false): Promise<Coupon[]> {
  if (isServerSupabaseConfigured()) {
    const supabase = await getServerSupabase();
    if (supabase) {
      let query = supabase.from("coupons").select("*");
      if (!includeInactive) query = query.eq("is_active", true);
      const { data } = await query;
      if (data) {
        return data.map((row) => ({
          id: row.id,
          code: row.code,
          description: row.description,
          discountType: row.discount_type,
          discountValue: row.discount_value,
          minOrderAmount: row.min_order_amount,
          maxDiscountAmount: row.max_discount_amount,
          isActive: row.is_active,
          expiresAt: row.expires_at,
        }));
      }
    }
  }
  const db = readLocalDatabase();
  return includeInactive ? db.coupons : db.coupons.filter((c) => c.isActive);
}

export async function findCouponByCode(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase();
  const coupons = await listCoupons(true);
  return coupons.find((c) => c.code.toUpperCase() === normalized) || null;
}

export async function listOrders(userId?: string, isAdmin = false): Promise<OrderRecord[]> {
  if (isServerSupabaseConfigured()) {
    const supabase = isAdmin ? getServiceRoleSupabase() || (await getServerSupabase()) : await getServerSupabase();
    if (supabase) {
      let query = supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      if (!isAdmin && userId) query = query.eq("user_id", userId);
      const { data } = await query;
      if (data) {
        return data.map((row) => ({
          id: row.id,
          orderNumber: row.order_number,
          userId: row.user_id,
          customerName: row.customer_name,
          customerPhone: row.customer_phone,
          status: row.status,
          paymentMethod: row.payment_method,
          paymentStatus: row.payment_status,
          subtotal: row.subtotal,
          deliveryFee: row.delivery_fee,
          discountAmount: row.discount_amount,
          totalAmount: row.total_amount,
          couponCode: row.coupon_code,
          deliverySlot: row.delivery_slot,
          deliveryInstructions: row.delivery_instructions,
          addressSnapshot: row.address_snapshot,
          items: (row.order_items || []).map(
            (oi: {
              id: string;
              product_id: string;
              variant_id: string;
              product_name: string;
              variant_label: string;
              unit_price: number;
              quantity: number;
              line_total: number;
            }) => ({
              id: oi.id,
              productId: oi.product_id,
              variantId: oi.variant_id,
              productName: oi.product_name,
              variantLabel: oi.variant_label,
              unitPrice: oi.unit_price,
              quantity: oi.quantity,
              lineTotal: oi.line_total,
            })
          ),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    }
  }
  const db = readLocalDatabase();
  if (isAdmin) return db.orders;
  return userId ? db.orders.filter((o) => o.userId === userId) : db.orders;
}

export async function getOrderById(id: string): Promise<OrderRecord | null> {
  const all = await listOrders(undefined, true);
  return all.find((o) => o.id === id || o.orderNumber === id) || null;
}

export async function saveDemoOrder(order: OrderRecord): Promise<void> {
  updateLocalDatabase((db) => {
    for (const item of order.items) {
      const product = db.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (variant) {
        variant.stock = Math.max(0, variant.stock - item.quantity);
      }
    }
    db.orders.unshift(order);
  });
}

export async function updateOrderStatusInStore(
  orderId: string,
  status: OrderStatus
): Promise<OrderRecord | null> {
  if (isServerSupabaseConfigured()) {
    const adminClient = getServiceRoleSupabase();
    if (adminClient) {
      const { data } = await adminClient
        .from("orders")
        .update({ status })
        .eq("id", orderId)
        .select("*")
        .single();
      if (data) return getOrderById(data.id);
    }
  }
  let updated: OrderRecord | null = null;
  updateLocalDatabase((db) => {
    const order = db.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (order) {
      order.status = status;
      order.updatedAt = new Date().toISOString();
      updated = order;
    }
  });
  return updated;
}

export function updateLocalDatabase(mutator: (db: LocalDatabaseSchema) => void): LocalDatabaseSchema {
  const db = readLocalDatabase();
  mutator(db);
  writeLocalDatabase(db);
  return db;
}

export function resetExampleDatabase(): LocalDatabaseSchema {
  return resetLocalDatabase();
}
