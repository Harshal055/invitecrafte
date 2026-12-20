import React from "react";
import { Link } from "react-router-dom";
import { useInviteStore } from "../store/useInviteStore";

/** Shown by event pages when their event isn't available: loading, offline, or not found. */
export default function EventUnavailable() {
  const { hasLoaded, loading, error, syncFromServer } = useInviteStore();

  if (!hasLoaded && (loading || !error)) {
    return <p className="p-16 text-center text-sm text-muted">Loading your event…</p>;
  }

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">
        {error ? "We couldn't load your events" : "This event doesn't exist"}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {error || "It may have been deleted, or it belongs to another account."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        {error && (
          <button type="button" onClick={syncFromServer} className="btn btn-primary">
            Try again
          </button>
        )}
        <Link to="/dashboard" className="btn btn-secondary">
          Go to your events
        </Link>
      </div>
    </div>
  );
}
