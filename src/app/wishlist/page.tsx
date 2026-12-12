"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { ProductCard } from "@/components/storefront/ProductCard";
import { SAMPLE_PRODUCTS } from "@/lib/data/sample-store";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const { wishlistIds } = useCart();
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);

  useEffect(() => {
    fetch("/api/storefront")
      .then((res) => res.json())
      .then((data) => {
        if (data.products) setProducts(data.products);
      })
      .catch(() => {});
  }, []);

  const savedProducts = products.filter(
    (p) => !p.isArchived && wishlistIds.includes(p.id)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#154734] sm:text-3xl">
          Saved Favorites
        </h1>
        <p className="text-sm text-[#495D53]">
          Your go-to daily milk, curd, ghee, and dairy favorites for one-tap ordering.
        </p>
      </div>

      {savedProducts.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center">
          <Heart className="mx-auto h-10 w-10 text-[#154734]" />
          <p className="mt-3 text-base font-bold text-[#154734]">No favorites saved yet</p>
          <p className="mt-1 text-sm text-[#495D53]">
            Tap the heart icon on any product to save it here.
          </p>
          <Link
            href="/products"
            className="mt-4 inline-block rounded-xl bg-[#154734] px-5 py-2.5 text-sm font-bold text-[#FCF9F2]"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
