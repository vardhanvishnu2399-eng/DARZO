import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth-guard";
import { getLocalDbPath } from "@/lib/local-db";
import {
  getActiveDatabaseEngine,
  listCategories,
  listCoupons,
  listOrders,
  listProducts,
  resetExampleDatabase,
} from "@/lib/store-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const [categories, products, orders, coupons] = await Promise.all([
    listCategories(true),
    listProducts(true),
    listOrders(undefined, true),
    listCoupons(true),
  ]);

  return NextResponse.json({
    engine: getActiveDatabaseEngine(),
    localDbPath: getActiveDatabaseEngine() === "local_json" ? getLocalDbPath() : null,
    counts: {
      categories: categories.length,
      products: products.length,
      orders: orders.length,
      coupons: coupons.length,
    },
  });
}

export async function POST() {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  if (getActiveDatabaseEngine() === "supabase") {
    return NextResponse.json(
      { error: "Reset is only available for the local example JSON database." },
      { status: 400 }
    );
  }

  const fresh = resetExampleDatabase();
  return NextResponse.json({
    ok: true,
    counts: {
      categories: fresh.categories.length,
      products: fresh.products.length,
      orders: fresh.orders.length,
      coupons: fresh.coupons.length,
    },
  });
}
