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
} from "lucide-react";
import { inviteApi } from "../services/api";
import { useInviteStore } from "../store/useInviteStore";
import EventUnavailable from "../components/PageState";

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

  const event = events.find((e) => e.id === id);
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
      setCameraNote("The camera isn't available in this browser. Type the pass code instead.");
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
        setCameraNote("This browser can't read QR codes automatically. Type the pass code shown on the guest's phone.");
      }
    } catch {
      setCameraNote("Camera access was blocked. Allow it in your browser settings, or type the pass code.");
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
    } catch {
      setResult({ status: "OFFLINE", message: "Couldn't reach the server. Check the connection and scan again." });
    } finally {
      setChecking(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runCheckIn(codeInput);
  }

  if (!event) {
    return <EventUnavailable />;
  }

  const expectedSeats = confirmedGuests.reduce((sum, g) => sum + (g.rsvp?.guestCount || 1), 0);
  const arrivedSeats = confirmedGuests
    .filter((g) => g.checkedIn)
    .reduce((sum, g) => sum + (g.rsvp?.guestCount || 1), 0);
  const arrivedPct = expectedSeats > 0 ? Math.round((arrivedSeats / expectedSeats) * 100) : 0;

  const tone =
    result?.status === "CHECKED_IN"
      ? { box: "bg-emerald-700 text-white", icon: CheckCircle2, title: "Let them in" }
      : result?.status === "ALREADY_USED"
      ? { box: "bg-rose-700 text-white", icon: XCircle, title: "Pass already used" }
      : {
          box: "bg-amber-100 text-amber-950",
          icon: AlertTriangle,
          title: result?.status === "OFFLINE" ? "Not checked" : "Not admitted",
        };
  const ToneIcon = tone.icon;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <Link to={`/events/${event.id}/share`} aria-label="Back to guests" className="btn-icon">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Check-in</h1>
          <p className="truncate text-sm text-muted">{event.title}</p>
        </div>
      </div>

      <div className="mt-6">
        <p className="flex items-baseline justify-between gap-3">
          <span>
            <strong className="font-display text-3xl font-bold tabular-nums">{arrivedSeats}</strong>{" "}
            <span className="text-muted">of {expectedSeats} seats arrived</span>
          </span>
          <span className="text-sm font-semibold tabular-nums">{arrivedPct}%</span>
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${arrivedPct}%` }} />
        </div>
      </div>

      {result && (
        <div role="alert" className={`mt-6 flex items-start gap-4 rounded-xl p-5 ${tone.box}`}>
          <ToneIcon className="mt-0.5 h-8 w-8 shrink-0" />
          <div>
            <p className="font-display text-2xl font-bold">{tone.title}</p>
            <p className="mt-1">{result.message}</p>
          </div>
        </div>
      )}

      <div className="panel mt-6 p-5">
        {cameraActive && (
          <video ref={videoRef} playsInline muted className="mb-4 h-72 w-full rounded-lg bg-black object-cover" />
        )}
        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`btn min-h-12 w-full ${cameraActive ? "btn-secondary" : "btn-primary"}`}
        >
          {cameraActive ? <CameraOff className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
          {cameraActive ? "Stop camera" : "Scan a QR pass"}
        </button>
        {cameraNote && <p className="mt-3 text-sm text-accent-ink">{cameraNote}</p>}

        <form onSubmit={handleSubmit} className="mt-5 border-t border-line pt-5">
          <label htmlFor="pass-code" className="field-label">
            Or type the pass code
          </label>
          <div className="flex gap-2">
            <input
              id="pass-code"
              type="text"
              autoComplete="off"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="IC-AMIT-01"
              className="field min-w-0 flex-1 font-mono uppercase"
            />
            <button type="submit" disabled={checking || !codeInput.trim()} className="btn btn-secondary">
              <ScanLine className="h-4 w-4" />
              {checking ? "Checking…" : "Check in"}
            </button>
          </div>
        </form>
      </div>

      <h2 className="mt-8 font-display text-lg font-bold">Expected guests ({confirmedGuests.length})</h2>
      {confirmedGuests.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Guests appear here once they accept the invitation.</p>
      ) : (
        <ul className="panel mt-3 divide-y divide-line">
          {confirmedGuests.map((guest) => (
            <li key={guest.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-semibold">{guest.name}</p>
                <p className="text-sm text-muted">
                  Admits {guest.rsvp?.guestCount || 1}, <span className="font-mono">{guest.rsvp?.passCode || "no pass"}</span>
                </p>
              </div>
              {guest.checkedIn ? (
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    Arrived
                  </span>
                  <button type="button" onClick={() => {
                      setResult(null);
                      resetGuestCheckIn(guest.id);
                    }} className="btn btn-secondary">
                    <RotateCcw className="h-4 w-4" />
                    Undo
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => runCheckIn(guest.rsvp?.passCode || guest.token)}
                  className="btn btn-secondary"
                >
                  Check in
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
