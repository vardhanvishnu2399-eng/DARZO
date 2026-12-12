"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_DELIVERY_SETTINGS } from "@/lib/data/sample-store";
import type { CartItem, DeliverySettings, Product, ProductVariant } from "@/lib/types";

export interface DeliveryLocationState {
  area: string;
  city: string;
  pincode: string;
  serviceable: boolean;
  estimatedMinutes: number;
  provider: "google" | "mock";
}

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  location: DeliveryLocationState;
  deliverySettings: DeliverySettings;
  toastMessage: string | null;
  totalItemsCount: number;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  setDeliveryLocation: (loc: DeliveryLocationState) => void;
  refreshSettings: () => Promise<void>;
  showToast: (msg: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_KEY = "darzo_cart_v1";
const WISHLIST_KEY = "darzo_wishlist_v1";
const LOCATION_KEY = "darzo_location_v1";

const DEFAULT_LOCATION: DeliveryLocationState = {
  area: "KT Road",
  city: "Tirupati",
  pincode: "517501",
  serviceable: true,
  estimatedMinutes: 25,
  provider: "mock",
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>(["prod-a2-milk", "prod-bilona-ghee"]);
  const [location, setLocation] = useState<DeliveryLocationState>(DEFAULT_LOCATION);
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(
    DEFAULT_DELIVERY_SETTINGS
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  async function refreshSettings() {
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setDeliverySettings(data.settings);
      }
    } catch {
      // Keep default settings
    }
  }

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      const savedWish = localStorage.getItem(WISHLIST_KEY);
      const savedLoc = localStorage.getItem(LOCATION_KEY);
      if (savedCart) setItems(JSON.parse(savedCart));
      if (savedWish) setWishlistIds(JSON.parse(savedWish));
      if (savedLoc) setLocation(JSON.parse(savedLoc));
    } catch {
      // Ignore parse failures
    }
    setHydrated(true);
    refreshSettings();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
  }, [wishlistIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(LOCATION_KEY, JSON.stringify(location));
  }, [location, hydrated]);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }

  function addToCart(product: Product, variant: ProductVariant, quantity = 1) {
    if (variant.stock <= 0) {
      showToast(`${product.name} (${variant.label}) is out of stock.`);
      return;
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        const nextQty = Math.min(variant.stock, existing.quantity + quantity);
        return prev.map((i) =>
          i.variantId === variant.id ? { ...i, quantity: nextQty, maxStock: variant.stock } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id,
          productSlug: product.slug,
          productName: product.name,
          variantLabel: variant.label,
          unitPrice: variant.price,
          mrp: variant.mrp,
          quantity: Math.min(quantity, variant.stock),
          artwork: product.artwork,
          imageUrl: product.imageUrl,
          maxStock: variant.stock,
        },
      ];
    });
    showToast(`Added ${product.name} (${variant.label})`);
  }

  function updateQuantity(variantId: string, quantity: number) {
    if (quantity <= 0) {
      removeItem(variantId);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId ? { ...i, quantity: Math.min(quantity, i.maxStock) } : i
      )
    );
  }

  function removeItem(variantId: string) {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }

  function clearCart() {
    setItems([]);
  }

  function toggleWishlist(productId: string) {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? "Removed from favorites" : "Saved to favorites");
      return next;
    });
  }

  function setDeliveryLocation(loc: DeliveryLocationState) {
    setLocation(loc);
    showToast(
      loc.serviceable
        ? `Delivering to ${loc.area} (${loc.pincode})`
        : `Pincode ${loc.pincode} is currently unserviceable`
    );
  }

  const totalItemsCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        location,
        deliverySettings,
        toastMessage,
        totalItemsCount,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        toggleWishlist,
        setDeliveryLocation,
        refreshSettings,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
