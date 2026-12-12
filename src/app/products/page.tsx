"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "@/lib/data/sample-store";
import type { Category, Product } from "@/lib/types";

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") || "all";
  const initialQuery = searchParams.get("q") || "";
  const initialSort = searchParams.get("sort") || "popular";

  const [categories, setCategories] = useState<Category[]>(SAMPLE_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [query, setQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState(initialSort);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedCat(searchParams.get("cat") || "all");
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    fetch("/api/storefront")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.categories) setCategories(data.categories);
        if (data.products) setProducts(data.products);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const activeCatObj = categories.find((c) => c.slug === selectedCat);
    const q = query.trim().toLowerCase();

    const list = products.filter((p) => {
      if (p.isArchived) return false;
      if (selectedCat !== "all" && activeCatObj && p.categoryId !== activeCatObj.id) {
        return false;
      }
      if (organicOnly && !p.isOrganic) return false;
      if (inStockOnly && !p.variants.some((v) => v.isActive && v.stock > 0)) return false;
      if (q) {
        const hay = `${p.name} ${p.shortTag} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const minPrice = (p: Product) =>
      Math.min(...p.variants.filter((v) => v.isActive).map((v) => v.price));

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return minPrice(a) - minPrice(b);
      if (sortBy === "price_desc") return minPrice(b) - minPrice(a);
      if (sortBy === "rating") return b.rating - a.rating;
      return Number(b.isBestSeller) - Number(a.isBestSeller);
    });
  }, [categories, inStockOnly, organicOnly, products, query, selectedCat, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#154734] sm:text-3xl">
            Fresh Dairy Catalog
          </h1>
          <p className="text-sm text-[#495D53]">
            Browse chilled farm milk, curd, paneer, bilona ghee, butter, cheese, and milk sweets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-bold text-[#495D53]">
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-[#E5DEC9] bg-white px-3 py-2 text-xs font-bold text-[#11241B]"
          >
            <option value="popular">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
            selectedCat === "all"
              ? "bg-[#154734] text-[#FCF9F2]"
              : "border border-[#E5DEC9] bg-white text-[#11241B] hover:border-[#154734]"
          }`}
        >
          All Dairy
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.slug)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedCat === cat.slug
                ? "bg-[#154734] text-[#FCF9F2]"
                : "border border-[#E5DEC9] bg-white text-[#11241B] hover:border-[#154734]"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#154734]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters:
          </span>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#11241B]">
            <input
              type="checkbox"
              checked={organicOnly}
              onChange={(e) => setOrganicOnly(e.target.checked)}
              className="h-4 w-4 accent-[#154734]"
            />
            Organic Only
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#11241B]">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-4 w-4 accent-[#154734]"
            />
            In Stock Only
          </label>
        </div>

        <span className="text-xs font-semibold text-[#495D53]">
          {filtered.length} product{filtered.length === 1 ? "" : "s"} shown
        </span>
      </div>

      {loading && products.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl bg-[#EFE7D4]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DEC9] bg-white p-10 text-center">
          <p className="text-base font-bold text-[#154734]">No matching dairy items found</p>
          <p className="mt-1 text-sm text-[#495D53]">
            Try clearing your search or category filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCat("all");
              setQuery("");
              setOrganicOnly(false);
              setInStockOnly(false);
            }}
            className="mt-4 rounded-xl bg-[#154734] px-5 py-2 text-xs font-bold text-[#FCF9F2]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-[#EFE7D4]" />}>
      <ProductsContent />
    </Suspense>
  );
}
