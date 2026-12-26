import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  UserPlus,
  Copy,
  Check,
  MessageCircle,
  ExternalLink,
  ShieldOff,
  ShieldCheck,
  Upload,
  Lock,
  Globe,
  RotateCw,
  ScanLine,
  Send,
  X,
  Trash2,
} from "lucide-react";
import { buildWhatsAppShareUrl, GUEST_GROUPS } from "@design-engine/index.js";
import { useInviteStore } from "../store/useInviteStore";
import { resolveAssetUrl } from "../services/api";
import { copyText } from "../utils/copyText";
import EventUnavailable from "../components/PageState";

const RSVP_LABELS = {
  accepted: { text: "Coming", cls: "text-success" },
  maybe: { text: "Maybe", cls: "text-accent-ink" },
  declined: { text: "Not coming", cls: "text-rose-700" },
  pending: { text: "No reply yet", cls: "text-muted" },
};

const FILTER_TABS = [
  { id: "all", label: "Everyone" },
  { id: "unshared", label: "Not sent" },
  { id: "viewed_pending", label: "Opened, no reply" },
  { id: "accepted", label: "Coming" },
  { id: "arrived", label: "Arrived" },
];

export default function GuestSharingPage() {
  const { id } = useParams();
  const {
    events,
    guests,
    syncFromServer,
    updateEventMeta,
    addGuest,
    importGuestsBulk,
    markGuestShared,
    toggleGuestLinkStatus,
    regenerateGuestLink,
    updateGuestGroup,
    deleteEventPhoto,
  } = useInviteStore();

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const event = events.find((e) => e.id === id);
  const eventGuests = guests.filter((g) => g.eventId === event?.id);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [group, setGroup] = useState("general");
  const [filterTab, setFilterTab] = useState("all");
  // Guest ids fixed when sending starts, so marking someone as sent can't shift the queue
  const [queueIds, setQueueIds] = useState(null);
  const [queueIndex, setQueueIndex] = useState(0);

  const [csvText, setCsvText] = useState("");
  const [showCsv, setShowCsv] = useState(false);
  const [guestError, setGuestError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [copiedSingle, setCopiedSingle] = useState(false);

  if (!event) {
    return <EventUnavailable />;
  }

  const baseUrl = window.location.origin;
  const accessMode = event.accessMode || "private";
  const singleLinkSlug = event.slug || event.id;
  const singleEventUrl = `${baseUrl}/e/${singleLinkSlug}`;

  const filters = {
    all: () => true,
    unshared: (g) => !g.shared,
    viewed_pending: (g) => (g.viewCount || 0) > 0 && g.rsvp.status === "pending",
    accepted: (g) => g.rsvp.status === "accepted",
    arrived: (g) => Boolean(g.checkedIn),
  };
  const filteredGuests = eventGuests.filter(filters[filterTab]);

  const queueList = filteredGuests.filter((g) => g.status !== "revoked");
  const currentQueueGuest = queueIds
    ? eventGuests.find((g) => g.id === queueIds[queueIndex]) || null
    : null;
  const isLastInQueue = queueIds ? queueIndex + 1 >= queueIds.length : false;

  function advanceQueue() {
    if (isLastInQueue) setQueueIds(null);
    else setQueueIndex((i) => i + 1);
  }

  function whatsAppUrlFor(guest) {
    return buildWhatsAppShareUrl({
      guestName: guest.name.split(" ")[0],
      hostTitle: event.designData.fields.headline,
      inviteUrl: `${baseUrl}/i/${guest.token}`,
      phone: guest.phone,
    });
  }

  async function handleAddGuest(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setGuestError("");
    try {
      await addGuest(event.id, { name, phone, group });
    } catch (err) {
      setGuestError(err.message);
      return;
    }
    setName("");
    setPhone("");
  }

  async function handleBulkImport() {
    const parsed = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [gName, gPhone = "", gGroup = "general"] = line.split(",").map((s) => s.trim());
        return { name: gName, phone: gPhone, group: gGroup.toLowerCase() };
      })
      .filter((g) => g.name);

    setGuestError("");
    if (parsed.length > 0) {
      try {
        await importGuestsBulk(event.id, parsed);
      } catch (err) {
        setGuestError(err.message);
        return;
      }
    }
    setCsvText("");
    setShowCsv(false);
  }

  async function handleCopyLink(guest) {
    if (!(await copyText(`${baseUrl}/i/${guest.token}`))) return;
    setCopiedId(guest.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleCopySingleLink() {
    if (!(await copyText(singleEventUrl))) return;
    setCopiedSingle(true);
    setTimeout(() => setCopiedSingle(false), 1800);
  }

  const singleWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(
    accessMode === "private"
      ? `You're invited to ${event.title}! Open your private invitation by entering your mobile number here:\n${singleEventUrl}`
      : `You're invited to ${event.title}! Open this link and enter your name & mobile number to get your personal animated invitation:\n${singleEventUrl}`
  )}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link to={`/editor/${event.id}`} aria-label="Back to editor" className="btn-icon">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Guests</h1>
            <p className="truncate text-sm text-muted">{event.title}</p>
          </div>
        </div>
        <Link to={`/events/${event.id}/checkin`} className="btn btn-secondary">
          <ScanLine className="h-4 w-4" />
          Check-in
        </Link>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="panel p-5">
            <form onSubmit={handleAddGuest} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
              <label>
                <span className="field-label">Guest name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Vikram Deshpande"
                  className="field"
                />
              </label>
              <label>
                <span className="field-label">Mobile number</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98220 11223"
                  className="field"
                />
              </label>
              <label>
                <span className="field-label">Group</span>
                <select value={group} onChange={(e) => setGroup(e.target.value)} className="field">
                  {GUEST_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-primary min-h-[42px]">
                <UserPlus className="h-4 w-4" />
                Add guest
              </button>
            </form>
            {guestError && (
              <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
                {guestError}{" "}
                <Link to="/pricing" className="font-semibold underline underline-offset-4">
                  See plans
                </Link>
              </p>
            )}

            <button
              type="button"
              aria-expanded={showCsv}
              onClick={() => setShowCsv((v) => !v)}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <Upload className="h-4 w-4" />
              {showCsv ? "Close list" : "Paste a list of guests"}
            </button>

            {showCsv && (
              <div className="mt-3">
                <label htmlFor="guest-list" className="text-sm text-muted">
                  One guest per line: name, phone, group (vip, family, friends or general)
                </label>
                <textarea
                  id="guest-list"
                  rows={4}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={"Neha Kapoor, 98100 11223, vip\nArjun Mehta, 98200 44556, family"}
                  className="field mt-2 font-mono"
                />
                <button type="button" onClick={handleBulkImport} disabled={!csvText.trim()} className="btn btn-primary mt-2">
                  Add these guests
                </button>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line">
            <div role="group" aria-label="Filter guests" className="flex max-w-full gap-5 no-scrollbar overflow-x-auto">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={filterTab === tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-medium ${
                    filterTab === tab.id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {tab.label}{" "}
                  <span className="tabular-nums opacity-75">{eventGuests.filter(filters[tab.id]).length}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={queueList.length === 0 || Boolean(currentQueueGuest)}
              onClick={() => {
                setQueueIds(queueList.map((g) => g.id));
                setQueueIndex(0);
              }}
              className="btn btn-primary mb-3"
            >
              <Send className="h-4 w-4" />
              Send to {queueList.length} on WhatsApp
            </button>
          </div>

          {currentQueueGuest && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-night p-5 text-white">
              <div>
                <p className="text-sm text-white/70">
                  Guest {queueIndex + 1} of {queueIds.length}
                </p>
                <p className="text-lg font-semibold">{currentQueueGuest.name}</p>
                <p className="text-sm text-white/70">
                  {currentQueueGuest.phone || "No number saved, so WhatsApp will ask who to send it to"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsAppUrlFor(currentQueueGuest)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => {
                    markGuestShared(currentQueueGuest.id);
                    advanceQueue();
                  }}
                  className="btn btn-accent"
                >
                  <MessageCircle className="h-4 w-4" />
                  {isLastInQueue ? "Send and finish" : "Send, then next guest"}
                </a>
                <button type="button" onClick={advanceQueue} className="btn border border-white/30 hover:bg-white/10">
                  Skip
                </button>
                <button
                  type="button"
                  aria-label="Stop sending"
                  title="Stop sending"
                  onClick={() => setQueueIds(null)}
                  className="btn border border-white/30 px-3 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {filteredGuests.length === 0 ? (
            <p className="py-12 text-center text-muted">
              {eventGuests.length === 0 ? "Add your first guest above to create their link." : "No guests here right now."}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {filteredGuests.map((guest) => {
                const rsvp = RSVP_LABELS[guest.rsvp.status] || RSVP_LABELS.pending;
                const revoked = guest.status === "revoked";
                const seats = guest.rsvp.guestCount;
                const linkStatus = revoked
                  ? "Link withdrawn"
                  : guest.viewCount
                  ? `Opened ${guest.viewCount} ${guest.viewCount === 1 ? "time" : "times"}`
                  : guest.shared
                  ? "Sent, not opened"
                  : "Not sent";
                return (
                  <li key={guest.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                    <div className="min-w-40 flex-1">
                      <p className={`font-semibold ${revoked ? "text-muted line-through" : ""}`}>{guest.name}</p>
                      <p className="text-sm text-muted">{guest.phone || "No number"}</p>
                    </div>

                    <div className="min-w-36 text-sm">
                      <p className={`font-semibold ${rsvp.cls}`}>
                        {guest.checkedIn ? "Arrived" : rsvp.text}
                        {guest.rsvp.status === "accepted" && `, ${seats} ${seats === 1 ? "seat" : "seats"}`}
                      </p>
                      <p className="text-muted">{linkStatus}</p>
                    </div>

                    <select
                      aria-label={`Group for ${guest.name}`}
                      value={guest.group || "general"}
                      onChange={(e) => updateGuestGroup(guest.id, e.target.value)}
                      className="field w-36 cursor-pointer py-2"
                    >
                      {GUEST_GROUPS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      {!revoked && (
                        <>
                          <a
                            href={whatsAppUrlFor(guest)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Send to ${guest.name} on WhatsApp`}
                            title="Send on WhatsApp"
                            onClick={() => markGuestShared(guest.id)}
                            className="btn-icon border-brand text-brand"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                          <button
                            type="button"
                            aria-label={`Copy link for ${guest.name}`}
                            title={copiedId === guest.id ? "Copied" : "Copy link"}
                            onClick={() => handleCopyLink(guest)}
                            className="btn-icon"
                          >
                            {copiedId === guest.id ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                          </button>
                          <Link
                            to={`/i/${guest.token}`}
                            aria-label={`Open ${guest.name}'s invitation`}
                            title="Open invitation"
                            className="btn-icon"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Make a new link for ${guest.name}`}
                            title="Make a new link"
                            onClick={() => {
                              if (window.confirm(`Make a new link for ${guest.name}? Their current link will stop working.`)) {
                                regenerateGuestLink(guest.id);
                              }
                            }}
                            className="btn-icon"
                          >
                            <RotateCw className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label={`${revoked ? "Restore" : "Withdraw"} ${guest.name}'s link`}
                        title={revoked ? "Restore link" : "Withdraw link"}
                        onClick={() => toggleGuestLinkStatus(guest.id)}
                        className="btn-icon"
                      >
                        {revoked ? <ShieldCheck className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {Array.isArray(event.photos) && event.photos.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-lg font-bold">Photos from guests ({event.photos.length})</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {event.photos.map((photo) => (
                  <figure key={photo.id} className="relative overflow-hidden rounded-lg border border-line bg-surface">
                    <img
                      src={resolveAssetUrl(photo.url)}
                      alt={photo.caption || `Shared by ${photo.guestName}`}
                      className="aspect-square w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Delete photo from ${photo.guestName}`}
                      title="Delete photo"
                      onClick={() => {
                        if (window.confirm("Delete this photo for everyone?")) deleteEventPhoto(event.id, photo.id);
                      }}
                      className="btn-icon absolute right-2 top-2 hover:border-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <figcaption className="p-2.5 text-sm">
                      <span className="block truncate font-medium">{photo.guestName}</span>
                      {photo.caption && <span className="block truncate text-muted">{photo.caption}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="panel p-5">
          <h2 className="font-display text-lg font-bold">One link for everyone</h2>
          <p className="mt-1 text-sm text-muted">
            Post it in a group chat. Guests enter their number to open their own invitation.
          </p>

          <fieldset className="mt-4 space-y-2">
            <legend className="sr-only">Who can use this link</legend>
            {[
              { id: "private", icon: Lock, title: "Guest list only", note: "Other numbers are turned away" },
              { id: "public", icon: Globe, title: "Anyone with the link", note: "New people join your guest list" },
            ].map(({ id: mode, icon: Icon, title, note }) => (
              <label
                key={mode}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-focus-visible:outline-2 has-focus-visible:outline-brand ${
                  accessMode === mode ? "border-brand bg-brand/5" : "border-line hover:border-brand"
                }`}
              >
                <input
                  type="radio"
                  name="access-mode"
                  className="sr-only"
                  checked={accessMode === mode}
                  onChange={() => updateEventMeta(event.id, { accessMode: mode })}
                />
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accessMode === mode ? "text-brand" : "text-muted"}`} />
                <span className="text-sm">
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-muted">{note}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <p className="mt-4 truncate rounded-lg bg-sunken px-3 py-2.5 font-mono text-xs" title={singleEventUrl}>
            {singleEventUrl}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={handleCopySingleLink} className="btn btn-secondary">
              {copiedSingle ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedSingle ? "Copied" : "Copy"}
            </button>
            <a href={singleWhatsAppUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
          <Link to={`/e/${singleLinkSlug}`} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
            Try it as a guest
          </Link>

          <div className="mt-5 border-t border-line pt-5">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={Boolean(event.privateLockEnabled)}
                onChange={(e) => updateEventMeta(event.id, { privateLockEnabled: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-brand"
              />
              <span>
                <span className="block font-semibold">Lock personal links</span>
                <span className="block text-muted">Guests confirm the last 4 digits of their number, or your PIN.</span>
              </span>
            </label>
            {event.privateLockEnabled && (
              <label className="mt-3 block">
                <span className="field-label">Event PIN, for guests without a number</span>
                <input
                  type="text"
                  maxLength={8}
                  value={event.privatePin || ""}
                  onChange={(e) => updateEventMeta(event.id, { privatePin: e.target.value })}
                  className="field font-mono"
                />
              </label>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
