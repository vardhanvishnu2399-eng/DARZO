import { NextResponse } from "next/server";
import {
  getActiveDatabaseEngine,
  getDeliverySettings,
  listCategories,
  listCoupons,
  listProducts,
} from "@/lib/store-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const [categories, products, coupons, settings] = await Promise.all([
    listCategories(false),
    listProducts(false),
    listCoupons(false),
    getDeliverySettings(),
  ]);
  return NextResponse.json({
    engine: getActiveDatabaseEngine(),
    categories,
    products,
    coupons,
    settings,
  });
}
