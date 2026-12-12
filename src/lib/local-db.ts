import fs from "fs";
import path from "path";
import {
  DEFAULT_DELIVERY_SETTINGS,
  SAMPLE_ADDRESSES,
  SAMPLE_CATEGORIES,
  SAMPLE_COUPONS,
  SAMPLE_ORDERS,
  SAMPLE_PRODUCTS,
} from "./data/sample-store";
import type {
  Address,
  Category,
  Coupon,
  DeliverySettings,
  OrderRecord,
  Product,
} from "./types";

export interface LocalDatabaseSchema {
  version: number;
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  deliverySettings: DeliverySettings;
  orders: OrderRecord[];
  addresses: Address[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "darzo-db.json");

function createInitialDb(): LocalDatabaseSchema {
  return {
    version: 1,
    categories: structuredClone(SAMPLE_CATEGORIES),
    products: structuredClone(SAMPLE_PRODUCTS),
    coupons: structuredClone(SAMPLE_COUPONS),
    deliverySettings: structuredClone(DEFAULT_DELIVERY_SETTINGS),
    orders: structuredClone(SAMPLE_ORDERS),
    addresses: structuredClone(SAMPLE_ADDRESSES),
  };
}

export function readLocalDatabase(): LocalDatabaseSchema {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const seed = createInitialDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw) as LocalDatabaseSchema;
  } catch {
    return createInitialDb();
  }
}

export function writeLocalDatabase(next: LocalDatabaseSchema): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), "utf-8");
    fs.renameSync(tmpPath, DB_PATH);
  } catch {
    // On read-only serverless filesystems, gracefully keep in-memory fallback
  }
}

export function resetLocalDatabase(): LocalDatabaseSchema {
  const seed = createInitialDb();
  writeLocalDatabase(seed);
  return seed;
}

export function getLocalDbPath(): string {
  return DB_PATH;
}
