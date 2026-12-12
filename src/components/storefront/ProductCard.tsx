"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Minus, Plus, Star } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { formatINR } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { DairyArtwork } from "./DairyArtwork";

export function ProductCard({ product }: { product: Product }) {
  const { items, wishlistIds, addToCart, updateQuantity, toggleWishlist } = useCart();
  const activeVariants = product.variants.filter((v) => v.isActive);
  const [selectedVariantId, setSelectedVariantId] = useState(
    activeVariants[0]?.id || ""
  );

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) || activeVariants[0];

  if (!selectedVariant) return null;

  const cartItem = items.find((i) => i.variantId === selectedVariant.id);
  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = selectedVariant.stock <= 0;
  const discountPct =
    selectedVariant.mrp > selectedVariant.price
      ? Math.round(((selectedVariant.mrp - selectedVariant.price) / selectedVariant.mrp) * 100)
      : 0;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          <Link href={`/products/${product.slug}`} className="block h-full w-full">
            <DairyArtwork
              type={product.artwork}
              imageUrl={product.imageUrl}
              alt={product.name}
            />
          </Link>

          <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
            {product.isOrganic && (
              <span className="rounded-full bg-[#154734] px-2.5 py-0.5 text-[11px] font-bold text-[#FCF9F2]">
                Organic
              </span>
            )}
            {discountPct > 0 && (
              <span className="rounded-full bg-[#F4B41A] px-2.5 py-0.5 text-[11px] font-bold text-[#11241B]">
                {discountPct}% OFF
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#154734] shadow-sm transition hover:scale-105"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? "fill-[#DC2626] text-[#DC2626]" : ""}`}
            />
          </button>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#495D53]">
            <span className="truncate font-medium">{product.shortTag}</span>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#154734]">
              <Star className="h-3.5 w-3.5 fill-[#F4B41A] text-[#F4B41A]" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <Link href={`/products/${product.slug}`} className="mt-1 block">
            <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-[#11241B] group-hover:text-[#154734]">
              {product.name}
            </h3>
          </Link>

          {/* Variant Pills */}
          <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Pack sizes">
            {activeVariants.map((variant) => {
              const active = variant.id === selectedVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-[#154734] bg-[#154734] text-[#FCF9F2]"
                      : "border-[#E5DEC9] bg-[#FCF9F2] text-[#11241B] hover:border-[#154734]"
                  }`}
                >
                  {variant.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#F2EBDA] px-3.5 py-3">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-extrabold text-[#11241B]">
              {formatINR(selectedVariant.price)}
            </span>
            {selectedVariant.mrp > selectedVariant.price && (
              <span className="text-xs text-[#495D53] line-through">
                {formatINR(selectedVariant.mrp)}
              </span>
            )}
          </div>
          {outOfStock ? (
            <span className="text-[11px] font-semibold text-red-700">Out of stock</span>
          ) : selectedVariant.stock <= 5 ? (
            <span className="text-[11px] font-semibold text-amber-700">
              Only {selectedVariant.stock} left
            </span>
          ) : null}
        </div>

        {outOfStock ? (
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-xl bg-gray-200 px-3.5 py-2 text-xs font-bold text-gray-500"
          >
            Sold Out
          </button>
        ) : cartItem ? (
          <div className="flex items-center gap-2 rounded-xl bg-[#154734] px-2 py-1 text-[#FCF9F2]">
            <button
              type="button"
              onClick={() => updateQuantity(selectedVariant.id, cartItem.quantity - 1)}
              aria-label={`Decrease quantity of ${product.name}`}
              className="rounded-lg p-1 hover:bg-[#0E3224]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[18px] text-center text-xs font-bold">
              {cartItem.quantity}
            </span>
            <button
              type="button"
              onClick={() => updateQuantity(selectedVariant.id, cartItem.quantity + 1)}
              aria-label={`Increase quantity of ${product.name}`}
              className="rounded-lg p-1 hover:bg-[#0E3224]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product, selectedVariant, 1)}
            className="rounded-xl border border-[#154734] bg-[#FCF9F2] px-4 py-2 text-xs font-bold text-[#154734] transition hover:bg-[#154734] hover:text-[#FCF9F2]"
          >
            Add
          </button>
        )}
      </div>
    </article>
  );
}
