"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LogOut, MapPin, ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { useCart } from "@/components/cart/CartContext";

export default function AccountPage() {
  const {
    user,
    addresses,
    isLoading,
    isDemoMode,
    signIn,
    signUp,
    signOut,
    switchDemoRole,
    updateProfile,
  } = useAuth();
  const { showToast } = useCart();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editName, setEditName] = useState(user?.fullName || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAuthError(null);
    const res =
      mode === "signin"
        ? await signIn(email, password)
        : await signUp(fullName, email, phone, password);
    if (res.error) {
      setAuthError(res.error);
    } else {
      showToast(mode === "signin" ? "Signed in to DARZO" : "Account created!");
    }
    setBusy(false);
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    const res = await updateProfile(editName || user?.fullName || "", editPhone || user?.phone || "");
    if (res.error) showToast(res.error);
    else showToast("Profile updated");
  }

  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-[#EFE7D4]" />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#E5DEC9] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex gap-2 rounded-xl bg-[#FCF9F2] p-1">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`flex-1 rounded-lg py-2 text-xs font-bold ${
              mode === "signin" ? "bg-[#154734] text-[#FCF9F2]" : "text-[#495D53]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`flex-1 rounded-lg py-2 text-xs font-bold ${
              mode === "signup" ? "bg-[#154734] text-[#FCF9F2]" : "text-[#495D53]"
            }`}
          >
            Sign Up
          </button>
        </div>

        <h1 className="font-display text-2xl font-bold text-[#154734]">
          {mode === "signin" ? "Welcome back to DARZO" : "Create your DARZO account"}
        </h1>

        <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
          {mode === "signup" && (
            <>
              <div>
                <label htmlFor="acc-name" className="mb-1 block text-xs font-bold">
                  Full Name
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-phone" className="mb-1 block text-xs font-bold">
                  Phone Number
                </label>
                <input
                  id="acc-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="acc-email" className="mb-1 block text-xs font-bold">
              Email Address
            </label>
            <input
              id="acc-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="acc-pass" className="mb-1 block text-xs font-bold">
              Password
            </label>
            <input
              id="acc-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          {authError && <p className="text-xs font-bold text-red-700">{authError}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#154734] py-3 text-sm font-bold text-[#FCF9F2]"
          >
            {busy ? "Please wait..." : mode === "signin" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#154734] sm:text-3xl">
            My Account
          </h1>
          <p className="text-sm text-[#495D53]">
            Signed in as <strong>{user.email}</strong> ({user.role})
          </p>
        </div>

        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-white px-4 py-2 text-xs font-bold text-[#11241B] hover:border-red-400 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F4B41A] bg-[#FEF3C7] p-4">
          <div className="text-xs text-[#11241B]">
            <strong>Demo Role Switcher:</strong> Supabase keys are not set, so you can preview both Customer and Admin permissions locally.
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                await switchDemoRole("customer");
                showToast("Switched to Customer mode");
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                user.role === "customer"
                  ? "bg-[#154734] text-[#FCF9F2]"
                  : "bg-white text-[#11241B]"
              }`}
            >
              Customer Mode
            </button>
            <button
              type="button"
              onClick={async () => {
                await switchDemoRole("admin");
                showToast("Switched to Admin mode");
              }}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                user.role === "admin"
                  ? "bg-[#154734] text-[#FCF9F2]"
                  : "bg-white text-[#11241B]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Mode
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form
          onSubmit={handleProfileSave}
          className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-[#154734]">
            <User className="h-4 w-4" />
            Profile Details
          </h2>
          <div>
            <label htmlFor="prof-name" className="mb-1 block text-xs font-bold">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              defaultValue={user.fullName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="mb-1 block text-xs font-bold">
              Phone
            </label>
            <input
              id="prof-phone"
              type="tel"
              defaultValue={user.phone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#154734] px-5 py-2 text-xs font-bold text-[#FCF9F2]"
          >
            Save Changes
          </button>

          {user.role === "admin" && (
            <div className="pt-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4B41A] px-4 py-2 text-xs font-extrabold text-[#11241B]"
              >
                <ShieldCheck className="h-4 w-4" />
                Open Admin Portal
              </Link>
            </div>
          )}
        </form>

        <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#154734]">
            <MapPin className="h-4 w-4" />
            Saved Delivery Addresses
          </h2>
          {addresses.map((addr) => (
            <div key={addr.id} className="rounded-xl border border-[#E5DEC9] bg-[#FCF9F2] p-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#154734] px-2 py-0.5 font-bold text-[#FCF9F2]">
                  {addr.label}
                </span>
                <strong>{addr.recipientName}</strong>
              </div>
              <p className="mt-1 text-[#495D53]">
                {addr.line1}, {addr.area}, {addr.city} — {addr.pincode}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
