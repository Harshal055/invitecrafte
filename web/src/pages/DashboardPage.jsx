import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Users, ExternalLink, RefreshCw, ScanLine, Trash2 } from "lucide-react";
import { useInviteStore } from "../store/useInviteStore";
import InvitationCard from "../components/InvitationCard";
import PromptForm from "../components/PromptForm";
import { inviteApi } from "../services/api";

function VerifyEmailBanner({ email, onVerified }) {
  const [state, setState] = useState("idle");
  const [message, setMessage] = useState("");

  async function resend() {
    setState("sending");
    try {
      const data = await inviteApi.resendVerification();
      if (data.alreadyVerified) {
        onVerified(data.user);
        return;
      }
      setState("sent");
      setMessage(data.message);
    } catch (err) {
      setState("idle");
      setMessage(err.message || "Could not send the link. Please try again.");
    }
  }

  return (
    <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-soft px-4 py-3 text-sm text-accent-ink">
      <p>
        {state === "sent" ? message : `Please confirm your email, ${email}. Check your inbox for the link we sent.`}
        {state === "idle" && message ? ` ${message}` : ""}
      </p>
      {state !== "sent" && (
        <button type="button" onClick={resend} disabled={state === "sending"} className="btn btn-secondary">
          {state === "sending" ? "Sending…" : "Send a new link"}
        </button>
      )}
    </div>
  );
}

const SUGGESTIONS = ["Royal Marathi wedding", "Midnight violet sangeet", "Blush rose ring ceremony"];

function countSeats(list) {
  return list.reduce((sum, g) => sum + (g.rsvp.guestCount || 1), 0);
}

export default function DashboardPage() {
  const { user, isAuthenticated, events, guests, loading, hasLoaded, error, syncFromServer, deleteEvent, markEmailVerified } =
    useInviteStore();

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const accepted = guests.filter((g) => g.rsvp.status === "accepted");
  const stats = [
    { label: "Guests invited", value: guests.length },
    { label: "Replied yes", value: accepted.length },
    { label: "Seats to plan for", value: countSeats(accepted) },
    { label: "Arrived", value: guests.filter((g) => g.checkedIn).length },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          {isAuthenticated ? <>{user.name.split(" ")[0]}&apos;s events</> : "Your invitations"}
        </h1>
        <button type="button" onClick={syncFromServer} className="btn btn-secondary">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {isAuthenticated && user.emailVerified === false && (
        <VerifyEmailBanner email={user.email} onVerified={markEmailVerified} />
      )}

      {!isAuthenticated && (
        <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-soft px-4 py-3 text-sm text-accent-ink">
          <p>
            You&apos;re trying InviteCraft without an account. Your invitations are kept in this browser until you
            sign in, then they move to your account.
          </p>
          <Link to="/auth" state={{ mode: "signup" }} className="btn btn-secondary">
            Create free account
          </Link>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
          We couldn&apos;t reach the server, so this may be out of date. {error}
        </p>
      )}

      <dl className="panel mt-6 grid grid-cols-2 sm:grid-cols-4">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={`flex flex-col-reverse justify-end px-5 py-4 ${i % 2 ? "border-l border-line" : ""} ${
              i > 1 ? "border-t border-line sm:border-t-0" : ""
            } ${i === 2 ? "sm:border-l" : ""}`}
          >
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="font-display text-3xl font-bold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <PromptForm label="Start a new invitation" suggestions={SUGGESTIONS} className="panel mt-4 p-5" />

      {hasLoaded && events.length === 0 && (
        <div className="mt-10 py-12 text-center">
          <h2 className="font-display text-xl font-bold">No invitations yet</h2>
          <p className="mt-2 text-muted">Describe your event above, or start from a ready-made design.</p>
          <Link to="/templates" className="btn btn-primary mt-5">
            Browse templates
          </Link>
        </div>
      )}

      <ul className="mt-8 grid gap-5 lg:grid-cols-2">
        {events.map((evt) => {
          const evtGuests = guests.filter((g) => g.eventId === evt.id);
          const coming = evtGuests.filter((g) => g.rsvp.status === "accepted");
          const waiting = evtGuests.filter((g) => g.rsvp.status === "pending").length;
          const previewGuest = evtGuests.find((g) => g.status !== "revoked");

          return (
            <li key={evt.id} className="panel flex flex-col gap-5 p-4 sm:flex-row">
              <Link to={`/editor/${evt.id}`} aria-label={`Edit ${evt.title}`} className="mx-auto w-44 shrink-0 sm:mx-0">
                <InvitationCard
                  designData={evt.designData}
                  guestName={previewGuest ? previewGuest.name.split(" ")[0] : "Guest"}
                  compact
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-bold leading-snug">{evt.title}</h2>
                  <span
                    className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${
                      evt.status === "published" ? "bg-brand text-on-brand" : "bg-accent-soft text-accent-ink"
                    }`}
                  >
                    {evt.status === "published" ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">{evt.designData.fields.dateLabel}</p>
                <p className="text-sm text-muted">{evt.designData.fields.venueName}</p>

                <p className="my-4 text-sm">
                  {evtGuests.length === 0 ? (
                    <span className="text-muted">No guests added yet</span>
                  ) : (
                    <>
                      <strong>{coming.length}</strong> of {evtGuests.length} coming
                      {waiting > 0 && <span className="text-muted">, {waiting} yet to reply</span>}
                    </>
                  )}
                </p>

                <div className="mt-auto flex flex-wrap gap-2">
                  <Link to={`/editor/${evt.id}`} className="btn btn-primary flex-1">
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Link>
                  {!evt.isGuestDraft && (
                    <>
                      <Link to={`/events/${evt.id}/share`} className="btn btn-secondary flex-1">
                        <Users className="h-4 w-4" />
                        Guests
                      </Link>
                      <Link to={`/events/${evt.id}/checkin`} aria-label="Check-in" title="Check-in" className="btn-icon">
                        <ScanLine className="h-4 w-4" />
                      </Link>
                    </>
                  )}
                  {previewGuest && (
                    <Link to={`/i/${previewGuest.token}`} aria-label="View as guest" title="View as guest" className="btn-icon">
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  )}
                  <button
                    type="button"
                    aria-label="Delete event"
                    title="Delete event"
                    onClick={() => {
                      if (window.confirm(`Delete "${evt.title}" and all its guest links?`)) {
                        deleteEvent(evt.id);
                      }
                    }}
                    className="btn-icon hover:border-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
