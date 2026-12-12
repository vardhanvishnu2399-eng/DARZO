import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth-guard";
import { listProducts, updateLocalDatabase } from "@/lib/store-service";
import { getServiceRoleSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

const createProductSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2),
  shortTag: z.string().default("Farm fresh"),
  description: z.string().min(5),
  originNote: z.string().default("DARZO Creamery"),
  shelfLife: z.string().default("48 hours refrigerated"),
  artwork: z.enum(["milk", "curd", "paneer", "ghee", "butter", "cheese", "sweets", "buttermilk"]),
  imageUrl: z.string().optional().or(z.literal("")),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isOrganic: z.boolean().default(false),
  variantLabel: z.string().min(1),
  weightGrams: z.number().int().min(10).default(500),
  price: z.number().int().min(1),
  mrp: z.number().int().min(1),
  stock: z.number().int().min(0),
});

const patchProductSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  name: z.string().min(2).optional(),
  shortTag: z.string().optional(),
  description: z.string().optional(),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isOrganic: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  price: z.number().int().min(1).optional(),
  mrp: z.number().int().min(1).optional(),
  stock: z.number().int().min(0).optional(),
  imageUrl: z.string().optional(),
});

export async function GET() {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }
  const products = await listProducts(true);
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const body = await req.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const slug = `${d.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}`;

  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json({ error: "Service role key missing" }, { status: 500 });
    }
    const { data: prod, error } = await adminSupabase
      .from("products")
      .insert({
        category_id: d.categoryId,
        name: d.name,
        slug,
        short_tag: d.shortTag,
        description: d.description,
        origin_note: d.originNote,
        shelf_life: d.shelfLife,
        artwork: d.artwork,
        image_url: d.imageUrl || null,
        is_featured: d.isFeatured,
        is_best_seller: d.isBestSeller,
        is_organic: d.isOrganic,
      })
      .select("*")
      .single();

    if (error || !prod) {
      return NextResponse.json({ error: error?.message || "Failed to insert product" }, { status: 500 });
    }

    await adminSupabase.from("product_variants").insert({
      product_id: prod.id,
      label: d.variantLabel,
      weight_grams: d.weightGrams,
      price: d.price,
      mrp: d.mrp,
      stock: d.stock,
      sku: `DRZ-${Date.now().toString().slice(-6)}`,
    });

    const products = await listProducts(true);
    return NextResponse.json({ products }, { status: 201 });
  }

  const productId = `prod-${Date.now()}`;
  const newProduct: Product = {
    id: productId,
    categoryId: d.categoryId,
    name: d.name,
    slug,
    shortTag: d.shortTag,
    description: d.description,
    originNote: d.originNote,
    shelfLife: d.shelfLife,
    artwork: d.artwork,
    imageUrl: d.imageUrl || null,
    isFeatured: d.isFeatured,
    isBestSeller: d.isBestSeller,
    isOrganic: d.isOrganic,
    isArchived: false,
    rating: 4.8,
    variants: [
      {
        id: `var-${Date.now()}`,
        productId,
        label: d.variantLabel,
        weightGrams: d.weightGrams,
        price: d.price,
        mrp: d.mrp,
        stock: d.stock,
        sku: `DRZ-${Date.now().toString().slice(-5)}`,
        isActive: true,
      },
    ],
  };

  updateLocalDatabase((db) => {
    db.products.unshift(newProduct);
  });
  return NextResponse.json({ product: newProduct }, { status: 201 });
}

export async function PATCH(req: Request) {
  const adminCheck = await requireAdminSession();
  if (!adminCheck.ok) {
    return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }
  const d = parsed.data;

  if (isServerSupabaseConfigured()) {
    const adminSupabase = getServiceRoleSupabase();
    if (!adminSupabase) {
      return NextResponse.json({ error: "Service role key missing" }, { status: 500 });
    }
    const prodUpdates: Record<string, unknown> = {};
    if (d.name !== undefined) prodUpdates.name = d.name;
    if (d.shortTag !== undefined) prodUpdates.short_tag = d.shortTag;
    if (d.description !== undefined) prodUpdates.description = d.description;
    if (d.isFeatured !== undefined) prodUpdates.is_featured = d.isFeatured;
    if (d.isBestSeller !== undefined) prodUpdates.is_best_seller = d.isBestSeller;
    if (d.isOrganic !== undefined) prodUpdates.is_organic = d.isOrganic;
    if (d.isArchived !== undefined) prodUpdates.is_archived = d.isArchived;
    if (d.imageUrl !== undefined) prodUpdates.image_url = d.imageUrl || null;
    if (Object.keys(prodUpdates).length > 0) {
      await adminSupabase.from("products").update(prodUpdates).eq("id", d.productId);
    }
    if (d.variantId && (d.price !== undefined || d.mrp !== undefined || d.stock !== undefined)) {
      const varUpdates: Record<string, unknown> = {};
      if (d.price !== undefined) varUpdates.price = d.price;
      if (d.mrp !== undefined) varUpdates.mrp = d.mrp;
      if (d.stock !== undefined) varUpdates.stock = d.stock;
      await adminSupabase.from("product_variants").update(varUpdates).eq("id", d.variantId);
    }
    const products = await listProducts(true);
    return NextResponse.json({ products });
  }

  let updatedProduct: Product | null = null;
  updateLocalDatabase((db) => {
    const product = db.products.find((p) => p.id === d.productId);
    if (!product) return;
    if (d.name !== undefined) product.name = d.name;
    if (d.shortTag !== undefined) product.shortTag = d.shortTag;
    if (d.description !== undefined) product.description = d.description;
    if (d.isFeatured !== undefined) product.isFeatured = d.isFeatured;
    if (d.isBestSeller !== undefined) product.isBestSeller = d.isBestSeller;
    if (d.isOrganic !== undefined) product.isOrganic = d.isOrganic;
    if (d.isArchived !== undefined) product.isArchived = d.isArchived;
    if (d.imageUrl !== undefined) product.imageUrl = d.imageUrl || null;

    if (d.variantId) {
      const variant = product.variants.find((v) => v.id === d.variantId);
      if (variant) {
        if (d.price !== undefined) variant.price = d.price;
        if (d.mrp !== undefined) variant.mrp = d.mrp;
        if (d.stock !== undefined) variant.stock = d.stock;
      }
    }
    updatedProduct = product;
  });

  if (!updatedProduct) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ product: updatedProduct });
}
