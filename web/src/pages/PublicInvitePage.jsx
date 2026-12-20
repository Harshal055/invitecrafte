import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Navigation,
  CalendarPlus,
  Phone,
  CheckCircle2,
  HelpCircle,
  XCircle,
  Sparkles,
  RotateCcw,
  Ticket,
  MailOpen,
  Volume2,
  VolumeX,
  Lock,
  ShieldAlert,
  ImagePlus,
  X,
} from "lucide-react";
import {
  DESIGN_THEMES,
  extractMonogram,
  buildGoogleCalendarUrl,
} from "@design-engine/index.js";
import { inviteApi, getQrSvgUrl, resolveAssetUrl } from "../services/api";
import { createAmbientPlayer } from "../utils/ambientMusic";
import { inviteThemeStyle } from "../utils/inviteTheme";
import InvitationCard from "../components/InvitationCard";

const SPARKLES = [
  { id: 1, left: "12%", top: "18%", delay: 0, dur: 4.5, size: 6 },
  { id: 2, left: "84%", top: "14%", delay: 0.6, dur: 5.2, size: 8 },
  { id: 3, left: "24%", top: "72%", delay: 1.1, dur: 4.8, size: 5 },
  { id: 4, left: "78%", top: "68%", delay: 0.3, dur: 5.6, size: 7 },
  { id: 5, left: "50%", top: "10%", delay: 0.9, dur: 4.2, size: 6 },
  { id: 6, left: "8%", top: "48%", delay: 1.4, dur: 5.0, size: 5 },
  { id: 7, left: "92%", top: "42%", delay: 0.2, dur: 4.9, size: 6 },
  { id: 8, left: "38%", top: "86%", delay: 0.7, dur: 5.4, size: 7 },
];

