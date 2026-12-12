import crypto from "crypto";
import Razorpay from "razorpay";

export interface CreatePaymentOrderInput {
  orderNumber: string;
  amountInINR: number;
  receiptId: string;
}

export interface CreatePaymentOrderResult {
  provider: "razorpay" | "mock";
  providerOrderId: string;
  amountPaise: number;
  currency: "INR";
  keyId: string;
  isMock: boolean;
}

export interface PaymentProvider {
  name: "razorpay" | "mock";
  createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult>;
  verifyWebhookSignature(rawBody: string, signature: string | null): boolean;
}

class MockPaymentProvider implements PaymentProvider {
  name = "mock" as const;

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    return {
      provider: "mock",
      providerOrderId: `order_mock_${Date.now()}_${input.orderNumber}`,
      amountPaise: Math.round(input.amountInINR * 100),
      currency: "INR",
      keyId: "rzp_test_mock_mode",
      isMock: true,
    };
  }

  verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
    if (!signature) return false;
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "mock_webhook_secret";
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }
}

class RazorpayPaymentProvider implements PaymentProvider {
  name = "razorpay" as const;

  private getClient(): Razorpay {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret || keyId.includes("placeholder")) {
      throw new Error("Razorpay credentials are not configured.");
    }
    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    const client = this.getClient();
    const amountPaise = Math.round(input.amountInINR * 100);
    const created = await client.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: input.receiptId,
      notes: { orderNumber: input.orderNumber },
    });

    return {
      provider: "razorpay",
      providerOrderId: created.id,
      amountPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID!,
      isMock: false,
    };
  }

  verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret || !signature) return false;
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");
    if (expected.length !== signature.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }
}

export function getPaymentProvider(): PaymentProvider {
  const configured = process.env.PAYMENT_PROVIDER;
  const hasRealCreds =
    Boolean(process.env.RAZORPAY_KEY_ID) &&
    Boolean(process.env.RAZORPAY_KEY_SECRET) &&
    !process.env.RAZORPAY_KEY_ID!.includes("placeholder");

  if (configured === "razorpay" && hasRealCreds) {
    return new RazorpayPaymentProvider();
  }
  return new MockPaymentProvider();
}
