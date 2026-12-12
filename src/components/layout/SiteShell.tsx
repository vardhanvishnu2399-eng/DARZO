"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  Database,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { useCart } from "@/components/cart/CartContext";
import { formatINR } from "@/lib/pricing";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isDemoMode, switchDemoRole } = useAuth();
  const {
    items,
    location,
    setDeliveryLocation,
    totalItemsCount,
    toastMessage,
    deliverySettings,
    showToast,
  } = useCart();

  const [searchQuery, setSearchQuery] = useState("");
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationInput, setLocationInput] = useState(location.pincode);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const isAdminRoute = pathname.startsWith("/admin");
  const cartSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  }

  async function handleLocationCheck(e: React.FormEvent) {
    e.preventDefault();
    setLocLoading(true);
    setLocError(null);
    try {
      const res = await fetch("/api/maps/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: locationInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLocError(data.error || "Could not verify location.");
      } else {
        setDeliveryLocation({
          area: data.area,
          city: data.city,
          pincode: data.pincode,
          serviceable: data.serviceable,
          estimatedMinutes: data.estimatedMinutes,
          provider: data.provider,
        });
        setLocationModalOpen(false);
      }
    } catch {
      setLocError("Network error checking serviceability.");
    } finally {
      setLocLoading(false);
    }
  }

  async function handleOpenAdminQuick() {
    if (isDemoMode && user?.role !== "admin") {
      await switchDemoRole("admin");
      showToast("Switched to Admin Mode");
    }
    router.push("/admin");
  }

  return (
    <div className="min-h-screen bg-[#FCF9F2] pb-24 text-[#11241B] md:pb-0">
      {/* Top Connected Database & Mode Bar */}
      <div className="border-b border-[#E5DEC9] bg-gradient-to-r from-[#154734] via-[#1D5D44] to-[#154734] px-3 py-1.5 text-xs text-[#FCF9F2]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[#F4B41A]" />
            <span>
              {isDemoMode ? (
                <>
                  Connected: <strong className="text-[#F4B41A]">Example Fullstack DB</strong> (<code>data/darzo-db.json</code>) • Live Storefront ↔ Admin Sync
                </>
              ) : (
                <>
                  Connected: <strong className="text-[#F4B41A]">Supabase PostgreSQL + RLS</strong>
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isAdminRoute ? (
              <Link
                href="/"
                className="rounded-full bg-[#F4B41A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#11241B] transition hover:bg-[#F7C948]"
              >
                ← View Live Storefront
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleOpenAdminQuick}
                className="rounded-full bg-[#F4B41A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#11241B] transition hover:bg-[#F7C948]"
              >
                Open Admin Panel →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5DEC9] bg-[#FCF9F2]/95 shadow-xs backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-xl focus-visible:outline-[#F4B41A]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#154734] text-sm font-black tracking-tight text-[#F4B41A] shadow-sm">
                DZ
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-[#154734]">
                DARZO
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setLocationInput(location.pincode);
                setLocError(null);
                setLocationModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-white px-2.5 py-1.5 text-left text-xs shadow-2xs transition hover:border-[#154734]"
              aria-label="Change delivery location"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#154734]" />
              <div className="max-w-[130px] truncate sm:max-w-[190px]">
                <span className="block truncate font-bold text-[#11241B]">
                  {location.area}, {location.pincode}
                </span>
                <span className="block truncate text-[10px] text-[#495D53]">
                  {location.serviceable
                    ? `Chilled in ${location.estimatedMinutes} mins`
                    : "Outside delivery zone"}
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden max-w-md flex-1 items-center md:flex"
            role="search"
          >
            <label htmlFor="desktop-search" className="sr-only">
              Search milk, curd, paneer, ghee, sweets
            </label>
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#495D53]" />
              <input
                id="desktop-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search A2 milk, matka curd, malai paneer, ghee..."
                className="w-full rounded-xl border border-[#E5DEC9] bg-white py-2 pl-9 pr-4 text-sm text-[#11241B] placeholder:text-[#495D53] focus:border-[#154734] focus:outline-none"
              />
            </div>
          </form>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <Link
              href="/products"
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                pathname.startsWith("/products")
                  ? "bg-[#154734] text-[#FCF9F2]"
                  : "text-[#11241B] hover:bg-[#F5EFE1]"
              }`}
            >
              Browse
            </Link>
            <Link
              href="/wishlist"
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                pathname === "/wishlist"
                  ? "bg-[#154734] text-[#FCF9F2]"
                  : "text-[#11241B] hover:bg-[#F5EFE1]"
              }`}
            >
              Favorites
            </Link>
            <Link
              href="/orders"
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                pathname.startsWith("/orders")
                  ? "bg-[#154734] text-[#FCF9F2]"
                  : "text-[#11241B] hover:bg-[#F5EFE1]"
              }`}
            >
              Orders
            </Link>
            <Link
              href="/account"
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                pathname === "/account"
                  ? "bg-[#154734] text-[#FCF9F2]"
                  : "text-[#11241B] hover:bg-[#F5EFE1]"
              }`}
            >
              {user ? user.fullName.split(" ")[0] : "Sign In"}
            </Link>
            <button
              type="button"
              onClick={handleOpenAdminQuick}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                isAdminRoute
                  ? "bg-[#F4B41A] text-[#11241B]"
                  : "bg-[#FEF3C7] text-[#154734] hover:bg-[#F4B41A]"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
            <Link
              href="/cart"
              className="ml-1 inline-flex items-center gap-2 rounded-xl bg-[#154734] px-4 py-2 text-sm font-bold text-[#FCF9F2] shadow-sm transition hover:bg-[#0E3224]"
            >
              <ShoppingBag className="h-4 w-4 text-[#F4B41A]" />
              <span>Cart</span>
              <span className="rounded-full bg-[#F4B41A] px-2 py-0.5 text-xs font-extrabold text-[#11241B]">
                {totalItemsCount}
              </span>
            </Link>
          </nav>

          {/* Mobile Quick Actions */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={handleOpenAdminQuick}
              aria-label="Admin Panel"
              className="flex h-9 items-center gap-1 rounded-xl border border-[#F4B41A] bg-[#FEF3C7] px-2.5 text-xs font-bold text-[#154734]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </button>
            <Link
              href="/wishlist"
              aria-label="Favorites"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DEC9] bg-white text-[#154734]"
            >
              <Heart className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {!isAdminRoute && (
          <div className="border-t border-[#EFE7D4] px-4 py-2 md:hidden">
            <form onSubmit={handleSearchSubmit} role="search">
              <label htmlFor="mobile-search" className="sr-only">
                Search dairy products
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#495D53]" />
                <input
                  id="mobile-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search milk, curd, paneer, ghee, sweets..."
                  className="w-full rounded-xl border border-[#E5DEC9] bg-white py-2 pl-9 pr-4 text-sm text-[#11241B] placeholder:text-[#495D53]"
                />
              </div>
            </form>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-5 sm:py-7">{children}</main>

      {/* Mobile Floating Cart Pill */}
      {totalItemsCount > 0 && pathname !== "/cart" && pathname !== "/checkout" && !isAdminRoute && (
        <div className="fixed inset-x-4 bottom-16 z-30 md:hidden">
          <Link
            href="/cart"
            className="flex items-center justify-between rounded-2xl bg-[#154734] px-4 py-3 text-xs font-bold text-[#FCF9F2] shadow-xl"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#F4B41A]" />
              <span>
                {totalItemsCount} item{totalItemsCount > 1 ? "s" : ""} •{" "}
                <strong className="text-[#F4B41A]">{formatINR(cartSubtotal)}</strong>
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-extrabold text-[#F4B41A]">
              View Cart <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      )}

      {/* Footer (Desktop) */}
      <footer className="mt-12 hidden border-t border-[#E5DEC9] bg-[#F5EFE1] py-8 md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-sm text-[#495D53]">
          <div>
            <span className="font-display text-base font-bold text-[#154734]">DARZO</span> — Farm-Fresh Dairy &amp; Traditional Milk Sweets
          </div>
          <div className="flex items-center gap-5">
            <Link href="/products" className="hover:text-[#154734]">
              All Products
            </Link>
            <Link href="/orders" className="hover:text-[#154734]">
              Track Order
            </Link>
            <Link href="/account" className="hover:text-[#154734]">
              Account
            </Link>
            <button
              type="button"
              onClick={handleOpenAdminQuick}
              className="font-bold text-[#154734] hover:underline"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#E5DEC9] bg-white/95 py-1.5 backdrop-blur md:hidden"
      >
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/" ? "text-[#154734]" : "text-[#495D53]"
          }`}
        >
          <Home className="h-5 w-5" />
          Home
        </Link>
        <Link
          href="/products"
          className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname.startsWith("/products") ? "text-[#154734]" : "text-[#495D53]"
          }`}
        >
          <LayoutGrid className="h-5 w-5" />
          Browse
        </Link>
        <Link
          href="/cart"
          className={`relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/cart" ? "text-[#154734]" : "text-[#495D53]"
          }`}
        >
          <ShoppingBag className="h-5 w-5" />
          <span>Cart ({totalItemsCount})</span>
        </Link>
        <Link
          href="/orders"
          className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname.startsWith("/orders") ? "text-[#154734]" : "text-[#495D53]"
          }`}
        >
          <ClipboardList className="h-5 w-5" />
          Orders
        </Link>
        <Link
          href={isAdminRoute ? "/admin" : "/account"}
          className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/account" || isAdminRoute ? "text-[#154734]" : "text-[#495D53]"
          }`}
        >
          <User className="h-5 w-5" />
          {isAdminRoute ? "Admin" : "Account"}
        </Link>
      </nav>

      {/* Location Modal */}
      {locationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-[#FCF9F2] p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <h2 id="location-modal-title" className="text-lg font-bold text-[#154734]">
                Select Delivery Location
              </h2>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close location modal"
                className="rounded-full p-1.5 text-[#495D53] hover:bg-[#F5EFE1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLocationCheck} className="mt-4 space-y-3">
              <label htmlFor="pincode-input" className="block text-xs font-semibold text-[#495D53]">
                Enter 6-digit pincode or street area
              </label>
              <input
                id="pincode-input"
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="e.g., 517501 or KT Road, Tirupati"
                className="w-full rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2.5 text-sm"
                required
              />
              {locError && <p className="text-xs font-semibold text-red-700">{locError}</p>}

              <div className="rounded-xl bg-[#F5EFE1] p-3 text-xs text-[#495D53]">
                Serviceable pincodes:{" "}
                <strong className="text-[#11241B]">
                  {deliverySettings.serviceablePincodes.join(", ")}
                </strong>
              </div>

              <button
                type="submit"
                disabled={locLoading}
                className="w-full rounded-xl bg-[#154734] py-2.5 text-sm font-bold text-[#FCF9F2] transition hover:bg-[#0E3224] disabled:opacity-60"
              >
                {locLoading ? "Checking serviceability..." : "Confirm Location"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#154734] px-4 py-2 text-xs font-bold text-[#FCF9F2] shadow-lg md:bottom-6"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