function getCountdown(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

async function compressImageToDataUrl(file, maxDim = 1280) {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function AnimatedEntrance({ invitation, onOpened, onStartAudio }) {
  const [opening, setOpening] = useState(false);
  const { designData, guest } = invitation;
  const theme = DESIGN_THEMES[designData.themeId] || DESIGN_THEMES["royal-gold"];
  const revealStyle = designData.revealStyle || "envelope";
  const monogram = extractMonogram(designData.fields.headline);

  function triggerOpen() {
    if (opening) return;
    setOpening(true);
    onStartAudio?.();
    setTimeout(() => onOpened(), 1050);
  }

  // Dark themes have a pale primary colour, so their curtains use the card colour instead
  const isDarkTheme = parseInt(theme.background.slice(1, 3), 16) < 128;
  const curtainColor = isDarkTheme ? theme.surfaceAccent : theme.primaryColor;
  const curtainShade = `color-mix(in srgb, ${curtainColor} 50%, #000000)`;

  return (
    <motion.div
      key="entrance-stage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.55 }}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-10"
      style={{
        background: `radial-gradient(circle at 50% 30%, ${theme.surfaceAccent} 0%, ${theme.background} 70%)`,
        color: theme.textColor,
      }}
    >
      {SPARKLES.map((s) => (
        <motion.span
          key={s.id}
          className="pointer-events-none absolute rounded-full"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            backgroundColor: theme.accentColor,
          }}
          animate={{
            y: [-10, 14, -10],
            opacity: [0.2, 0.85, 0.2],
            scale: [0.8, 1.3, 0.8],
          }}
          transition={{
            duration: s.dur,
            repeat: Infinity,
            delay: s.delay,
            ease: "easeInOut",
          }}
        />
      ))}

      {revealStyle === "curtain" && (
        <>
          <motion.div
            initial={{ x: 0 }}
            animate={opening ? { x: "-105%" } : { x: 0 }}
            transition={{ duration: 0.95, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none fixed inset-y-0 left-0 z-20 w-1/2 border-r-2"
            style={{
              background: `linear-gradient(135deg, ${curtainColor} 0%, ${curtainShade} 100%)`,
              borderColor: theme.accentColor,
            }}
          />
          <motion.div
            initial={{ x: 0 }}
            animate={opening ? { x: "105%" } : { x: 0 }}
            transition={{ duration: 0.95, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none fixed inset-y-0 right-0 z-20 w-1/2 border-l-2"
            style={{
              background: `linear-gradient(225deg, ${curtainColor} 0%, ${curtainShade} 100%)`,
              borderColor: theme.accentColor,
            }}
          />
        </>
      )}

      <div className="relative z-30 flex w-full max-w-md flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
          className="text-base font-medium"
          style={{ color: revealStyle === "curtain" ? "#F5D08A" : theme.accentColor }}
        >
          A personal invitation for
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.35, duration: 0.75, ease: "easeOut" }}
          className="mt-3 font-invite-serif text-5xl font-bold tracking-tight sm:text-6xl"
          style={{ color: revealStyle === "curtain" ? "#FAF8F5" : theme.primaryColor }}
        >
          {guest.name}
        </motion.h1>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="my-4 h-px w-24"
          style={{ backgroundColor: theme.accentColor }}
        />

        {revealStyle === "envelope" && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.65 }}
            onClick={triggerOpen}
            className="group relative mt-4 w-full max-w-[330px] cursor-pointer"
          >
            <motion.div
              animate={opening ? { y: -72, opacity: 1 } : { y: 0, opacity: 0.8 }}
              transition={{ duration: 0.75, ease: "easeOut" }}
              className="mx-auto w-[88%] rounded-t-2xl border px-4 py-5 text-center "
              style={{
                backgroundColor: theme.background,
                borderColor: `${theme.accentColor}66`,
              }}
            >
              <p className="text-xs font-semibold" style={{ color: theme.mutedColor }}>
                {designData.fields.eyebrow}
              </p>
              <p className="mt-1 font-invite-serif text-2xl font-bold" style={{ color: theme.primaryColor }}>
                {designData.fields.headline}
              </p>
            </motion.div>

            <div
              className="relative -mt-12 overflow-hidden rounded-2xl border-2 px-6 pb-8 pt-16 shadow-2xl transition-transform duration-300 group-hover:scale-[1.02]"
              style={{
                backgroundColor: theme.surfaceAccent,
                borderColor: theme.accentColor,
              }}
            >
              <motion.div
                animate={opening ? { rotateX: 175, opacity: 0.25 } : { rotateX: 0, opacity: 1 }}
                transition={{ duration: 0.65, ease: "easeInOut" }}
                style={{
                  transformOrigin: "top center",
                  background: `linear-gradient(180deg, ${theme.background} 0%, ${theme.surfaceAccent} 100%)`,
                  clipPath: "polygon(0 0, 100% 0, 50% 62%)",
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-36 border-b"
              />

              <motion.div
                animate={
                  opening
                    ? { scale: 1.5, opacity: 0, rotate: 24 }
                    : { scale: [1, 1.07, 1] }
                }
                transition={
                  opening
                    ? { duration: 0.45 }
                    : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                }
                className="relative z-10 mx-auto flex h-20 w-20 items-center justify-center rounded-full shadow-lg"
                style={{
                  background: "radial-gradient(circle at 30% 30%, #F5D08A 0%, #B58B45 70%, #8A6528 100%)",
                  border: "3px solid #FAF8F5",
                }}
              >
                <span className="font-invite-serif text-lg font-bold text-ink">
                  {monogram}
                </span>
              </motion.div>

              <p
                className="mt-5 text-sm font-semibold"
                style={{ color: theme.primaryColor }}
              >
                {opening ? "Opening…" : "Tap the seal to open"}
              </p>
            </div>
          </motion.div>
        )}

        {revealStyle !== "envelope" && (
          <motion.button
            type="button"
            onClick={triggerOpen}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={
              opening
                ? { scale: 1.4, opacity: 0 }
                : { opacity: 1, scale: [1, 1.04, 1] }
            }
            transition={
              opening
                ? { duration: 0.6 }
                : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
            }
            className="mt-6 flex flex-col items-center gap-4 cursor-pointer"
          >
            <div
              className="flex h-28 w-28 items-center justify-center rounded-full shadow-2xl"
              style={{
                background: "radial-gradient(circle at 30% 30%, #F5D08A 0%, #B58B45 75%)",
                border: "3px solid rgba(255,255,255,0.85)",
              }}
            >
              <span className="font-invite-serif text-2xl font-bold text-ink">
                {monogram}
              </span>
            </div>
            <span
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold "
              style={{
                backgroundColor: "#C6A15B",
                color: "#1E1B2E",
              }}
            >
              <MailOpen className="h-4 w-4" />
              {opening
                ? "Unveiling…"
                : revealStyle === "curtain"
                ? "Tap to open the curtains"
                : "Tap to open your invitation"}
            </span>
          </motion.button>
        )}

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 0.9 }}
          className="mt-7 text-xs"
          style={{ color: revealStyle === "curtain" ? "#E6DFD3" : theme.mutedColor }}
        >
          {designData.fields.headline} · {designData.fields.dateLabel}
        </motion.p>
      </div>
    </motion.div>
  );
}

