"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Database,
  ExternalLink,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  Tag,
  Truck,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { useCart } from "@/components/cart/CartContext";
import { DairyArtwork } from "@/components/storefront/DairyArtwork";
import { formatINR } from "@/lib/pricing";
import type {
  Category,
  Coupon,
  DairyArtworkType,
  DeliverySettings,
  OrderRecord,
  OrderStatus,
  Product,
} from "@/lib/types";

type AdminTab = "products" | "orders" | "delivery";

const ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const PRODUCT_IMAGE_PRESETS = [
  { label: "Custom / SVG Artwork", value: "" },
  { label: "A2 Desi Cow Milk", value: "/images/products/a2-milk.jpg" },
  { label: "Buffalo Milk", value: "/images/products/buffalo-milk.jpg" },
  { label: "Matka Curd", value: "/images/products/matka-curd.jpg" },
  { label: "Masala Chaas", value: "/images/products/masala-chaas.jpg" },
  { label: "Malai Paneer", value: "/images/products/malai-paneer.jpg" },
  { label: "Bilona Ghee", value: "/images/products/bilona-ghee.jpg" },
  { label: "White Makhan", value: "/images/products/white-makhan.jpg" },
  { label: "Mozzarella", value: "/images/products/mozzarella.jpg" },
  { label: "Kesar Milk Peda", value: "/images/products/milk-peda.jpg" },
  { label: "Milk Kalakand", value: "/images/products/kalakand.jpg" },
];

