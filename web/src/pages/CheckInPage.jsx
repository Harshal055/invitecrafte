import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ScanLine,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  RotateCcw,
  Users,
} from "lucide-react";
import { inviteApi } from "../services/api";
import { useInviteStore } from "../store/useInviteStore";

/**
 * Live Venue Gate QR Check-In Scanner (/events/:id/checkin)
 * - Scans VIP Guest Entry QR passes via camera (BarcodeDetector) or manual pass code entry.
 * - Flags forwarded/duplicate QR screenshots immediately in red (ALREADY_USED).
 */
export default function CheckInPage() {
  const { id } = useParams();
  const { events, guests, syncFromServer, resetGuestCheckIn } = useInviteStore();

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const event = events.find((e) => e.id === id) || events[0];
  const eventGuests = guests.filter((g) => g.eventId === event?.id);
  const confirmedGuests = eventGuests.filter((g) => g.rsvp?.status === "accepted");

  const [codeInput, setCodeInput] = useState("");
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  function stopCamera() {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCamera() {
    setCameraNote("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNote("Camera not available in this browser — enter pass code manually below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      if ("BarcodeDetector" in window) {
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        scanTimerRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              stopCamera();
              await runCheckIn(codes[0].rawValue);
            }
          } catch {}
        }, 500);
      } else {
        setCameraNote("Live camera active. If auto-QR detection isn't supported in this browser, type the pass code below.");
      }
    } catch {
      setCameraNote("Camera permission denied or unavailable — use manual pass code entry below.");
    }
  }

  async function runCheckIn(rawValue) {
    if (!event || !String(rawValue || "").trim()) return;
    setChecking(true);
    try {
      const res = await inviteApi.checkInGuest(event.id, rawValue);
      setResult(res);
      setCodeInput("");
      await syncFromServer();
    } finally {
      setChecking(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runCheckIn(codeInput);
  }

  if (!event) {
    return <div className="p-16 text-center text-sm text-[#645E78]">Loading gate scanner…</div>;
  }

  const expectedSeats = confirmedGuests.reduce((sum, g) => sum + (g.rsvp?.guestCount || 1), 0);
  const arrivedSeats = confirmedGuests
    .filter((g) => g.checkedIn)
    .reduce((sum, g) => sum + (g.rsvp?.guestCount || 1), 0);
  const arrivedPct = expectedSeats > 0 ? Math.round((arrivedSeats / expectedSeats) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/events/${event.id}/share`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6DFD3] bg-white text-[#1E1B2E] hover:bg-[#F3EFE8]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A6823F]">
              Venue Gate QR Check-In
            </p>
            <h1 className="font-invite-serif text-3xl font-bold text-[#1E1B2E]">
              {event.title}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            cameraActive
              ? "bg-rose-600 text-white"
              : "bg-[#4C1D95] text-white hover:bg-[#3B1378]"
          }`}
        >
          {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
          {cameraActive ? "Stop Camera" : "Open Camera Scanner"}
        </button>
      </div>

      {/* Live Arrival Progress */}
      <div className="mt-6 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#645E78]">
            <Users className="h-4 w-4 text-[#4C1D95]" />
            Live Venue Arrivals
          </span>
          <span className="text-[#4C1D95]">
            {arrivedSeats} / {expectedSeats} confirmed seats arrived ({arrivedPct}%)
          </span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#F3EFE8]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#4C1D95] to-[#C6A15B] transition-all duration-500"
            style={{ width: `${arrivedPct}%` }}
          />
        </div>
      </div>

      {/* Camera Feed (when active) */}
      {cameraActive && (
        <div className="mt-6 overflow-hidden rounded-3xl border-2 border-[#4C1D95] bg-black">
          <video ref={videoRef} playsInline muted className="h-72 w-full object-cover" />
        </div>
      )}
      {cameraNote && (
        <p className="mt-3 text-center text-xs text-amber-800">{cameraNote}</p>
      )}

      {/* Manual / Scanner Input Box */}
      <div className="mt-6 rounded-3xl border border-[#C6A15B]/50 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Scan QR or enter VIP Pass Code (e.g. IC-AMIT-01)"
            className="flex-1 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-4 py-3 font-mono text-sm font-semibold uppercase outline-none focus:border-[#4C1D95] focus:bg-white"
          />
          <button
            type="submit"
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4C1D95] px-6 py-3 text-sm font-bold text-white hover:bg-[#3B1378] disabled:opacity-60 cursor-pointer"
          >
            <ScanLine className="h-4 w-4" />
            {checking ? "Verifying…" : "Verify & Check In"}
          </button>
        </form>

        {/* Gate Verification Result Banner */}
        {result && (
          <div
            className={`mt-5 flex items-start gap-3.5 rounded-2xl border-2 p-5 ${
              result.status === "CHECKED_IN"
                ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                : result.status === "ALREADY_USED"
                ? "border-rose-500 bg-rose-50 text-rose-900"
                : "border-amber-500 bg-amber-50 text-amber-900"
            }`}
          >
            {result.status === "CHECKED_IN" ? (
              <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
            ) : result.status === "ALREADY_USED" ? (
              <XCircle className="h-7 w-7 shrink-0 text-rose-600" />
            ) : (
              <AlertTriangle className="h-7 w-7 shrink-0 text-amber-600" />
            )}
            <div className="flex-1">
              <p className="text-sm font-extrabold uppercase tracking-wider">
                {result.status === "CHECKED_IN"
                  ? "ENTRY APPROVED"
                  : result.status === "ALREADY_USED"
                  ? "DUPLICATE PASS BLOCKED"
                  : "ACCESS DENIED"}
              </p>
              <p className="mt-1 text-sm font-medium">{result.message}</p>
              {result.guest && (
                <p className="mt-1 text-xs opacity-80">
                  Tier: {(result.guest.group || "general").toUpperCase()} · Admits{" "}
                  {result.guest.rsvp?.guestCount || 1} guest(s)
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmed Guest Pass List */}
      <div className="mt-6 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#645E78]">
          Confirmed VIP Passes ({confirmedGuests.length})
        </h2>
        <div className="mt-4 space-y-2.5">
          {confirmedGuests.map((guest) => (
            <div
              key={guest.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] px-4 py-3"
            >
              <div>
                <p className="font-semibold text-[#1E1B2E] text-sm">
                  {guest.name}{" "}
                  <span className="ml-1.5 rounded-full bg-[#F7EFE0] px-2 py-0.5 text-[10px] font-bold uppercase text-[#A6823F]">
                    {guest.group || "general"}
                  </span>
                </p>
                <p className="text-xs text-[#645E78]">
                  Pass:{" "}
                  <code className="font-mono font-bold text-[#4C1D95]">
                    {guest.rsvp?.passCode || "—"}
                  </code>{" "}
                  · Admits {guest.rsvp?.guestCount || 1}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {guest.checkedIn ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Checked In
                    </span>
                    <button
                      type="button"
                      onClick={() => resetGuestCheckIn(guest.id)}
                      title="Undo check-in"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-xs font-semibold text-[#645E78] hover:text-rose-700 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => runCheckIn(guest.rsvp?.passCode || guest.token)}
                    className="rounded-xl bg-[#4C1D95] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3B1378] cursor-pointer"
                  >
                    Check In Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
