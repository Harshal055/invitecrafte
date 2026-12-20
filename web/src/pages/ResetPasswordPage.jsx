import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { inviteApi } from "../services/api";
import { useInviteStore } from "../store/useInviteStore";

const MIN_LENGTH = 8;

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const applyAuthResult = useInviteStore((s) => s.applyAuthResult);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [linkExpired, setLinkExpired] = useState(!token);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < MIN_LENGTH) {
      setError(`Use at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await inviteApi.resetPassword({ token, password });
      await applyAuthResult(data);
      navigate("/dashboard");
    } catch (err) {
      if (/invalid or has expired/i.test(err.message || "")) setLinkExpired(true);
      else setError(err.message || "Could not reset your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (linkExpired) {
    return (
      <div className="mx-auto max-w-sm px-4 py-24">
        <h1 className="font-display text-3xl font-bold tracking-tight">This link has expired</h1>
        <p className="mt-2 text-muted">
          Reset links work once and only for 1 hour. Ask for a new one from the sign-in page.
        </p>
        <Link to="/auth" className="btn btn-primary mt-6 min-h-12 w-full">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-3xl font-bold tracking-tight">Choose a new password</h1>
      <p className="mt-2 text-muted">You&apos;ll be signed out on your other devices.</p>

      {error && (
        <p role="alert" className="mt-5 rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block">
          <span className="field-label">New password</span>
          <input
            type="password"
            required
            minLength={MIN_LENGTH}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
          />
          <span className="mt-1 block text-xs text-muted">At least {MIN_LENGTH} characters.</span>
        </label>
        <label className="block">
          <span className="field-label">Type it again</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="field"
          />
        </label>
        <button type="submit" disabled={submitting} className="btn btn-primary min-h-12 w-full">
          {submitting ? "Saving…" : "Save password and sign in"}
        </button>
      </form>
    </div>
  );
}
