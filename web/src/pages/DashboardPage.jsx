import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Edit3,
  Users,
  ExternalLink,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  RefreshCw,
  Wand2,
  ScanLine,
} from "lucide-react";
import { useInviteStore } from "../store/useInviteStore";
import InvitationCard from "../components/InvitationCard";

const DASHBOARD_AI_CHIPS = [
  "Royal Marathi Wedding",
  "Midnight Violet Sangeet",
  "Blush Rose Ring Ceremony",
  "Emerald Heritage Wedding",
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    events,
    guests,
    loading,
    syncStatus,
    syncFromServer,
    createEventFromTemplate,
  } = useInviteStore();

  const [aiPrompt, setAiPrompt] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  async function handleQuickAi(customPrompt) {
    const query = (customPrompt ?? aiPrompt).trim();
    if (!query || creating) return;
    setCreating(true);
    try {
      const base = query.toLowerCase().includes("ring") || query.toLowerCase().includes("engagement")
        ? "tpl-blush-engagement"
        : query.toLowerCase().includes("birthday")
        ? "tpl-golden-birthday"
        : "tpl-royal-wedding";
      const evt = await createEventFromTemplate(base, query);
      setAiPrompt("");
      navigate(`/editor/${evt.id}`);
    } finally {
      setCreating(false);
    }
  }

  const accepted = guests.filter((g) => g.rsvp.status === "accepted").length;
  const arrived = guests.filter((g) => g.checkedIn).length;
  const totalHeadcount = guests
    .filter((g) => g.rsvp.status === "accepted")
    .reduce((sum, g) => sum + (g.rsvp.guestCount || 1), 0);

  const stats = [
    { label: "Active Invitations", value: events.length, sub: syncStatus === "synced" ? "Live synced with Mobile" : "Local cache" },
    { label: "Personalized Links", value: guests.length, sub: "Unique SHA-256 guest tokens" },
    { label: "Confirmed Guests", value: `${accepted} (${totalHeadcount} seats)`, sub: "Live RSVP headcount" },
    { label: "Arrived at Venue", value: arrived, sub: "Verified via Gate QR Pass" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A6823F]">
            InviteCraft AI Studio
          </p>
          <h1 className="mt-1 font-invite-serif text-4xl font-bold text-[#1E1B2E]">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncFromServer()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-xs font-semibold text-[#645E78] hover:text-[#1E1B2E] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Sync
          </button>
          <Link
            to="/templates"
            className="inline-flex items-center gap-2 rounded-xl bg-[#4C1D95] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#3B1378]"
          >
            <Plus className="h-4 w-4" />
            Browse Templates
          </Link>
        </div>
      </div>

      {/* Flagship AI Quick-Create Bar */}
      <div className="relative mt-6 overflow-hidden rounded-3xl border border-[#C6A15B]/45 bg-[#1B1035] p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -top-16 right-8 h-48 w-48 rounded-full bg-[#7C3AED]/30 blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-[#F5D08A]">
            <Sparkles className="h-4 w-4" />
            <span className="text-[11px] font-extrabold uppercase tracking-[0.2em]">
              Instant AI Invitation Generator
            </span>
          </div>
          <h2 className="mt-1.5 font-invite-serif text-3xl font-bold">
            What celebration are you creating today?
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleQuickAi();
            }}
            className="mt-4 flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='e.g. "Royal Marathi wedding invitation with cream gold theme and curtain reveal"'
              className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/55 outline-none focus:border-[#F5D08A]"
            />
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A15B] px-6 py-3 text-xs font-extrabold text-[#1E1B2E] hover:bg-[#d8b46e] disabled:opacity-60 cursor-pointer"
            >
              <Wand2 className="h-4 w-4" />
              {creating ? "Crafting with AI…" : "Generate & Open Editor"}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2">
            {DASHBOARD_AI_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleQuickAi(chip)}
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90 hover:border-[#F5D08A]/60 cursor-pointer"
              >
                ✨ {chip}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs"
          >
            <p className="text-xs font-semibold text-[#645E78]">{s.label}</p>
            <p className="mt-2 font-invite-serif text-3xl font-bold text-[#1E1B2E]">
              {s.value}
            </p>
            <p className="mt-1 text-xs text-[#645E78]">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Invitations Grid */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1E1B2E]">My Invitations</h2>
          <Link to="/templates" className="text-xs font-semibold text-[#4C1D95] hover:underline">
            Explore all templates →
          </Link>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {events.map((evt) => {
            const evtGuests = guests.filter((g) => g.eventId === evt.id);
            const evtAccepted = evtGuests.filter((g) => g.rsvp.status === "accepted").length;
            const firstGuest = evtGuests[0];

            return (
              <div
                key={evt.id}
                className="grid gap-5 rounded-3xl border border-[#E6DFD3] bg-white p-5 shadow-sm sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <InvitationCard
                    designData={evt.designData}
                    guestName={firstGuest ? firstGuest.name.split(" ")[0] : "Amit"}
                    compact
                  />
                </div>

                <div className="flex flex-col justify-between sm:col-span-7">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#F7EFE0] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#A6823F]">
                        {evt.eventType} · {evt.accessMode || "private"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          evt.status === "published"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {evt.status === "published" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {evt.status === "published" ? "Published" : "Draft"}
                      </span>
                    </div>

                    <h3 className="mt-3 font-invite-serif text-2xl font-bold text-[#1E1B2E]">
                      {evt.title}
                    </h3>

                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#645E78]">
                      <Calendar className="h-3.5 w-3.5 text-[#A6823F]" />
                      {evt.designData.fields.dateLabel} · {evt.designData.fields.venueName}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#FAF8F5] p-3 text-xs">
                      <div>
                        <p className="text-[#645E78]">Guests Invited</p>
                        <p className="mt-0.5 text-base font-bold text-[#1E1B2E]">
                          {evtGuests.length}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#645E78]">Confirmed RSVP</p>
                        <p className="mt-0.5 text-base font-bold text-emerald-700">
                          {evtAccepted}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                      to={`/editor/${evt.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4C1D95] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3B1378]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit with AI
                    </Link>
                    <Link
                      to={`/events/${evt.id}/share`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2.5 text-xs font-semibold text-[#1E1B2E] transition hover:border-[#C6A15B]"
                    >
                      <Users className="h-3.5 w-3.5 text-[#4C1D95]" />
                      Guests
                    </Link>
                    <Link
                      to={`/events/${evt.id}/checkin`}
                      title="Venue Gate QR Check-In"
                      className="inline-flex items-center justify-center rounded-xl border border-[#E6DFD3] bg-[#F7EFE0] px-3 py-2.5 text-xs font-bold text-[#A6823F]"
                    >
                      <ScanLine className="h-3.5 w-3.5" />
                    </Link>
                    {firstGuest && (
                      <Link
                        to={`/i/${firstGuest.token}`}
                        title="Open animated guest invite"
                        className="inline-flex items-center justify-center rounded-xl border border-[#E6DFD3] bg-white px-3 py-2.5 text-xs font-semibold text-[#4C1D95]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
