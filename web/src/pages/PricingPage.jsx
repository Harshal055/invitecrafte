import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, X } from "lucide-react";
import { SUBSCRIPTION_PLANS } from "@shared-types/index.js";
import { useInviteStore } from "../store/useInviteStore";
import { inviteApi } from "../services/api";

function loadRazorpayScript() {
  if (typeof window !== "undefined" && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PricingPage() {
  const navigate = useNavigate();
  const { user, applySubscriptionResult } = useInviteStore();
  const currentPlan = String(user?.plan || user?.subscription?.plan || "free").toLowerCase();

  const [busyPlan, setBusyPlan] = useState(null);
  const [sandboxOrder, setSandboxOrder] = useState(null);
  const [upiId, setUpiId] = useState("priya@okicici");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  async function handleChoosePlan(plan) {
    if (plan.priceInr === 0) {
      navigate("/templates");
      return;
    }
    setError("");
    setFeedback("");
    setBusyPlan(plan.id);

    try {
      const order = await inviteApi.createBillingOrder(plan.id);
      if (order.mode === "razorpay" && order.keyId) {
        const ok = await loadRazorpayScript();
        if (!ok) throw new Error("Failed to load Razorpay Checkout SDK.");
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: "InviteCraft",
          description: `${plan.name} Plan`,
          prefill: { name: user?.name || "", email: user?.email || "" },
          theme: { color: "#0B5D4E" },
          handler: async (resp) => {
            try {
              const verified = await inviteApi.verifyBillingPayment({
                planId: plan.id,
                orderId: resp.razorpay_order_id,
                paymentId: resp.razorpay_payment_id,
                signature: resp.razorpay_signature,
              });
              applySubscriptionResult(verified);
              setFeedback(verified.message || `Upgraded to ${plan.name}!`);
            } catch (err) {
              setError(
                `${err.message || "We couldn't confirm the payment."} If money was taken, quote payment ID ${resp.razorpay_payment_id}.`
              );
            }
          },
        });
        rzp.open();
      } else {
        setSandboxOrder(order);
      }
    } catch (err) {
      setError(err.message || "Could not start checkout.");
    } finally {
      setBusyPlan(null);
    }
  }

  async function handleConfirmSandboxUpi(e) {
    e.preventDefault();
    if (!sandboxOrder) return;
    setBusyPlan(sandboxOrder.plan.id);
    setError("");
    try {
      const verified = await inviteApi.verifyBillingPayment({
        planId: sandboxOrder.plan.id,
        orderId: sandboxOrder.orderId,
        paymentId: `pay_upi_${Date.now()}`,
      });
      applySubscriptionResult(verified);
      setFeedback(`${verified.message} Premium designs are now unlocked.`);
      setSandboxOrder(null);
    } catch (err) {
      setError(err.message || "Payment verification failed.");
    } finally {
      setBusyPlan(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight">Plans</h1>
      <p className="mt-2 text-muted">Pay once per celebration, by UPI or card. No subscription.</p>

      {feedback && (
        <p role="status" className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const featured = plan.id === "premium";
          return (
            <li
              key={plan.id}
              className={`flex flex-col rounded-xl border p-6 ${
                featured ? "border-night bg-night text-white" : "border-line bg-surface"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold">{plan.name}</h2>
                {featured && (
                  <span className="shrink-0 rounded-md bg-accent px-2 py-1 text-xs font-semibold text-[#13201C]">
                    Most popular
                  </span>
                )}
              </div>
              <p className="mt-3">
                <span className="font-display text-4xl font-bold">₹{plan.priceInr}</span>
                {plan.priceInr > 0 && (
                  <span className={`ml-1.5 text-sm ${featured ? "text-white/70" : "text-muted"}`}>per celebration</span>
                )}
              </p>

              <ul className="mb-8 mt-6 space-y-3 text-sm">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${featured ? "text-accent" : "text-brand"}`} />
                    <span className={featured ? "text-white/90" : "text-muted"}>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={isCurrent || busyPlan === plan.id}
                onClick={() => handleChoosePlan(plan)}
                className={`btn mt-auto w-full ${
                  isCurrent
                    ? `border disabled:opacity-100 ${featured ? "border-white/30 text-white" : "border-line text-muted"}`
                    : featured
                    ? "btn-accent"
                    : "btn-primary"
                }`}
              >
                {isCurrent
                  ? "Your plan"
                  : busyPlan === plan.id
                  ? "Opening checkout…"
                  : plan.priceInr === 0
                  ? "Browse free designs"
                  : `Get it for ₹${plan.priceInr}`}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Test checkout, used when RAZORPAY_KEY_ID is not set in backend/.env */}
      {sandboxOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="w-full max-w-md rounded-xl bg-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="checkout-title" className="font-display text-xl font-bold">
                Test checkout
              </h2>
              <button type="button" aria-label="Close" onClick={() => setSandboxOrder(null)} className="btn-icon">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-muted">No real money moves. Add your Razorpay keys to take live payments.</p>

            <div className="mt-5 flex items-center justify-between border-y border-line py-4">
              <span className="font-medium">{sandboxOrder.plan.name}</span>
              <span className="font-display text-2xl font-bold">₹{sandboxOrder.plan.priceInr}</span>
            </div>

            <form onSubmit={handleConfirmSandboxUpi} className="mt-5 space-y-4">
              <label className="block">
                <span className="field-label">UPI ID</span>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  className="field"
                />
              </label>
              <button type="submit" disabled={busyPlan === sandboxOrder.plan.id} className="btn btn-primary min-h-12 w-full">
                {busyPlan === sandboxOrder.plan.id ? "Confirming…" : `Pay ₹${sandboxOrder.plan.priceInr} (test)`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
