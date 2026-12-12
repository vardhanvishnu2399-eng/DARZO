"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Copy, RotateCcw, ShieldCheck, Sparkles, Tag, Truck } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { DairyArtwork } from "@/components/storefront/DairyArtwork";
import { ProductCard } from "@/components/storefront/ProductCard";
import { SAMPLE_CATEGORIES, SAMPLE_COUPONS, SAMPLE_PRODUCTS } from "@/lib/data/sample-store";
import { formatINR } from "@/lib/pricing";
import type { Category, Coupon, OrderRecord, Product } from "@/lib/types";

const CATEGORY_THUMBS: Record<string, string> = {
  "fresh-milk": "/images/products/a2-milk.jpg",
  "curd-buttermilk": "/images/products/matka-curd.jpg",
  paneer: "/images/products/malai-paneer.jpg",
  ghee: "/images/products/bilona-ghee.jpg",
  "butter-cheese": "/images/products/white-makhan.jpg",
  "milk-sweets": "/images/products/milk-peda.jpg",
};

export default function HomePage() {
  const { addToCart, deliverySettings, location, showToast } = useCart();
  const [categories, setCategories] = useState<Category[]>(SAMPLE_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [coupons, setCoupons] = useState<Coupon[]>(SAMPLE_COUPONS);
  const [recentOrders, setRecentOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [storeRes, ordersRes] = await Promise.all([
          fetch("/api/storefront", { cache: "no-store" }),
          fetch("/api/orders", { cache: "no-store" }),
        ]);
        if (storeRes.ok && active) {
          const store = await storeRes.json();
          if (store.categories) setCategories(store.categories);
          if (store.products) setProducts(store.products);
          if (store.coupons) setCoupons(store.coupons);
        }
        if (ordersRes.ok && active) {
          const ord = await ordersRes.json();
          if (ord.orders) setRecentOrders(ord.orders.slice(0, 2));
        }
      } catch {
        // Keep sample data fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const bestSellers = products.filter((p) => p.isBestSeller && !p.isArchived);
  const featured = products.filter((p) => p.isFeatured && !p.isArchived);

  function handleReorder(order: OrderRecord) {
    let added = 0;
    for (const item of order.items) {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (product && variant && variant.stock > 0) {
        addToCart(product, variant, item.quantity);
        added += 1;
      }
    }
    if (added === 0) {
      showToast("Items from that order are currently out of stock.");
    } else {
      showToast(`Added ${added} item(s) from ${order.orderNumber} to cart`);
    }
  }

  return (
    <div className="space-y-9">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#154734] via-[#17513B] to-[#0E3224] px-5 py-7 text-[#FCF9F2] shadow-lg sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-[#F4B41A]/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-[#F4B41A]/10 blur-xl" />

        <div className="relative grid grid-cols-1 items-center gap-7 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F4B41A]/30 bg-[#0E3224]/80 px-3.5 py-1 text-xs font-bold text-[#F4B41A]">
              <Clock className="h-3.5 w-3.5" />
              Chilled farm delivery in {location.estimatedMinutes} mins to {location.area}
            </div>
            <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Morning-Fresh Dairy, <span className="text-[#F4B41A]">Chilled From Farm to Door</span>
            </h1>
            <p className="max-w-xl text-sm text-[#E7E2D4] sm:text-base">
              Pure A2 milk, slow-set matka curd, soft malai paneer, bilona ghee, and handcrafted milk sweets. Free delivery above {formatINR(deliverySettings.freeDeliveryThreshold)}.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F4B41A] px-5 py-2.5 text-sm font-extrabold text-[#11241B] shadow-sm transition hover:bg-[#F7C948]"
              >
                Shop Fresh Dairy <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products?cat=milk-sweets"
                className="inline-flex items-center gap-2 rounded-xl border border-[#FCF9F2]/30 px-5 py-2.5 text-sm font-bold text-[#FCF9F2] transition hover:bg-[#0E3224]"
              >
                Explore Milk Sweets
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-5">
            <Link
              href="/products/darzo-a2-desi-cow-milk"
              className="group overflow-hidden rounded-2xl border border-white/15 bg-[#FCF9F2] p-2 shadow-md transition hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl">
                <DairyArtwork
                  type="milk"
                  imageUrl="/images/products/a2-milk.jpg"
                  alt="DARZO A2 Milk"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[#154734]">A2 Desi Milk</span>
                <span className="text-xs font-extrabold text-[#11241B]">₹46</span>
              </div>
            </Link>
            <Link
              href="/products/vedic-bilona-a2-cow-ghee"
              className="group overflow-hidden rounded-2xl border border-white/15 bg-[#FCF9F2] p-2 shadow-md transition hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl">
                <DairyArtwork
                  type="ghee"
                  imageUrl="/images/products/bilona-ghee.jpg"
                  alt="Vedic Bilona Ghee"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[#154734]">Bilona Ghee</span>
                <span className="text-xs font-extrabold text-[#11241B]">₹425</span>
              </div>
            </Link>
            <Link
              href="/products/soft-fresh-malai-paneer"
              className="group hidden overflow-hidden rounded-2xl border border-white/15 bg-[#FCF9F2] p-2 shadow-md transition hover:-translate-y-0.5 sm:block"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl">
                <DairyArtwork
                  type="paneer"
                  imageUrl="/images/products/malai-paneer.jpg"
                  alt="Soft Malai Paneer"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[#154734]">Malai Paneer</span>
                <span className="text-xs font-extrabold text-[#11241B]">₹98</span>
              </div>
            </Link>
            <Link
              href="/products/royal-kesar-milk-peda"
              className="group hidden overflow-hidden rounded-2xl border border-white/15 bg-[#FCF9F2] p-2 shadow-md transition hover:-translate-y-0.5 sm:block"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl">
                <DairyArtwork
                  type="sweets"
                  imageUrl="/images/products/milk-peda.jpg"
                  alt="Royal Kesar Peda"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[#154734]">Kesar Peda</span>
                <span className="text-xs font-extrabold text-[#11241B]">₹195</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Category Shortcuts */}
      <section aria-labelledby="categories-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="categories-heading" className="font-display text-xl font-bold text-[#154734] sm:text-2xl">
            Shop by Category
          </h2>
          <Link href="/products" className="text-xs font-bold text-[#154734] hover:underline sm:text-sm">
            View all →
          </Link>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?cat=${cat.slug}`}
              className="group flex min-w-[120px] flex-col items-center rounded-2xl border border-[#E5DEC9] bg-white p-2.5 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-[#154734] hover:shadow-md"
            >
              <div className="aspect-square w-full overflow-hidden rounded-xl">
                <DairyArtwork
                  type={cat.artwork}
                  imageUrl={CATEGORY_THUMBS[cat.slug]}
                  alt={cat.name}
                />
              </div>
              <span className="mt-2 text-xs font-bold text-[#11241B] group-hover:text-[#154734] sm:text-sm">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Offers & Coupons */}
      {coupons.length > 0 && (
        <section aria-labelledby="offers-heading">
          <div className="mb-3 flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#154734]" />
            <h2 id="offers-heading" className="font-display text-lg font-bold text-[#154734] sm:text-xl">
              Today&apos;s Dairy Offers
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#F4B41A] bg-gradient-to-r from-[#FEF3C7]/80 to-[#FFFDF6] px-4 py-3.5 shadow-2xs"
              >
                <div>
                  <span className="inline-block rounded-md bg-[#154734] px-2.5 py-0.5 text-xs font-extrabold tracking-wider text-[#F4B41A]">
                    {coupon.code}
                  </span>
                  <p className="mt-1.5 text-xs font-semibold text-[#11241B] sm:text-sm">
                    {coupon.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(coupon.code);
                    showToast(`Copied coupon ${coupon.code}`);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#154734] bg-white px-3 py-1.5 text-xs font-bold text-[#154734] transition hover:bg-[#154734] hover:text-white"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reorder Section */}
      {recentOrders.length > 0 && (
        <section aria-labelledby="reorder-heading">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-[#154734]" />
              <h2 id="reorder-heading" className="font-display text-xl font-bold text-[#154734]">
                Quick Reorder
              </h2>
            </div>
            <Link href="/orders" className="text-xs font-bold text-[#154734] hover:underline">
              All Orders →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="text-xs font-extrabold text-[#154734] hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <span className="rounded-full bg-[#F5EFE1] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#495D53]">
                      {order.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-[#11241B]">
                    {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                  </p>
                  <p className="text-xs text-[#495D53]">Total: {formatINR(order.totalAmount)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleReorder(order)}
                  className="shrink-0 rounded-xl bg-[#154734] px-3.5 py-2 text-xs font-bold text-[#FCF9F2] transition hover:bg-[#0E3224]"
                >
                  Reorder
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Best Sellers */}
      <section aria-labelledby="bestsellers-heading">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#F4B41A]" />
            <h2 id="bestsellers-heading" className="font-display text-xl font-bold text-[#154734] sm:text-2xl">
              Best Sellers
            </h2>
          </div>
          <Link href="/products?sort=popular" className="text-xs font-bold text-[#154734] hover:underline sm:text-sm">
            See all →
          </Link>
        </div>

        {loading && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-[#EFE7D4]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Featured Dairy */}
      <section aria-labelledby="featured-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="featured-heading" className="font-display text-xl font-bold text-[#154734] sm:text-2xl">
            Featured Farm Picks
          </h2>
          <Link href="/products" className="text-xs font-bold text-[#154734] hover:underline sm:text-sm">
            Browse catalog →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {featured.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Cold Chain Promise */}
      <section className="grid grid-cols-1 gap-4 rounded-3xl border border-[#E5DEC9] bg-white p-5 shadow-xs sm:grid-cols-3 sm:p-7">
        <div className="flex items-start gap-3">
          <Truck className="mt-0.5 h-6 w-6 shrink-0 text-[#154734]" />
          <div>
            <h3 className="text-sm font-bold text-[#11241B]">4°C Cold-Chain Delivery</h3>
            <p className="text-xs text-[#495D53]">
              Insulated crates keep milk, paneer, and curd chilled from farm chillers to your doorstep.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#F4B41A]" />
          <div>
            <h3 className="text-sm font-bold text-[#11241B]">26-Point Purity Tested</h3>
            <p className="text-xs text-[#495D53]">
              Every morning batch is tested for adulterants, antibiotics, and natural butterfat before dispatch.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Clock className="mt-0.5 h-6 w-6 shrink-0 text-[#154734]" />
          <div>
            <h3 className="text-sm font-bold text-[#11241B]">Flexible Morning &amp; Express Slots</h3>
            <p className="text-xs text-[#495D53]">
              Choose 25-minute express delivery or schedule early morning 6 AM milk drops.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