export default function PublicInvitePage() {
  const { token } = useParams();
  const [invitation, setInvitation] = useState(null);
  const [lockedPreview, setLockedPreview] = useState(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  const playerRef = useRef(null);

  const [rsvpStatus, setRsvpStatus] = useState("accepted");
  const [guestCount, setGuestCount] = useState(1);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRsvp, setSubmittedRsvp] = useState(null);
  const [rsvpError, setRsvpError] = useState("");
  const [countdown, setCountdown] = useState(() => getCountdown("2027-02-15T19:00:00+05:30"));

  const photoInputRef = useRef(null);
  const [photos, setPhotos] = useState([]);
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  async function loadInvite(code = "") {
    setLoading(true);
    setNotFound(false);
    try {
      const savedCode = code || sessionStorage.getItem(`invitecraft_verify_${token}`) || "";
      const data = await inviteApi.getPublicInvite(token, savedCode);
      if (data.locked) {
        setLockedPreview(data.preview);
        setInvitation(null);
      } else {
        setLockedPreview(null);
        setInvitation(data.invitation);
        setPhotos(data.invitation.photos || []);
        const existingRsvp = data.invitation.guest?.rsvp;
        if (existingRsvp) {
          setRsvpStatus(existingRsvp.status === "pending" ? "accepted" : existingRsvp.status);
          setGuestCount(existingRsvp.guestCount || 1);
          setMessage(existingRsvp.message || "");
          if (existingRsvp.status !== "pending") {
            setSubmittedRsvp(existingRsvp);
          }
        }
        setCountdown(getCountdown(data.invitation.eventDate));
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvite();
  }, [token]);

  async function handleUnlockPrivate(e) {
    e.preventDefault();
    setVerifyError("");
    setVerifying(true);
    try {
      await inviteApi.verifyPublicInvite(token, verifyCode);
      sessionStorage.setItem(`invitecraft_verify_${token}`, verifyCode);
      await loadInvite(verifyCode);
    } catch (err) {
      setVerifyError(err.message || "Incorrect code.");
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    return () => {
      playerRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (!invitation?.eventDate) return;
    const timer = setInterval(() => {
      setCountdown(getCountdown(invitation.eventDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [invitation?.eventDate]);

  function startMusic() {
    const style = invitation?.designData?.musicStyle || "royal-chimes";
    if (style === "none") return;
    if (!playerRef.current) {
      playerRef.current = createAmbientPlayer(style);
    }
    playerRef.current.start();
    setMusicOn(true);
  }

  function toggleMusic() {
    const style = invitation?.designData?.musicStyle || "royal-chimes";
    if (style === "none") return;
    if (!playerRef.current) {
      playerRef.current = createAmbientPlayer(style);
    }
    if (musicOn) {
      playerRef.current.stop();
      setMusicOn(false);
    } else {
      playerRef.current.start();
      setMusicOn(true);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
        <Sparkles className="h-8 w-8 animate-pulse text-accent" />
        <p className="mt-3 font-invite-serif text-2xl font-bold text-ink">
          Preparing your personal invitation…
        </p>
      </div>
    );
  }

  if (lockedPreview) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-4 py-12"
        style={inviteThemeStyle(lockedPreview.themeId)}
      >
        <div
          className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-2 font-invite-serif text-3xl font-bold text-ink">
            Hi {lockedPreview.guestFirstName}, is this you?
          </h1>
          <p className="mt-2 text-xs text-muted">{lockedPreview.hint}</p>

          {verifyError && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-left text-xs text-rose-700">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              {verifyError}
            </div>
          )}

          <form onSubmit={handleUnlockPrivate} className="mt-5 space-y-3">
            <input
              type="text"
              required
              maxLength={8}
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              aria-label="Last 4 digits or event PIN"
              placeholder="1223"
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-center font-mono text-lg tracking-[0.3em] outline-none focus:border-brand focus:bg-surface"
            />
            <button
              type="submit"
              disabled={verifying}
              className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60 cursor-pointer"
            >
              {verifying ? "Checking…" : "Open my invitation"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (notFound || !invitation) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
        <Sparkles className="h-8 w-8 text-accent" />
        <h1 className="mt-3 font-invite-serif text-3xl font-bold text-ink">
          Invitation Link Unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted">
          This personal invitation link may have been revoked or is invalid. Please contact your host for an updated link.
        </p>
        <Link
          to="/"
          className="mt-6 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand"
        >
          Back to InviteCraft
        </Link>
      </div>
    );
  }

  const verify = sessionStorage.getItem(`invitecraft_verify_${token}`) || "";
  const { designData, guest, venue, wishes = [] } = invitation;
  const firstName = guest.name.split(" ")[0];
  const schedule = designData.schedule || [];
  const hasMusic = (designData.musicStyle || "royal-chimes") !== "none";
  const calendarUrl = buildGoogleCalendarUrl({
    title: invitation.title,
    startIso: invitation.eventDate,
    details: designData.fields.subtitle,
    location: `${designData.fields.venueName}, ${designData.fields.venueAddress}`,
  });

  async function handleRsvpSubmit(e) {
    e.preventDefault();
    setRsvpError("");
    setSubmitting(true);
    try {
      const data = await inviteApi.submitPublicRsvp(token, {
        status: rsvpStatus,
        guestCount,
        message,
        verify,
      });
      setSubmittedRsvp(data.rsvp);
    } catch (err) {
      setRsvpError(err.message || "Your reply wasn't saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuestPhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const res = await inviteApi.uploadGuestPhoto(token, {
        dataUrl,
        caption: photoCaption.trim(),
        verify,
      });
      setPhotos(res.photos || []);
      setPhotoCaption("");
    } catch (err) {
      setPhotoError(err.message || "Could not upload photo.");
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  }

  return (
    <AnimatePresence mode="wait">
      {!revealed ? (
        <AnimatedEntrance
          key="entrance"
          invitation={invitation}
          onStartAudio={startMusic}
          onOpened={() => setRevealed(true)}
        />
      ) : (
        <motion.div
          key="revealed-invitation"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="min-h-screen px-4 py-10"
          style={inviteThemeStyle(designData.themeId)}
        >
          <div className="mx-auto max-w-xl space-y-6">
            {/* Personalized Animated Welcome Header + Music & Replay */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.55 }}
              className="text-center"
            >
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-4 py-1 text-xs font-semibold text-accent-ink">
                  <Sparkles className="h-3.5 w-3.5" />
                  For {guest.name}
                </span>
                {hasMusic && (
                  <button
                    type="button"
                    onClick={toggleMusic}
                    title={musicOn ? "Mute ambient music" : "Play ambient music"}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                      musicOn
                        ? "border-brand bg-brand text-on-brand"
                        : "border-line bg-surface text-muted"
                    }`}
                  >
                    {musicOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    {musicOn ? "Music On" : "Muted"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRevealed(false)}
                  title="Replay animated entrance"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-brand cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
              <h1 className="mt-3 font-invite-serif text-4xl font-bold text-ink">
                You&apos;re Invited, {firstName}!
              </h1>
            </motion.div>

            {/* Rising Invitation Card */}
            <motion.div
              initial={{ opacity: 0, y: 32, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.22, duration: 0.65, ease: "easeOut" }}
            >
              <InvitationCard designData={designData} guestName={firstName} />
            </motion.div>

            {/* Countdown Timer + Add to Calendar */}
            <div className="rounded-2xl border border-line bg-surface p-6 text-center ">
              <h2 className="font-invite-serif text-3xl font-bold text-brand">Counting down</h2>
              <div className="mt-4 grid grid-cols-4 gap-2.5">
                {[
                  { label: "Days", value: countdown.days },
                  { label: "Hours", value: countdown.hours },
                  { label: "Minutes", value: countdown.minutes },
                  { label: "Seconds", value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-2xl bg-canvas border border-line py-3"
                  >
                    <p className="font-invite-serif text-3xl font-bold text-brand">
                      {String(unit.value).padStart(2, "0")}
                    </p>
                    <p className="text-xs text-muted">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>

              <a
                href={calendarUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-accent/50 bg-accent-soft/70 px-4 py-2.5 text-xs font-bold text-accent-ink hover:bg-accent-soft"
              >
                <CalendarPlus className="h-4 w-4" />
                Add to Google Calendar
              </a>
            </div>

            {/* Event Schedule */}
            {schedule.length > 0 && (
              <div className="rounded-2xl border border-line bg-surface p-6 ">
                <h2 className="font-invite-serif text-3xl font-bold text-brand">Schedule</h2>
                <div className="mt-4 space-y-3">
                  {schedule.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="flex items-start justify-between gap-4 rounded-2xl bg-canvas px-4 py-3"
                    >
                      <div>
                        <p className="font-semibold text-ink text-sm">{item.name}</p>
                        <p className="text-xs text-muted">{item.location}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Venue & Google Maps Navigation */}
            <div className="rounded-2xl border border-line bg-surface p-6 ">
              <h2 className="font-invite-serif text-3xl font-bold text-brand">Venue</h2>
              <p className="mt-3 text-lg font-semibold text-ink">
                {designData.fields.venueName}
              </p>
              <p className="mt-1 text-sm text-muted">
                {designData.fields.venueAddress}
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={venue?.mapsUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-on-brand hover:bg-brand-dark"
                >
                  <Navigation className="h-4 w-4" />
                  Get directions
                </a>
                {designData.fields.hostContact && (
                  <a
                    href={`tel:${designData.fields.hostContact}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-canvas px-4 py-3 text-sm font-semibold text-ink"
                  >
                    <Phone className="h-4 w-4 text-accent-ink" />
                    Host Contact
                  </a>
                )}
              </div>
            </div>

            {/* Interactive Live RSVP + Scannable VIP QR Entry Pass */}
            <div className="rounded-2xl border border-accent/40 bg-surface p-6 ">
              <h2 className="font-invite-serif text-3xl font-bold text-ink">
                Will you attend?
              </h2>
              <p className="mt-1 text-xs text-muted">
                Your hosts will see your reply straight away.
              </p>

              {submittedRsvp ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
                    <p className="mt-2 font-semibold text-emerald-900">
                      {submittedRsvp.status === "accepted"
                        ? `See you there, ${firstName}!`
                        : submittedRsvp.status === "maybe"
                        ? `Thank you, ${firstName}. You can confirm any time.`
                        : `Thank you for letting us know, ${firstName}.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmittedRsvp(null)}
                      className="mt-2 text-xs font-semibold text-emerald-800 underline cursor-pointer"
                    >
                      Change my reply
                    </button>
                  </div>

                  {/* Scannable VIP Guest Entry QR Pass */}
                  {submittedRsvp.status === "accepted" && submittedRsvp.passCode && (
                    <div className="rounded-2xl bg-night p-5 text-white">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-light">
                          <Ticket className="h-4 w-4" />
                          Entry pass
                        </span>
                        <span className="text-sm text-white/75">Show this at the gate</span>
                      </div>

                      <div className="mt-4 flex flex-col sm:flex-row items-center gap-4">
                        <div className="shrink-0 rounded-xl bg-white p-2">
                          <img
                            src={getQrSvgUrl(
                              `INVITECRAFT|PASS:${submittedRsvp.passCode}|GUEST:${guest.name}|SEATS:${submittedRsvp.guestCount}`
                            )}
                            alt={`QR Pass ${submittedRsvp.passCode}`}
                            className="h-28 w-28"
                          />
                        </div>
                        <div className="flex-1 text-center sm:text-left">
                          <p className="font-invite-serif text-2xl font-bold">
                            {guest.name}
                          </p>
                          <p className="text-xs text-white/75 mt-0.5">
                            {invitation.title}
                          </p>
                          <div className="mt-3 flex items-center justify-center sm:justify-start gap-5 border-t border-white/15 pt-3 text-xs">
                            <div>
                              <p className="text-white/60">Admits</p>
                              <p className="font-bold">
                                {submittedRsvp.guestCount}{" "}
                                {submittedRsvp.guestCount > 1 ? "Guests" : "Guest"}
                              </p>
                            </div>
                            <div>
                              <p className="text-white/60">Pass Code</p>
                              <p className="font-mono font-bold text-accent-light">
                                {submittedRsvp.passCode}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleRsvpSubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: "accepted", label: "Yes", icon: CheckCircle2 },
                      { id: "maybe", label: "Maybe", icon: HelpCircle },
                      { id: "declined", label: "No", icon: XCircle },
                    ].map(({ id: optId, label, icon: Icon }) => (
                      <button
                        key={optId}
                        type="button"
                        onClick={() => setRsvpStatus(optId)}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-bold transition cursor-pointer ${
                          rsvpStatus === optId
                            ? "border-brand bg-brand text-on-brand shadow-sm"
                            : "border-line bg-canvas text-ink hover:border-accent"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </button>
                    ))}
                  </div>

                  {rsvpStatus !== "declined" && guest.plusOneAllowed && (
                    <div>
                      <label className="block text-xs font-semibold text-ink">
                        Number of guests attending (including yourself)
                      </label>
                      <select
                        value={guestCount}
                        onChange={(e) => setGuestCount(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-brand"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "Guest" : "Guests"}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-ink">
                      Message for the hosts (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Wishing you both a lifetime of happiness!"
                      className="mt-1.5 w-full rounded-xl border border-line bg-canvas p-3 text-sm outline-none focus:border-brand"
                    />
                  </div>

                  {rsvpError && (
                    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
                      {rsvpError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-brand py-3.5 text-sm font-bold text-on-brand shadow-sm hover:bg-brand-dark disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? "Sending…" : "Send reply"}
                  </button>
                </form>
              )}
            </div>

            {/* Live Celebration Photo Wall */}
            <div className="rounded-2xl border border-line bg-surface p-6 ">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-invite-serif text-3xl font-bold text-brand">Photos</h2>
                  <p className="mt-1 text-xs text-muted">
                    Everyone with an invitation can see these.
                  </p>
                </div>
                <span className="rounded-full bg-canvas border border-line px-3 py-1 text-xs font-semibold text-brand">
                  {photos.length} {photos.length === 1 ? "photo" : "photos"}
                </span>
              </div>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleGuestPhotoSelected}
                className="hidden"
              />

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  maxLength={140}
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  aria-label="Caption"
                  placeholder="Caption (optional)"
                  className="flex-1 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs outline-none focus:border-brand focus:bg-surface"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60 cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4" />
                  {uploadingPhoto ? "Uploading…" : "Add a photo"}
                </button>
              </div>

              {photoError && (
                <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{photoError}</p>
              )}

              {photos.length > 0 ? (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setLightboxPhoto(p)}
                      className="group relative overflow-hidden rounded-2xl border border-line bg-canvas text-left cursor-pointer"
                    >
                      <img
                        src={resolveAssetUrl(p.url)}
                        alt={p.caption || `Shared by ${p.guestName}`}
                        className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 absolute inset-x-0 bottom-0 text-white">
                        {p.caption && (
                          <p className="truncate text-xs font-medium">{p.caption}</p>
                        )}
                        <p className="text-xs text-accent-light font-semibold">
                          by {p.guestName}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-line bg-canvas py-6 text-center text-xs text-muted">
                  No photos yet. Add the first one.
                </div>
              )}
            </div>

            {lightboxPhoto && (
              <div
                onClick={() => setLightboxPhoto(null)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-w-lg w-full overflow-hidden rounded-2xl bg-surface shadow-2xl"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(null)}
                    className="absolute top-3 right-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <img
                    src={resolveAssetUrl(lightboxPhoto.url)}
                    alt={lightboxPhoto.caption || "Celebration photo"}
                    className="max-h-[70vh] w-full object-contain bg-ink"
                  />
                  <div className="p-4">
                    {lightboxPhoto.caption && (
                      <p className="text-sm font-medium text-ink">{lightboxPhoto.caption}</p>
                    )}
                    <p className="mt-1 text-xs font-semibold text-brand">
                      Shared by {lightboxPhoto.guestName}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Guest Blessing Wall */}
            {wishes.length > 0 && (
              <div className="rounded-2xl border border-line bg-surface p-6 ">
                <h2 className="font-invite-serif text-3xl font-bold text-brand">Wishes</h2>
                <div className="mt-4 space-y-2.5">
                  {wishes.map((w, idx) => (
                    <div
                      key={`${w.name}-${idx}`}
                      className="rounded-2xl bg-canvas px-4 py-3 text-xs"
                    >
                      <p className="italic text-ink">&quot;{w.message}&quot;</p>
                      <p className="mt-1 font-semibold text-brand">— {w.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-center text-xs text-muted pb-6">
              Crafted with{" "}
              <Link to="/" className="font-semibold text-brand">
                InviteCraft
              </Link>
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
