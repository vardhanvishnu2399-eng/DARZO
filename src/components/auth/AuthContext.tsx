"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { SAMPLE_ADDRESSES, SAMPLE_DEMO_USER } from "@/lib/data/sample-store";
import { getBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Address, UserProfile, UserRole } from "@/lib/types";

interface AuthContextValue {
  user: UserProfile | null;
  addresses: Address[];
  isLoading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (fullName: string, email: string, phone: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  updateProfile: (fullName: string, phone: string) => Promise<{ error?: string }>;
  addAddress: (address: Omit<Address, "id">) => Promise<Address>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USER_STORAGE = "darzo_demo_profile_v1";
const DEMO_ADDR_STORAGE = "darzo_demo_addresses_v1";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<Address[]>(SAMPLE_ADDRESSES);
  const [isLoading, setIsLoading] = useState(true);
  const supabaseAvailable = isSupabaseConfigured();

  useEffect(() => {
    let active = true;

    async function loadSession() {
      if (supabaseAvailable) {
        const supabase = getBrowserSupabase();
        if (supabase) {
          const {
            data: { user: authUser },
          } = await supabase.auth.getUser();
          if (authUser && active) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", authUser.id)
              .single();

            setUser({
              id: authUser.id,
              fullName: profile?.full_name || authUser.email?.split("@")[0] || "Customer",
              email: profile?.email || authUser.email || "",
              phone: profile?.phone || "",
              role: profile?.role === "admin" ? "admin" : "customer",
            });

            const { data: addrRows } = await supabase
              .from("addresses")
              .select("*")
              .order("is_default", { ascending: false });

            if (addrRows && addrRows.length > 0) {
              setAddresses(
                addrRows.map((r) => ({
                  id: r.id,
                  label: r.label,
                  recipientName: r.recipient_name,
                  phone: r.phone,
                  line1: r.line1,
                  landmark: r.landmark || undefined,
                  area: r.area,
                  city: r.city,
                  pincode: r.pincode,
                  lat: r.lat ?? undefined,
                  lng: r.lng ?? undefined,
                  isDefault: r.is_default,
                }))
              );
            }
          }
        }
      } else if (active) {
        try {
          const savedUser = localStorage.getItem(DEMO_USER_STORAGE);
          const savedAddrs = localStorage.getItem(DEMO_ADDR_STORAGE);
          if (savedUser) {
            setUser(JSON.parse(savedUser));
          } else {
            setUser(SAMPLE_DEMO_USER);
            localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(SAMPLE_DEMO_USER));
          }
          if (savedAddrs) {
            setAddresses(JSON.parse(savedAddrs));
          }
        } catch {
          setUser(SAMPLE_DEMO_USER);
        }
      }
      if (active) setIsLoading(false);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, [supabaseAvailable]);

  async function signIn(email: string, password: string) {
    if (supabaseAvailable) {
      const supabase = getBrowserSupabase()!;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();
        setUser({
          id: data.user.id,
          fullName: profile?.full_name || email.split("@")[0],
          email: data.user.email || email,
          phone: profile?.phone || "",
          role: profile?.role === "admin" ? "admin" : "customer",
        });
      }
      return {};
    }

    const role: UserRole = email.toLowerCase().includes("admin") ? "admin" : "customer";
    const demoProfile: UserProfile = {
      id: role === "admin" ? "demo-admin-001" : "demo-customer-001",
      fullName: role === "admin" ? "DARZO Store Manager" : email.split("@")[0] || "Aarav Sharma",
      email,
      phone: "+91 98765 43210",
      role,
    };
    await fetch("/api/auth/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, email }),
    });
    setUser(demoProfile);
    localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(demoProfile));
    return {};
  }

  async function signUp(fullName: string, email: string, phone: string, password: string) {
    if (supabaseAvailable) {
      const supabase = getBrowserSupabase()!;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone } },
      });
      if (error) return { error: error.message };
      if (data.user) {
        setUser({
          id: data.user.id,
          fullName,
          email,
          phone,
          role: "customer",
        });
      }
      return {};
    }

    const demoProfile: UserProfile = {
      id: "demo-customer-001",
      fullName,
      email,
      phone,
      role: "customer",
    };
    await fetch("/api/auth/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "customer", email }),
    });
    setUser(demoProfile);
    localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(demoProfile));
    return {};
  }

  async function signOut() {
    if (supabaseAvailable) {
      const supabase = getBrowserSupabase();
      await supabase?.auth.signOut();
    } else {
      localStorage.removeItem(DEMO_USER_STORAGE);
    }
    setUser(null);
  }

  async function switchDemoRole(role: UserRole) {
    if (supabaseAvailable) return;
    const nextUser: UserProfile = {
      id: role === "admin" ? "demo-admin-001" : "demo-customer-001",
      fullName: role === "admin" ? "DARZO Store Manager" : "Aarav Sharma",
      email: role === "admin" ? "admin@darzo.demo" : "aarav@darzo.demo",
      phone: "+91 98765 43210",
      role,
    };
    await fetch("/api/auth/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, email: nextUser.email }),
    });
    setUser(nextUser);
    localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(nextUser));
  }

  async function updateProfile(fullName: string, phone: string) {
    if (!user) return { error: "Not signed in" };
    if (supabaseAvailable) {
      const supabase = getBrowserSupabase()!;
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, phone })
        .eq("id", user.id);
      if (error) return { error: error.message };
    }
    const updated = { ...user, fullName, phone };
    setUser(updated);
    if (!supabaseAvailable) {
      localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(updated));
    }
    return {};
  }

  async function addAddress(address: Omit<Address, "id">): Promise<Address> {
    if (supabaseAvailable && user) {
      const supabase = getBrowserSupabase()!;
      const { data } = await supabase
        .from("addresses")
        .insert({
          user_id: user.id,
          label: address.label,
          recipient_name: address.recipientName,
          phone: address.phone,
          line1: address.line1,
          landmark: address.landmark,
          area: address.area,
          city: address.city,
          pincode: address.pincode,
          lat: address.lat,
          lng: address.lng,
          is_default: address.isDefault,
        })
        .select("*")
        .single();

      if (data) {
        const created: Address = {
          id: data.id,
          label: data.label,
          recipientName: data.recipient_name,
          phone: data.phone,
          line1: data.line1,
          landmark: data.landmark || undefined,
          area: data.area,
          city: data.city,
          pincode: data.pincode,
          isDefault: data.is_default,
        };
        setAddresses((prev) => [created, ...prev]);
        return created;
      }
    }

    const created: Address = { ...address, id: `addr_${Date.now()}` };
    const next = [created, ...addresses];
    setAddresses(next);
    if (!supabaseAvailable) {
      localStorage.setItem(DEMO_ADDR_STORAGE, JSON.stringify(next));
    }
    return created;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        addresses,
        isLoading,
        isDemoMode: !supabaseAvailable,
        signIn,
        signUp,
        signOut,
        switchDemoRole,
        updateProfile,
        addAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
