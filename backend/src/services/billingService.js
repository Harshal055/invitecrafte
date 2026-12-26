import crypto from "crypto";
import { SUBSCRIPTION_PLANS } from "../../../packages/shared-types/index.js";

// Test checkout gives the plan away for free, so production never falls back to it by accident
function sandboxAllowed() {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_SANDBOX_BILLING === "true";
}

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
    if (!sandboxAllowed()) {
      const err = new Error("Paid plans aren't available yet. Please check back soon.");
      err.statusCode = 503;
      throw err;
    }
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
    signal: AbortSignal.timeout(15_000),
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
    console.error(`[InviteCraft Billing] Razorpay order creation failed (${res.status}): ${errBody.slice(0, 300)}`);
    const err = new Error("We couldn't start the payment. Please try again in a minute.");
    err.statusCode = 502;
    throw err;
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

// Checks that a webhook really came from Razorpay (signed with RAZORPAY_WEBHOOK_SECRET)
export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !rawBody || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  if (!orderId) return false;
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  // Only allow demo orders when live Razorpay credentials are NOT configured
  if (!keyId || !keySecret) {
    return sandboxAllowed() && String(orderId).startsWith("order_demo_");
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

// The signature only proves that *an* order was paid. Ask Razorpay which plan and which
// user the order was for, so a ₹99 payment can't be used to claim the ₹599 plan.
export async function orderMatchesPurchase({ orderId, userId, plan }) {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return true; // sandbox order, already checked

  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
    signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}` },
  });
  if (!res.ok) {
    const err = new Error("We couldn't confirm the payment with Razorpay. Please try again in a minute.");
    err.statusCode = 502;
    throw err;
  }
  const order = await res.json();
  return (
    order.notes?.userId === userId &&
    order.notes?.planId === plan.id &&
    order.amount === plan.priceInr * 100
  );
}
