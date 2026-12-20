import crypto from "crypto";
import { SUBSCRIPTION_PLANS } from "../../../packages/shared-types/index.js";

export async function createCheckoutOrder(planId, userId) {
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId && p.priceInr > 0);
  if (!plan) {
    const err = new Error("Please select a valid paid plan (basic, premium, or wedding).");
    err.statusCode = 400;
    throw err;
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const amountPaise = plan.priceInr * 100;

  if (!keyId || !keySecret) {
    return {
      mode: "sandbox",
      orderId: `order_demo_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      amount: amountPaise,
      currency: "INR",
      plan,
    };
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: `ic_${userId}_${Date.now()}`.slice(0, 40),
      notes: { userId, planId: plan.id },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Razorpay order creation failed (${res.status}): ${errBody}`);
  }

  const order = await res.json();
  return {
    mode: "razorpay",
    keyId,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency || "INR",
    plan,
  };
}

export function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  if (!orderId) return false;
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  // Only allow demo orders when live Razorpay credentials are NOT configured
  if (!keyId || !keySecret) {
    return String(orderId).startsWith("order_demo_");
  }

  if (!paymentId || !signature || String(orderId).startsWith("order_demo_")) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
