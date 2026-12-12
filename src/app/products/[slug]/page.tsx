"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Heart, Minus, Plus, ShieldCheck, Star } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { DairyArtwork } from "@/components/storefront/DairyArtwork";
import { SAMPLE_PRODUCTS } from "@/lib/data/sample-store";
import { formatINR } from "@/lib/pricing";
import type { Product } from "@/lib/types";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const { items, wishlistIds, addToCart, updateQuantity, toggleWishlist } = useCart();
  const [product, setProduct] = useState<Product | null>(
    () => SAMPLE_PRODUCTS.find((p) => p.slug === slug) || null
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/storefront")
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data.products) return;
        const found = (data.products as Product[]).find((p) => p.slug === slug) || null;
        setProduct(found);
        if (found?.variants[0]) {
          setSelectedVariantId((prev) => prev || found.variants[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (product && !selectedVariantId && product.variants[0]) {
      setSelectedVariantId(product.variants[0].id);
    }
  }, [product, selectedVariantId]);

  if (loading && !product) {
    return <div className="h-96 animate-pulse rounded-3xl bg-[#EFE7D4]" />;
  }

  if (!product) {
    return (
      <div className="rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center">
        <h1 className="text-xl font-bold text-[#154734]">Product not found</h1>
        <Link
          href="/products"
          className="mt-4 inline-block rounded-xl bg-[#154734] px-5 py-2.5 text-sm font-bold text-[#FCF9F2]"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const activeVariants = product.variants.filter((v) => v.isActive);
  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) || activeVariants[0];

  if (!selectedVariant) return null;

  const cartItem = items.find((i) => i.variantId === selectedVariant.id);
  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = selectedVariant.stock <= 0;

  return (
    <div className="space-y-6">
      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#154734] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dairy catalog
      </Link>

      <div className="grid grid-cols-1 gap-6 rounded-3xl border border-[#E5DEC9] bg-white p-5 shadow-sm md:grid-cols-12 md:p-8">
        <div className="md:col-span-5">
          <div className="aspect-square overflow-hidden rounded-2xl border border-[#E5DEC9]">
            <DairyArtwork
              type={product.artwork}
              imageUrl={product.imageUrl}
              alt={product.name}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-5 md:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {product.isOrganic && (
                  <span className="rounded-full bg-[#154734] px-3 py-1 text-xs font-bold text-[#FCF9F2]">
                    100% Organic
                  </span>
                )}
                <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#11241B]">
                  {product.shortTag}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 text-sm font-bold text-[#154734]">
                <Star className="h-4 w-4 fill-[#F4B41A] text-[#F4B41A]" />
                {product.rating.toFixed(1)}
              </span>
            </div>

            <h1 className="font-display text-2xl font-extrabold text-[#11241B] sm:text-3xl">
              {product.name}
            </h1>
            <p className="text-sm leading-relaxed text-[#495D53] sm:text-base">
              {product.description}
            </p>

            {/* Variant Selection */}
            <div className="pt-2">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#495D53]">
                Select Pack Size / Weight
              </p>
              <div className="flex flex-wrap gap-2">
                {activeVariants.map((variant) => {
                  const active = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-xl border px-4 py-2.5 text-left transition ${
                        active
                          ? "border-[#154734] bg-[#154734] text-[#FCF9F2]"
                          : "border-[#E5DEC9] bg-[#FCF9F2] text-[#11241B] hover:border-[#154734]"
                      }`}
                    >
                      <span className="block text-xs font-bold">{variant.label}</span>
                      <span className="block text-sm font-extrabold">
                        {formatINR(variant.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-1 gap-2 rounded-2xl bg-[#FCF9F2] p-4 text-xs sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#154734]" />
                <span>
                  <strong>Source:</strong> {product.originNote}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#154734]" />
                <span>
                  <strong>Shelf Life:</strong> {product.shelfLife}
                </span>
              </div>
            </div>
          </div>

          {/* Price + Cart Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DEC9] pt-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[#11241B]">
                  {formatINR(selectedVariant.price)}
                </span>
                {selectedVariant.mrp > selectedVariant.price && (
                  <span className="text-sm text-[#495D53] line-through">
                    {formatINR(selectedVariant.mrp)}
                  </span>
                )}
              </div>
              <p
                className={`text-xs font-bold ${
                  outOfStock
                    ? "text-red-700"
                    : selectedVariant.stock <= 5
                    ? "text-amber-700"
                    : "text-[#154734]"
                }`}
              >
                {outOfStock
                  ? "Currently out of stock"
                  : `In stock (${selectedVariant.stock} units available)`}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle favorite"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DEC9] bg-white text-[#154734] hover:border-[#154734]"
              >
                <Heart
                  className={`h-5 w-5 ${isWishlisted ? "fill-[#DC2626] text-[#DC2626]" : ""}`}
                />
              </button>

              {outOfStock ? (
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed rounded-xl bg-gray-200 px-6 py-3 text-sm font-bold text-gray-500"
                >
                  Out of Stock
                </button>
              ) : cartItem ? (
                <div className="flex items-center gap-3 rounded-xl bg-[#154734] px-3 py-2 text-[#FCF9F2]">
                  <button
                    type="button"
                    onClick={() => updateQuantity(selectedVariant.id, cartItem.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="rounded-lg p-1 hover:bg-[#0E3224]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[24px] text-center text-sm font-bold">
                    {cartItem.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(selectedVariant.id, cartItem.quantity + 1)}
                    aria-label="Increase quantity"
                    className="rounded-lg p-1 hover:bg-[#0E3224]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => addToCart(product, selectedVariant, 1)}
                  className="rounded-xl bg-[#154734] px-7 py-3 text-sm font-bold text-[#FCF9F2] transition hover:bg-[#0E3224]"
                >
                  Add to Cart
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
