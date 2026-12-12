import { NextResponse } from "next/server";
import { z } from "zod";
import { getMapsProvider } from "@/lib/providers/maps";
import { getDeliverySettings } from "@/lib/store-service";

const schema = z.object({
  query: z.string().min(2),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a location or 6-digit pincode." }, { status: 400 });
  }

  try {
    const settings = await getDeliverySettings();
    const provider = getMapsProvider();
    const result = await provider.resolveAddress(
      parsed.data.query,
      settings.serviceablePincodes
    );
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to resolve location." },
      { status: 500 }
    );
  }
}
