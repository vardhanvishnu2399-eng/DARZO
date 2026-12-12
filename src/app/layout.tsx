import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthContext";
import { CartProvider } from "@/components/cart/CartContext";
import { SiteShell } from "@/components/layout/SiteShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "DARZO | Fresh Milk, Curd, Paneer, Ghee & Dairy Sweets",
  description:
    "Mobile-first fresh dairy shopping and delivery app for A2 milk, matka curd, malai paneer, bilona ghee, butter, cheese, and traditional milk sweets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CartProvider>
            <SiteShell>{children}</SiteShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
