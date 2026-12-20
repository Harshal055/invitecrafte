import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";

const REASONS = {
  save: "Create a free account to keep this invitation safe and edit it on any device.",
  publish: "Create a free account to publish your invitation.",
  share: "Create a free account to add guests and send them their invitation links.",
};

/**
 * Asks a visitor who isn't signed in to sign in or sign up.
 * Whatever they made so far is kept and moved to their account after signing in.
 */
export default function SignInPrompt({ open, reason = "save", eventId, onClose }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function go(mode) {
    navigate("/auth", { state: { mode, returnTo: eventId ? `/editor/${eventId}` : "/dashboard", intent: reason, draftId: eventId } });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-prompt-title"
        className="w-full max-w-sm rounded-2xl bg-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="signin-prompt-title" className="font-display text-xl font-bold">
            Save your invitation
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="btn-icon">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">{REASONS[reason] || REASONS.save}</p>
        <p className="mt-2 text-sm text-muted">Everything you&apos;ve made so far comes with you.</p>
        <div className="mt-5 space-y-2">
          <button type="button" onClick={() => go("signup")} className="btn btn-primary min-h-12 w-full">
            Create free account
          </button>
          <button type="button" onClick={() => go("login")} className="btn btn-secondary min-h-12 w-full">
            I already have an account
          </button>
          <button type="button" onClick={onClose} className="w-full cursor-pointer py-2 text-sm font-medium text-muted hover:text-ink">
            Keep editing
          </button>
        </div>
      </div>
    </div>
  );
}
