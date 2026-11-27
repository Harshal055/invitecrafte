import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Lock,
  Globe,
  Phone,
  User,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { DESIGN_THEMES, extractMonogram } from "@design-engine/index.js";
import { inviteApi } from "../services/api";

/**
 * Single Shareable Event Link (/e/:slug)
 * - Private Mode: Guest enters phone number -> backend matches against host's invited guest list; uninvited numbers are blocked.
 * - Public Mode: Guest enters phone number (+ full name if new) -> auto-adds to guest list and unlocks their personalized animated invite.
 */
export default function PublicEventAccessPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [eventInfo, setEventInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const data = await inviteApi.getPublicEvent(slug);
        if (active) setEventInfo(data.event);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await inviteApi.accessPublicEvent(slug, { phone, name });
      if (data.token) {
        if (data.verifyCode) {
          sessionStorage.setItem(`invitecraft_verify_${data.token}`, data.verifyCode);
        }
        navigate(`/i/${data.token}`);
      }
    } catch (err) {
      setError(err.message || "Could not verify access.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] p-6">
        <Sparkles className="h-8 w-8 animate-pulse text-[#C6A15B]" />
        <p className="mt-3 font-invite-serif text-2xl font-bold text-[#1E1B2E]">
          Loading event access…
        </p>
      </div>
    );
  }

  if (notFound || !eventInfo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] p-6 text-center">
        <Sparkles className="h-8 w-8 text-[#C6A15B]" />
        <h1 className="mt-3 font-invite-serif text-3xl font-bold text-[#1E1B2E]">
          Event Link Not Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#645E78]">
          Please double-check the invitation link shared by your host.
        </p>
        <Link
          to="/"
          className="mt-6 rounded-xl bg-[#4C1D95] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to InviteCraft
        </Link>
      </div>
    );
  }

  const theme = DESIGN_THEMES[eventInfo.themeId] || DESIGN_THEMES["royal-gold"];
  const isPrivate = eventInfo.accessMode === "private";
  const monogram = extractMonogram(eventInfo.headline);

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-12"
      style={{
        background: `radial-gradient(circle at 50% 25%, ${theme.surfaceAccent} 0%, ${theme.background} 70%)`,
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="w-full max-w-md rounded-3xl border bg-white/95 p-8 shadow-2xl backdrop-blur-sm"
        style={{ borderColor: `${theme.accentColor}66` }}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full shadow-md"
            style={{
              background: "radial-gradient(circle at 30% 30%, #F5D08A 0%, #B58B45 80%)",
              border: "2px solid #FAF8F5",
            }}
          >
            <span className="font-invite-serif text-lg font-bold text-[#1E1B2E]">
              {monogram}
            </span>
          </div>

          <span
            className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
              isPrivate
                ? "bg-[#4C1D95]/10 text-[#4C1D95]"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {isPrivate ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
            {isPrivate ? "Private Invite-Only Event" : "Public Event Invitation"}
          </span>

          <h1 className="mt-3 font-invite-serif text-4xl font-bold text-[#1E1B2E]">
            {eventInfo.headline}
          </h1>
          {eventInfo.dateLabel && (
            <p className="mt-1 text-xs font-semibold text-[#A6823F]">
              {eventInfo.dateLabel}
            </p>
          )}

          <p className="mt-3 text-xs leading-relaxed text-[#645E78]">
            {isPrivate
              ? "Enter your invited mobile number below to fetch and unlock your personal invitation. Venue & schedule remain hidden for uninvited guests."
              : "Enter your name and mobile number to receive your personalized animated invitation and RSVP."}
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!isPrivate && (
            <div>
              <label className="block text-xs font-semibold text-[#1E1B2E]">
                Your Full Name
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3.5 py-3 focus-within:border-[#4C1D95] focus-within:bg-white">
                <User className="h-4 w-4 text-[#645E78]" />
                <input
                  type="text"
                  required={!isPrivate}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Deshpande"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#1E1B2E]">
              {isPrivate ? "Invited Mobile Number" : "Mobile Number"}
            </label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3.5 py-3 focus-within:border-[#4C1D95] focus-within:bg-white">
              <Phone className="h-4 w-4 text-[#645E78]" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98220 11223"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4C1D95] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#3B1378] disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? "Verifying…"
              : isPrivate
              ? "Fetch My Private Invitation"
              : "Get My Personal Invitation"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-[#645E78]">
          Protected by <span className="font-semibold text-[#4C1D95]">InviteCraft</span> · Venue details stay private until verified
        </p>
      </motion.div>
    </div>
  );
}
