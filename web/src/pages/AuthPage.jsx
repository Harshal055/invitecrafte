import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useInviteStore } from "../store/useInviteStore";
import InvitationCard from "../components/InvitationCard";
import { STARTER_TEMPLATES } from "@design-engine/index.js";
import { inviteApi } from "../services/api";

export default function AuthPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { loginWithApi, registerWithApi } = useInviteStore();

  const [mode, setMode] = useState(state?.mode === "signup" ? "signup" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resetSentTo, setResetSentTo] = useState("");
  const isLogin = mode === "login";
  const isForgot = mode === "forgot";

  function switchMode(next) {
    setMode(next);
    setError("");
    setResetSentTo("");
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await inviteApi.forgotPassword(email);
      setResetSentTo(email);
    } catch (err) {
      setError(err.message || "Could not send the reset link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submit(action) {
    setError("");
    setSubmitting(true);
    try {
      await action();
      navigate(nextPathAfterSignIn());
    } catch (err) {
      setError(err.message || "Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Sends visitors back to what they were making, now saved to their account
  function nextPathAfterSignIn() {
    const { claimedDraftIds, updateEventMeta } = useInviteStore.getState();
    const newId = state?.draftId && claimedDraftIds[state.draftId];
    if (newId) {
      if (state.intent === "publish") updateEventMeta(newId, { status: "published" });
      if (state.intent === "share") return `/events/${newId}/share`;
      return `/editor/${newId}`;
    }
    const returnTo = state?.returnTo;
    if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("/editor/") && returnTo !== "/auth") return returnTo;
    return "/dashboard";
  }

  function handleSubmit(e) {
    e.preventDefault();
    submit(() => (isLogin ? loginWithApi({ email, password }) : registerWithApi({ name, email, password })));
  }

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 lg:min-h-[calc(100vh-64px)] lg:grid-cols-2">
      <div className="mx-auto w-full max-w-sm">
        {isForgot ? (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight">Reset your password</h1>
            <p className="mt-2 text-muted">Enter your account email and we&apos;ll send you a link to choose a new password.</p>
            {error && (
              <p role="alert" className="mt-5 rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
                {error}
              </p>
            )}
            {resetSentTo ? (
              <p role="status" className="mt-5 rounded-lg bg-accent-soft px-3.5 py-3 text-sm text-accent-ink">
                If an account exists for {resetSentTo}, a reset link is on its way. It works for 1 hour, so check your
                inbox and spam folder.
              </p>
            ) : (
              <form onSubmit={handleForgot} className="mt-6 space-y-4">
                <label className="block">
                  <span className="field-label">Email</span>
                  <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
                </label>
                <button type="submit" disabled={submitting} className="btn btn-primary min-h-12 w-full">
                  {submitting ? "Sending…" : "Send reset link"}
                </button>
              </form>
            )}
            <p className="mt-6 text-sm text-muted">
              Remembered it?{" "}
              <button type="button" onClick={() => switchMode("login")} className="cursor-pointer font-semibold text-brand underline underline-offset-4">
                Back to sign in
              </button>
            </p>
          </>
        ) : (
          <>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          {isLogin ? "Sign in" : "Create your account"}
        </h1>
        <p className="mt-2 text-muted">
          {isLogin ? "Pick up where you left off, on your phone or computer." : "Free for up to 25 guests."}
        </p>

        {(state?.notice || state?.draftId) && !error && (
          <p className="mt-5 rounded-lg bg-accent-soft px-3.5 py-3 text-sm text-accent-ink">
            {state.notice || "Your invitation will be saved to your account as soon as you're in."}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-5 rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!isLogin && (
            <label className="block">
              <span className="field-label">Full name</span>
              <input type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </label>
          )}
          <label className="block">
            <span className="field-label">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          </label>
          <label className="block">
            <span className="flex items-baseline justify-between">
              <span className="field-label">Password</span>
              {isLogin && (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="cursor-pointer text-sm font-medium text-brand underline underline-offset-4"
                >
                  Forgot password?
                </button>
              )}
            </span>
            <input
              type="password"
              required
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={isLogin ? undefined : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
          </label>
          <button type="submit" disabled={submitting} className="btn btn-primary min-h-12 w-full">
            {submitting ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
          </button>
        </form>

        {import.meta.env.DEV && isLogin && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => submit(() => loginWithApi({ email: "priya@invitecraft.in", password: "demo1234" }))}
            className="btn btn-secondary mt-3 min-h-12 w-full"
          >
            Use the demo account
          </button>
        )}

        <p className="mt-6 text-sm text-muted">
          {isLogin ? "New here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => switchMode(isLogin ? "signup" : "login")}
            className="cursor-pointer font-semibold text-brand underline underline-offset-4"
          >
            {isLogin ? "Create an account" : "Sign in"}
          </button>
        </p>
          </>
        )}
      </div>

      <div className="hidden rounded-2xl bg-night p-12 lg:block">
        <InvitationCard designData={STARTER_TEMPLATES[3].designData} guestName="Sneha" className="mx-auto max-w-sm" />
      </div>
    </div>
  );
}
