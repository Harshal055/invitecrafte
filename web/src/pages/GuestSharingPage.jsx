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
  RefreshCw,
  Lock,
  Globe,
  RotateCw,
  ScanLine,
  Send,
  X,
  CheckCircle2,
} from "lucide-react";
import { buildWhatsAppShareUrl, GUEST_GROUPS } from "@design-engine/index.js";
import { useInviteStore } from "../store/useInviteStore";

const RSVP_BADGES = {
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  maybe: "bg-amber-50 text-amber-700 border-amber-200",
  declined: "bg-rose-50 text-rose-700 border-rose-200",
  pending: "bg-slate-100 text-slate-600 border-slate-200",
};

const FILTER_TABS = [
  { id: "all", label: "All Guests" },
  { id: "unshared", label: "Not Shared Yet" },
  { id: "viewed_pending", label: "Viewed · No RSVP" },
  { id: "accepted", label: "Confirmed RSVP" },
  { id: "arrived", label: "Arrived at Venue" },
];

export default function GuestSharingPage() {
  const { id } = useParams();
  const {
    events,
    guests,
    loading,
    syncFromServer,
    updateEventMeta,
    addGuest,
    importGuestsBulk,
    markGuestShared,
    toggleGuestLinkStatus,
    regenerateGuestLink,
    updateGuestGroup,
  } = useInviteStore();

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const event = events.find((e) => e.id === id) || events[0];
  const eventGuests = guests.filter((g) => g.eventId === event?.id);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [group, setGroup] = useState("general");
  const [filterTab, setFilterTab] = useState("all");
  const [queueOpen, setQueueOpen] = useState(false);
  const [queueIndex, setQueueIndex] = useState(0);

  const [csvText, setCsvText] = useState("");
  const [showCsv, setShowCsv] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [copiedSingle, setCopiedSingle] = useState(false);

  if (!event) {
    return (
      <div className="p-16 text-center text-sm text-[#645E78]">
        Loading guest list…
      </div>
    );
  }

  const baseUrl = window.location.origin;
  const accessMode = event.accessMode || "private";
  const singleLinkSlug = event.slug || event.id;
  const singleEventUrl = `${baseUrl}/e/${singleLinkSlug}`;

  const filteredGuests = eventGuests.filter((g) => {
    if (filterTab === "unshared") return !g.shared;
    if (filterTab === "viewed_pending") return (g.viewCount || 0) > 0 && g.rsvp.status === "pending";
    if (filterTab === "accepted") return g.rsvp.status === "accepted";
    if (filterTab === "arrived") return Boolean(g.checkedIn);
    return true;
  });

  const queueList = filteredGuests.filter((g) => g.status !== "revoked");
  const currentQueueGuest = queueList[queueIndex] || null;

  async function handleAddGuest(e) {
    e.preventDefault();
    if (!name.trim()) return;
    await addGuest(event.id, { name, phone, group });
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

    if (parsed.length > 0) {
      await importGuestsBulk(event.id, parsed);
    }
    setCsvText("");
    setShowCsv(false);
  }

  function handleCopyLink(guest) {
    const url = `${baseUrl}/i/${guest.token}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(guest.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function handleCopySingleLink() {
    navigator.clipboard?.writeText(singleEventUrl);
    setCopiedSingle(true);
    setTimeout(() => setCopiedSingle(false), 1800);
  }

  const singleWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(
    accessMode === "private"
      ? `You're invited to ${event.title}! Open your private invitation by entering your mobile number here:\n${singleEventUrl}`
      : `You're invited to ${event.title}! Open this link and enter your name & mobile number to get your personal animated invitation:\n${singleEventUrl}`
  )}`;

  const acceptedCount = eventGuests.filter((g) => g.rsvp.status === "accepted").length;
  const arrivedCount = eventGuests.filter((g) => g.checkedIn).length;
  const viewedPendingCount = eventGuests.filter(
    (g) => (g.viewCount || 0) > 0 && g.rsvp.status === "pending"
  ).length;
  const unsharedCount = eventGuests.filter((g) => !g.shared).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/editor/${event.id}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6DFD3] bg-white text-[#1E1B2E] hover:bg-[#F3EFE8]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A6823F]">
              Live Personalized Sharing & Privacy Hub
            </p>
            <h1 className="font-invite-serif text-3xl font-bold text-[#1E1B2E]">
              {event.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/events/${event.id}/checkin`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C6A15B] px-4 py-2.5 text-xs font-bold text-[#1E1B2E] shadow-xs hover:bg-[#d6b26d]"
          >
            <ScanLine className="h-4 w-4" />
            Venue Gate QR Check-In
          </Link>
          <button
            type="button"
            onClick={() => syncFromServer()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#645E78] hover:text-[#1E1B2E] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowCsv((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-xs font-semibold text-[#1E1B2E] hover:border-[#C6A15B] cursor-pointer"
          >
            <Upload className="h-4 w-4 text-[#4C1D95]" />
            {showCsv ? "Close CSV" : "Bulk CSV"}
          </button>
        </div>
      </div>

      {/* Private Link vs Public Link Single-Share Control Card */}
      <div className="mt-6 rounded-3xl border border-[#C6A15B]/50 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A6823F]">
              Single Shareable Event Link (Phone Number Fetch)
            </span>
            <h2 className="mt-1 font-invite-serif text-2xl font-bold text-[#1E1B2E]">
              Choose Private Link or Public Link
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[#645E78]">
              {accessMode === "private"
                ? "Private Invite-Only: Guests enter their mobile number to fetch their personalized invitation. Uninvited numbers are blocked."
                : "Public Open Link: Anyone enters Name & Phone Number to auto-register on your guest list and unlock their animated invite."}
            </p>
          </div>

          <div className="flex rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] p-1">
            <button
              type="button"
              onClick={() => updateEventMeta(event.id, { accessMode: "private" })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                accessMode === "private"
                  ? "bg-[#4C1D95] text-white shadow-xs"
                  : "text-[#645E78] hover:text-[#1E1B2E]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Private (Invite-Only)
            </button>
            <button
              type="button"
              onClick={() => updateEventMeta(event.id, { accessMode: "public" })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                accessMode === "public"
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-[#645E78] hover:text-[#1E1B2E]"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Public (Self-Register)
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-3">
          <code className="flex-1 truncate px-2 font-mono text-xs font-semibold text-[#4C1D95]">
            {singleEventUrl}
          </code>
          <button
            type="button"
            onClick={handleCopySingleLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-xs font-bold text-[#1E1B2E] hover:bg-[#F3EFE8] cursor-pointer"
          >
            {copiedSingle ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedSingle ? "Copied" : "Copy Link"}
          </button>
          <a
            href={singleWhatsAppUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#166534]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Share Group Link
          </a>
          <Link
            to={`/e/${singleLinkSlug}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4C1D95] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3B1378]"
          >
            Test Link
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD3] pt-4 text-xs">
          <label className="flex items-center gap-2.5 font-semibold text-[#1E1B2E] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(event.privateLockEnabled)}
              onChange={(e) =>
                updateEventMeta(event.id, { privateLockEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#4C1D95]"
            />
            Lock individual <code className="font-mono text-[#4C1D95]">/i/token</code> links with Last-4 Phone Digits / Event PIN
          </label>

          {event.privateLockEnabled && (
            <div className="flex items-center gap-2">
              <span className="text-[#645E78]">Fallback Event PIN:</span>
              <input
                type="text"
                maxLength={8}
                value={event.privatePin || ""}
                onChange={(e) =>
                  updateEventMeta(event.id, { privatePin: e.target.value })
                }
                placeholder="2027"
                className="w-24 rounded-lg border border-[#E6DFD3] bg-[#FAF8F5] px-2.5 py-1 font-mono text-xs font-bold text-[#4C1D95] outline-none focus:border-[#4C1D95]"
              />
            </div>
          )}
        </div>
      </div>

      {/* Live Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Confirmed RSVPs", count: acceptedCount, cls: "text-emerald-700" },
          { label: "Arrived at Venue", count: arrivedCount, cls: "text-[#4C1D95]" },
          { label: "Viewed · No RSVP", count: viewedPendingCount, cls: "text-amber-700" },
          { label: "Not Shared Yet", count: unsharedCount, cls: "text-[#645E78]" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E6DFD3] bg-white p-4"
          >
            <p className="text-xs font-semibold text-[#645E78]">{item.label}</p>
            <p className={`mt-1 font-invite-serif text-3xl font-bold ${item.cls}`}>
              {item.count}
            </p>
          </div>
        ))}
      </div>

      {/* Add Guest Form with Tier/Group */}
      <div className="mt-6 rounded-2xl border border-[#E6DFD3] bg-white p-5">
        <form onSubmit={handleAddGuest} className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Guest full name (e.g. Vikram Deshpande)"
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#4C1D95] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-3">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile number (+91...)"
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#4C1D95] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2.5 text-xs font-semibold text-[#1E1B2E] outline-none focus:border-[#4C1D95]"
            >
              {GUEST_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4C1D95] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B1378] cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Add & Create Link
            </button>
          </div>
        </form>

        {showCsv && (
          <div className="mt-4 border-t border-[#E6DFD3] pt-4">
            <p className="text-xs font-semibold text-[#1E1B2E]">
              Paste one guest per line as <code className="font-mono">Name, Phone, Group (vip/family/friends/general)</code>:
            </p>
            <textarea
              rows={3}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={"Neha Kapoor, +91 98100 11223, vip\nArjun Mehta, +91 98200 44556, family"}
              className="mt-2 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] p-3 text-xs font-mono outline-none focus:border-[#4C1D95]"
            />
            <button
              type="button"
              onClick={handleBulkImport}
              className="mt-2 rounded-xl bg-[#C6A15B] px-4 py-2 text-xs font-bold text-[#1E1B2E] hover:bg-[#d6b26d] cursor-pointer"
            >
              Import Guests & Generate Unique Tokens
            </button>
          </div>
        )}
      </div>

      {/* Smart Follow-Up Filters + WhatsApp Broadcast Queue Trigger */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilterTab(tab.id);
                setQueueIndex(0);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                filterTab === tab.id
                  ? "bg-[#4C1D95] text-white"
                  : "border border-[#E6DFD3] bg-white text-[#645E78] hover:border-[#C6A15B]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={queueList.length === 0}
          onClick={() => {
            setQueueIndex(0);
            setQueueOpen((v) => !v);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          WhatsApp Send Queue ({queueList.length})
        </button>
      </div>

      {/* Step-by-Step WhatsApp Broadcast Queue Bar */}
      {queueOpen && currentQueueGuest && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#15803D] bg-emerald-50/80 p-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              WhatsApp Send Queue · Guest {queueIndex + 1} of {queueList.length}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#1E1B2E]">
              {currentQueueGuest.name}{" "}
              <span className="font-normal text-[#645E78]">
                ({currentQueueGuest.phone || "No phone"}) · Tier: {(currentQueueGuest.group || "general").toUpperCase()}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={buildWhatsAppShareUrl({
                guestName: currentQueueGuest.name.split(" ")[0],
                hostTitle: event.designData.fields.headline,
                inviteUrl: `${baseUrl}/i/${currentQueueGuest.token}`,
                phone: currentQueueGuest.phone,
              })}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                markGuestShared(currentQueueGuest.id);
                if (queueIndex + 1 < queueList.length) {
                  setQueueIndex((i) => i + 1);
                } else {
                  setQueueOpen(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" />
              {queueIndex + 1 < queueList.length ? "Send & Next Guest →" : "Send Final Guest ✓"}
            </a>
            <button
              type="button"
              onClick={() => setQueueOpen(false)}
              className="rounded-lg border border-emerald-300 bg-white p-2 text-emerald-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Guest List Table */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E6DFD3] bg-[#FAF8F5] text-xs font-bold uppercase tracking-wider text-[#645E78]">
              <tr>
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-5 py-3.5">Sub-Event Access Tier</th>
                <th className="px-5 py-3.5">Views & Link</th>
                <th className="px-5 py-3.5">Live RSVP & Gate</th>
                <th className="px-5 py-3.5 text-right">Share & Security</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {filteredGuests.map((guest) => {
                const inviteUrl = `${baseUrl}/i/${guest.token}`;
                const waUrl = buildWhatsAppShareUrl({
                  guestName: guest.name.split(" ")[0],
                  hostTitle: event.designData.fields.headline,
                  inviteUrl,
                  phone: guest.phone,
                });

                return (
                  <tr key={guest.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#1E1B2E]">{guest.name}</p>
                      <p className="text-xs text-[#645E78]">
                        {guest.phone || "No phone added"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={guest.group || "general"}
                        onChange={(e) => updateGuestGroup(guest.id, e.target.value)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold outline-none cursor-pointer ${
                          guest.group === "vip"
                            ? "border-[#C6A15B] bg-[#F7EFE0] text-[#A6823F]"
                            : guest.group === "family"
                            ? "border-[#4C1D95]/30 bg-[#4C1D95]/10 text-[#4C1D95]"
                            : "border-[#E6DFD3] bg-[#FAF8F5] text-[#645E78]"
                        }`}
                      >
                        {GUEST_GROUPS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <code className="rounded-lg bg-[#F3EFE8] px-2 py-0.5 text-[11px] text-[#4C1D95]">
                          /i/{guest.token.slice(0, 10)}…
                        </code>
                        {guest.status === "revoked" && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Revoked
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#645E78]">
                        {guest.shared ? "Shared" : "Not shared"} · {guest.viewCount || 0} views
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            RSVP_BADGES[guest.rsvp.status]
                          }`}
                        >
                          {guest.rsvp.status}
                          {guest.rsvp.status === "accepted" &&
                            ` · ${guest.rsvp.guestCount}`}
                        </span>
                        {guest.checkedIn && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#4C1D95] px-2 py-0.5 text-[10px] font-bold text-white">
                            <CheckCircle2 className="h-3 w-3" />
                            Arrived
                          </span>
                        )}
                      </div>
                      {guest.rsvp.passCode && (
                        <p className="mt-1 font-mono text-[10px] text-[#A6823F]">
                          Pass: {guest.rsvp.passCode}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => markGuestShared(guest.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>

                        <button
                          type="button"
                          onClick={() => handleCopyLink(guest)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E1B2E] hover:bg-[#F3EFE8] cursor-pointer"
                        >
                          {copiedId === guest.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedId === guest.id ? "Copied" : "Copy"}
                        </button>

                        <Link
                          to={`/i/${guest.token}`}
                          title="Open animated personalized invite"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD3] bg-white text-[#4C1D95] hover:bg-[#4C1D95]/10"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => regenerateGuestLink(guest.id)}
                          title="Regenerate new link"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD3] bg-white text-[#645E78] hover:text-[#4C1D95] cursor-pointer"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleGuestLinkStatus(guest.id)}
                          title={guest.status === "active" ? "Revoke link" : "Reactivate link"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD3] bg-white text-[#645E78] hover:text-rose-700 cursor-pointer"
                        >
                          {guest.status === "active" ? (
                            <ShieldOff className="h-3.5 w-3.5" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredGuests.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-[#645E78]">
                    No guests match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