export default function AdminPage() {
  const { user, isDemoMode, switchDemoRole } = useAuth();
  const { showToast, refreshSettings } = useCart();

  const [tab, setTab] = useState<AdminTab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [dbInfo, setDbInfo] = useState<{ engine: string; localDbPath: string | null } | null>(null);
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newProd, setNewProd] = useState({
    name: "",
    categoryId: "cat-milk",
    shortTag: "Farm fresh",
    description: "",
    artwork: "milk" as DairyArtworkType,
    imageUrl: "/images/products/a2-milk.jpg",
    variantLabel: "500 ml",
    price: 60,
    mrp: 70,
    stock: 25,
    isOrganic: true,
    isBestSeller: false,
    isFeatured: true,
  });

  const [newCatName, setNewCatName] = useState("");
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    description: "",
    discountType: "flat" as "flat" | "percent",
    discountValue: 40,
    minOrderAmount: 249,
  });
  const [pinText, setPinText] = useState("");

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes, ordRes, cpnRes, setRes, dbRes] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/admin/coupons", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
        fetch("/api/admin/database", { cache: "no-store" }),
      ]);

      if (prodRes.status === 401 || prodRes.status === 403) {
        setError("Admin privileges are required to view this dashboard.");
        setLoading(false);
        return;
      }

      const [pData, cData, oData, cpData, sData, dData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
        ordRes.json(),
        cpnRes.json(),
        setRes.json(),
        dbRes.json(),
      ]);

      if (pData.products) setProducts(pData.products);
      if (cData.categories) setCategories(cData.categories);
      if (oData.orders) setOrders(oData.orders);
      if (cpData.coupons) setCoupons(cpData.coupons);
      if (sData.settings) {
        setSettings(sData.settings);
        setPinText(sData.settings.serviceablePincodes.join(", "));
      }
      if (dData.engine) setDbInfo(dData);
    } catch {
      setError("Failed to load admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadAdminData();
    } else {
      setLoading(false);
    }
  }, [user?.role, loadAdminData]);

  if (user?.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[#E5DEC9] bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#F4B41A]" />
        <h1 className="mt-3 font-display text-2xl font-bold text-[#154734]">
          Protected Admin Area
        </h1>
        <p className="mt-2 text-sm text-[#495D53]">
          Admin role is checked server-side on all inventory, order, coupon, and delivery configuration APIs.
        </p>

        {isDemoMode ? (
          <button
            type="button"
            onClick={async () => {
              await switchDemoRole("admin");
              showToast("Switched to Admin Demo Mode");
            }}
            className="mt-5 rounded-xl bg-[#154734] px-5 py-2.5 text-sm font-bold text-[#FCF9F2]"
          >
            Enter Admin Panel (Demo Mode)
          </button>
        ) : (
          <Link
            href="/account"
            className="mt-5 inline-block rounded-xl bg-[#154734] px-5 py-2.5 text-sm font-bold text-[#FCF9F2]"
          >
            Sign In as Admin
          </Link>
        )}
      </div>
    );
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProd),
    });
    if (res.ok) {
      showToast("Product added & synced to storefront");
      setNewProd({ ...newProd, name: "", description: "" });
      loadAdminData();
    } else {
      const data = await res.json();
      showToast(data.error || "Failed to add product");
    }
  }

  async function handleUpdateProductMeta(
    productId: string,
    updates: Partial<Product>
  ) {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, ...updates }),
    });
    if (res.ok) {
      showToast("Product updated on storefront");
      loadAdminData();
    }
  }

  async function handleUpdateVariant(
    productId: string,
    variantId: string,
    price: number,
    stock: number
  ) {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, variantId, price, stock }),
    });
    if (res.ok) {
      showToast("Stock & price saved");
      loadAdminData();
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim() }),
    });
    if (res.ok) {
      setNewCatName("");
      showToast("Category added");
      loadAdminData();
    }
  }

  async function handleOrderStatusChange(orderId: string, status: OrderStatus) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Order updated to ${status.replaceAll("_", " ")}`);
      loadAdminData();
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const serviceablePincodes = pinText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{6}$/.test(s));

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baseDeliveryFee: settings.baseDeliveryFee,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        minOrderAmount: settings.minOrderAmount,
        estimatedMinutes: settings.estimatedMinutes,
        serviceablePincodes,
      }),
    });
    if (res.ok) {
      showToast("Delivery settings saved");
      await refreshSettings();
      loadAdminData();
    } else {
      showToast("Enter valid 6-digit pincodes");
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCoupon),
    });
    if (res.ok) {
      setNewCoupon({ ...newCoupon, code: "", description: "" });
      showToast("Coupon created");
      loadAdminData();
    }
  }

  async function handleToggleCoupon(id: string, isActive: boolean) {
    await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    loadAdminData();
  }

  async function handleResetDb() {
    const res = await fetch("/api/admin/database", { method: "POST" });
    if (res.ok) {
      showToast("Example database reset to seed state");
      await refreshSettings();
      loadAdminData();
    }
  }

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const lowStockCount = products.reduce(
    (sum, p) =>
      sum + p.variants.filter((v) => !p.isArchived && v.isActive && v.stock <= 10).length,
    0
  );

  const filteredOrders =
    orderFilter === "all" ? orders : orders.filter((o) => o.status === orderFilter);

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#154734] p-5 text-[#FCF9F2] shadow-md sm:p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0E3224] px-3 py-1 text-[11px] font-bold text-[#F4B41A]">
            <Database className="h-3.5 w-3.5" />
            {dbInfo?.engine === "supabase"
              ? "Supabase PostgreSQL Connected"
              : "Example Fullstack DB (data/darzo-db.json)"}
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
            DARZO Admin Operations
          </h1>
          <p className="text-xs text-[#E7E2D4] sm:text-sm">
            Changes made here sync immediately with the customer storefront, cart pricing, and order tracker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4B41A] px-4 py-2 text-xs font-extrabold text-[#11241B] hover:bg-[#F7C948]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Storefront
          </Link>
          {dbInfo?.engine === "local_json" && (
            <button
              type="button"
              onClick={handleResetDb}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3.5 py-2 text-xs font-bold text-[#FCF9F2] hover:bg-[#0E3224]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Seed DB
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      {/* Sales & Inventory Summary */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#495D53]">
            <BarChart3 className="h-3.5 w-3.5 text-[#154734]" />
            Gross Sales
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#154734]">{formatINR(totalRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#495D53]">Total Orders</p>
          <p className="mt-1 text-xl font-extrabold text-[#11241B]">{orders.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#495D53]">Active Products</p>
          <p className="mt-1 text-xl font-extrabold text-[#11241B]">
            {products.filter((p) => !p.isArchived).length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#495D53]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#F4B41A]" />
            Low Stock SKUs
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#11241B]">{lowStockCount}</p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5DEC9] pb-2">
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === "products"
              ? "bg-[#154734] text-[#FCF9F2]"
              : "bg-white text-[#11241B]"
          }`}
        >
          <Package className="h-4 w-4" />
          Products &amp; Categories ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === "orders" ? "bg-[#154734] text-[#FCF9F2]" : "bg-white text-[#11241B]"
          }`}
        >
          <Truck className="h-4 w-4" />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("delivery")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === "delivery"
              ? "bg-[#154734] text-[#FCF9F2]"
              : "bg-white text-[#11241B]"
          }`}
        >
          <Settings className="h-4 w-4" />
          Delivery &amp; Coupons
        </button>
      </div>

      {loading ? <div className="h-64 animate-pulse rounded-3xl bg-[#EFE7D4]" /> : null}

      {/* PRODUCTS TAB */}
      {!loading && tab === "products" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreateProduct}
              className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm lg:col-span-7"
            >
              <h2 className="flex items-center gap-1.5 text-base font-bold text-[#154734]">
                <Plus className="h-4 w-4" />
                Add Dairy Product
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Product Name"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                />
                <select
                  value={newProd.categoryId}
                  onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Variant e.g. 500 ml"
                  value={newProd.variantLabel}
                  onChange={(e) => setNewProd({ ...newProd, variantLabel: e.target.value })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                />
                <select
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                >
                  {PRODUCT_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.value}>
                      Image: {preset.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Price ₹"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Initial Stock"
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                  required
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Custom Image Path or URL"
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm sm:col-span-2"
                />
                <textarea
                  placeholder="Product description"
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  required
                  rows={2}
                  className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm sm:col-span-2"
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newProd.isOrganic}
                    onChange={(e) => setNewProd({ ...newProd, isOrganic: e.target.checked })}
                    className="h-4 w-4 accent-[#154734]"
                  />
                  Organic
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newProd.isBestSeller}
                    onChange={(e) => setNewProd({ ...newProd, isBestSeller: e.target.checked })}
                    className="h-4 w-4 accent-[#154734]"
                  />
                  Best Seller
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newProd.isFeatured}
                    onChange={(e) => setNewProd({ ...newProd, isFeatured: e.target.checked })}
                    className="h-4 w-4 accent-[#154734]"
                  />
                  Featured
                </label>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#154734] px-5 py-2 text-xs font-bold text-[#FCF9F2]"
              >
                Create Product
              </button>
            </form>

            {/* Categories Manager */}
            <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm lg:col-span-5">
              <h2 className="text-base font-bold text-[#154734]">Categories</h2>
              <form onSubmit={handleCreateCategory} className="flex gap-2">
                <input
                  type="text"
                  placeholder="New category name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#154734] px-4 py-2 text-xs font-bold text-[#FCF9F2]"
                >
                  Add
                </button>
              </form>
              <ul className="space-y-1.5 text-xs">
                {categories.map((c) => (
                  <li
                    key={c.id}
                    className="flex justify-between rounded-xl bg-[#FCF9F2] px-3 py-2 font-semibold"
                  >
                    <span>{c.name}</span>
                    <span className="text-[#495D53]">{c.slug}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Existing Products Stock, Image & Price Cards */}
          <div className="space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 shadow-sm ${
                  p.isArchived
                    ? "border-gray-200 bg-gray-50 opacity-75"
                    : "border-[#E5DEC9] bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E5DEC9]">
                      <DairyArtwork
                        type={p.artwork}
                        imageUrl={p.imageUrl}
                        alt={p.name}
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#11241B]">
                          {p.name} {p.isArchived && "(Archived)"}
                        </h3>
                        <Link
                          href={`/products/${p.slug}`}
                          className="text-[11px] font-bold text-[#154734] hover:underline"
                        >
                          View on store ↗
                        </Link>
                      </div>
                      <p className="text-xs text-[#495D53]">{p.shortTag}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProductMeta(p.id, { isBestSeller: !p.isBestSeller })
                      }
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                        p.isBestSeller
                          ? "bg-[#FEF3C7] text-[#154734]"
                          : "border border-[#E5DEC9] text-[#495D53]"
                      }`}
                    >
                      {p.isBestSeller ? "★ Best Seller" : "Mark Best Seller"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProductMeta(p.id, { isArchived: !p.isArchived })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E5DEC9] px-3 py-1.5 text-xs font-bold hover:border-[#154734]"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      {p.isArchived ? "Restore" : "Archive"}
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {p.variants.map((v) => (
                    <VariantEditorRow
                      key={v.id}
                      productId={p.id}
                      variantId={v.id}
                      label={v.label}
                      initialPrice={v.price}
                      initialStock={v.stock}
                      onSave={handleUpdateVariant}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {!loading && tab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {["all", ...ORDER_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                  orderFilter === st
                    ? "bg-[#154734] text-[#FCF9F2]"
                    : "border border-[#E5DEC9] bg-white text-[#11241B]"
                }`}
              >
                {st.replaceAll("_", " ")}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="text-sm font-extrabold text-[#154734] hover:underline"
                    >
                      {order.orderNumber} ↗
                    </Link>
                    <span>• {order.customerName}</span>
                    <span>({order.customerPhone})</span>
                  </div>
                  <p className="text-[#11241B]">
                    {order.items
                      .map((i) => `${i.productName} (${i.variantLabel}) ×${i.quantity}`)
                      .join(", ")}
                  </p>
                  <p className="text-[#495D53]">
                    {order.addressSnapshot.line1}, {order.addressSnapshot.pincode} • Total:{" "}
                    <strong>{formatINR(order.totalAmount)}</strong> •{" "}
                    {order.paymentMethod.toUpperCase()} ({order.paymentStatus}) • {order.deliverySlot}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor={`status-${order.id}`} className="sr-only">
                    Order status for {order.orderNumber}
                  </label>
                  <select
                    id={`status-${order.id}`}
                    value={order.status}
                    onChange={(e) =>
                      handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                    }
                    className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-xs font-bold capitalize"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DELIVERY & COUPONS TAB */}
      {!loading && tab === "delivery" && settings && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-[#154734]">
              Delivery Fees &amp; Serviceable Areas
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">Base Delivery Fee (₹)</label>
                <input
                  type="number"
                  value={settings.baseDeliveryFee}
                  onChange={(e) =>
                    setSettings({ ...settings, baseDeliveryFee: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Free Delivery Above (₹)</label>
                <input
                  type="number"
                  value={settings.freeDeliveryThreshold}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      freeDeliveryThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Minimum Order (₹)</label>
                <input
                  type="number"
                  value={settings.minOrderAmount}
                  onChange={(e) =>
                    setSettings({ ...settings, minOrderAmount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Estimated Mins</label>
                <input
                  type="number"
                  value={settings.estimatedMinutes}
                  onChange={(e) =>
                    setSettings({ ...settings, estimatedMinutes: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                Serviceable Pincodes (comma-separated 6-digit codes)
              </label>
              <input
                type="text"
                value={pinText}
                onChange={(e) => setPinText(e.target.value)}
                className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#154734] px-5 py-2 text-xs font-bold text-[#FCF9F2]"
            >
              Save Delivery Settings
            </button>
          </form>

          <div className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-[#154734]">
              <Tag className="h-4 w-4" />
              Discount Coupons
            </h2>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                placeholder="Code e.g. MILK20"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                required
                className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 uppercase"
              />
              <select
                value={newCoupon.discountType}
                onChange={(e) =>
                  setNewCoupon({
                    ...newCoupon,
                    discountType: e.target.value as "flat" | "percent",
                  })
                }
                className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
              >
                <option value="flat">Flat ₹ Off</option>
                <option value="percent">Percent % Off</option>
              </select>
              <input
                type="number"
                placeholder="Value"
                value={newCoupon.discountValue}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })
                }
                required
                className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
              />
              <input
                type="number"
                placeholder="Min Order ₹"
                value={newCoupon.minOrderAmount}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })
                }
                required
                className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
              />
              <input
                type="text"
                placeholder="Description"
                value={newCoupon.description}
                onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                required
                className="col-span-2 rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2"
              />
              <button
                type="submit"
                className="col-span-2 rounded-xl bg-[#154734] py-2 font-bold text-[#FCF9F2]"
              >
                Create Coupon
              </button>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl bg-[#FCF9F2] px-3 py-2 text-xs"
                >
                  <div>
                    <strong className="text-[#154734]">{c.code}</strong> — {c.description}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCoupon(c.id, c.isActive)}
                    className={`rounded-lg px-2.5 py-1 font-bold ${
                      c.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {c.isActive ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VariantEditorRow({
  productId,
  variantId,
  label,
  initialPrice,
  initialStock,
  onSave,
}: {
  productId: string;
  variantId: string;
  label: string;
  initialPrice: number;
  initialStock: number;
  onSave: (productId: string, variantId: string, price: number, stock: number) => void;
}) {
  const [price, setPrice] = useState(initialPrice);
  const [stock, setStock] = useState(initialStock);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3 py-2 text-xs">
      <span className="font-bold text-[#11241B]">{label}</span>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1">
          ₹
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-16 rounded-lg border border-[#E5DEC9] bg-white px-2 py-1"
          />
        </label>
        <label className="flex items-center gap-1">
          Qty
          <input
            type="number"
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
            className="w-14 rounded-lg border border-[#E5DEC9] bg-white px-2 py-1"
          />
        </label>
        <button
          type="button"
          onClick={() => onSave(productId, variantId, price, stock)}
          className="rounded-lg bg-[#154734] px-2.5 py-1 font-bold text-[#FCF9F2]"
        >
          Save
        </button>
      </div>
    </div>
  );
}
