import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Smartphone,
  Monitor,
  Users,
  Wand2,
  ExternalLink,
  Cloud,
  RefreshCw,
  ImagePlus,
  Trash2,
  Download,
} from "lucide-react";
import {
  DESIGN_THEMES,
  FONT_PAIRINGS,
  REVEAL_STYLES,
  MUSIC_STYLES,
  PHOTO_SHAPES,
  SCHEDULE_AUDIENCES,
  parseEventDate,
} from "@design-engine/index.js";
import { useInviteStore, isGuestDraft } from "../store/useInviteStore";
import SignInPrompt from "../components/SignInPrompt";
import { inviteApi, resolveAssetUrl } from "../services/api";
import { exportInvitationToPng } from "../utils/exportCardPng";
import InvitationCard from "../components/InvitationCard";
import EventUnavailable from "../components/PageState";

const AI_QUICK_PROMPTS = [
  "Switch to midnight violet",
  "Make it blush floral",
  "Translate invitation to Marathi",
  "Translate invitation to Hindi",
  "Use curtain reveal",
  "Royal cream and gold",
];

export default function EditorPage() {
  const { id } = useParams();
  const {
    events,
    guests,
    syncStatus,
    syncFromServer,
    updateEventDesign,
    updateEventMeta,
    applyAiPromptToEvent,
  } = useInviteStore();

  useEffect(() => {
    if (events.length === 0) {
      syncFromServer();
    }
  }, [events.length, syncFromServer]);

  const event = events.find((e) => e.id === id);
  const eventGuests = guests.filter((g) => g.eventId === event?.id);

  const fileInputRef = useRef(null);
  const [previewMode, setPreviewMode] = useState("desktop");
  const [previewGuestName, setPreviewGuestName] = useState(
    eventGuests[0]?.name.split(" ")[0] || "Amit"
  );
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiFeedback, setAiFeedback] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [signInReason, setSignInReason] = useState(null);

  if (!event) {
    return (
      <EventUnavailable />
    );
  }

  const { designData } = event;
  // Made by a visitor who hasn't signed in: kept in this browser until they do
  const isDraftOnly = isGuestDraft(event);
  const fields = designData.fields;
  const isPublished = event.status === "published";
  const dateUnderstood = Boolean(parseEventDate(fields.dateLabel, fields.timeLabel));
  const schedule = designData.schedule || [];
  const currentReveal = designData.revealStyle || "envelope";
  const currentMusic = designData.musicStyle || "royal-chimes";
  const currentPhotoShape = designData.photoShape || "arch";

  function updateField(key, value) {
    updateEventDesign(event.id, (d) => {
      d.fields[key] = value;
      return d;
    });
  }

  function updateScheduleItem(index, key, value) {
    updateEventDesign(event.id, (d) => {
      d.schedule = Array.isArray(d.schedule) ? d.schedule : [];
      d.schedule[index] = { ...d.schedule[index], [key]: value };
      return d;
    });
  }

  function addScheduleItem() {
    updateEventDesign(event.id, (d) => {
      d.schedule = Array.isArray(d.schedule) ? d.schedule : [];
      d.schedule.push({
        name: "",
        time: "",
        location: "",
        audience: "all",
      });
      return d;
    });
  }

  function removeScheduleItem(index) {
    updateEventDesign(event.id, (d) => {
      d.schedule = (d.schedule || []).filter((_, i) => i !== index);
      return d;
    });
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    if (isDraftOnly && file.size > 1.5 * 1024 * 1024) {
      setPhotoError("Photos over 1.5 MB need a free account. Sign in, or pick a smaller photo.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setUploadingPhoto(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      // Drafts keep the photo in the browser; it's uploaded when they sign in
      const url = isDraftOnly ? dataUrl : (await inviteApi.uploadImage(dataUrl)).url;
      updateEventDesign(event.id, (d) => {
        d.photoUrl = url;
        d.photoShape = d.photoShape || "arch";
        return d;
      });
    } catch (err) {
      setPhotoError(err.message || "That photo couldn't be uploaded.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleRemovePhoto() {
    updateEventDesign(event.id, (d) => {
      d.photoUrl = "";
      return d;
    });
  }

  async function handleExportPng() {
    setExporting(true);
    try {
      await exportInvitationToPng(designData, previewGuestName, event.title);
    } finally {
      setExporting(false);
    }
  }

  async function handleAiEdit(promptText) {
    const query = (promptText ?? aiPrompt).trim();
    if (!query || aiBusy) return;
    setAiBusy(true);
    try {
      await applyAiPromptToEvent(event.id, query);
    } finally {
      setAiBusy(false);
    }
    setAiFeedback(`Done: "${query}"`);
    setAiPrompt("");
    setTimeout(() => setAiFeedback(""), 3200);
  }

  function handlePublish() {
    if (isDraftOnly) {
      setSignInReason("publish");
      return;
    }
    updateEventMeta(event.id, { status: isPublished ? "draft" : "published" });
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col bg-sunken">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link to="/dashboard" aria-label="Back to events" className="btn-icon">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <input
              type="text"
              aria-label="Event name"
              value={event.title}
              onChange={(e) => updateEventMeta(event.id, { title: e.target.value })}
              className="w-full max-w-md truncate rounded bg-transparent font-display text-lg font-bold outline-none hover:bg-sunken focus:bg-sunken"
            />
            {isDraftOnly ? (
              <p
                role="status"
                className={`text-sm ${syncStatus === "local-full" ? "font-medium text-rose-700" : "text-muted"}`}
              >
                {syncStatus === "local-full"
                  ? "This browser is out of space. Save to your account to keep your changes."
                  : "Saved in this browser only"}
              </p>
            ) : (
            <p
              role="status"
              className={`flex items-center gap-1.5 text-sm ${syncStatus === "offline" ? "font-medium text-rose-700" : "text-muted"}`}
            >
              {syncStatus === "saving" ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Cloud className="h-3.5 w-3.5" />}
              {syncStatus === "saving"
                ? "Saving…"
                : syncStatus === "offline"
                ? "Not saved, server unreachable"
                : "Saved"}
            </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportPng} disabled={exporting} className="btn btn-secondary">
            <Download className="h-4 w-4" />
            {exporting ? "Preparing…" : "Download"}
          </button>
          <button type="button" onClick={handlePublish} aria-pressed={isPublished} className="btn btn-secondary">
            {isPublished && <Check className="h-4 w-4 text-success" />}
            {isPublished ? "Published" : "Publish"}
          </button>
          {isDraftOnly ? (
            <>
              <button type="button" onClick={() => setSignInReason("share")} className="btn btn-secondary">
                <Users className="h-4 w-4" />
                Invite guests
              </button>
              <button type="button" onClick={() => setSignInReason("save")} className="btn btn-primary">
                <Cloud className="h-4 w-4" />
                Save
              </button>
            </>
          ) : (
            <Link to={`/events/${event.id}/share`} className="btn btn-primary">
              <Users className="h-4 w-4" />
              Invite guests
            </Link>
          )}
        </div>
      </div>

      <SignInPrompt
        open={Boolean(signInReason)}
        reason={signInReason || "save"}
        eventId={event.id}
        onClose={() => setSignInReason(null)}
      />

      <div className="grid flex-1 lg:grid-cols-12">
        {/* LEFT PANE: Couple Photo + AI Assistant + Invitation Text + Sub-Event Schedule */}
        <aside className="order-2 space-y-7 border-line bg-surface p-5 lg:order-1 lg:col-span-3 lg:max-h-[calc(100vh-138px)] lg:overflow-y-auto lg:border-r">
          {/* Couple Photo Uploader */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Photo</h2>
              {designData.photoUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            {photoError && <p role="alert" className="mt-2 text-sm text-rose-700">{photoError}</p>}

            {designData.photoUrl ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveAssetUrl(designData.photoUrl)}
                    alt="Uploaded couple"
                    className="h-12 w-12 rounded-xl object-cover border border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/5 cursor-pointer"
                  >
                    {uploadingPhoto ? "Uploading…" : "Change photo"}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PHOTO_SHAPES.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() =>
                        updateEventDesign(event.id, (d) => {
                          d.photoShape = shape.id;
                          return d;
                        })
                      }
                      className={`rounded-lg py-1.5 text-xs font-bold border cursor-pointer ${
                        currentPhotoShape === shape.id
                          ? "border-brand bg-brand text-on-brand"
                          : "border-line bg-surface text-muted"
                      }`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-accent bg-surface py-3 text-xs font-semibold text-brand hover:bg-accent-soft/40 cursor-pointer"
              >
                <ImagePlus className="h-4 w-4" />
                {uploadingPhoto ? "Uploading…" : "Add a photo"}
              </button>
            )}
          </div>

          {/* Describe-a-change assistant */}
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Wand2 className="h-4 w-4 text-brand" />
              Describe a change
            </h2>
            <div className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAiEdit()}
                aria-label="Describe a change"
                placeholder="Make it emerald green"
                className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-brand"
              />
              <button
                type="button"
                disabled={aiBusy || !aiPrompt.trim()}
                onClick={() => handleAiEdit()}
                className="btn btn-primary"
              >
                {aiBusy ? "Working…" : "Apply"}
              </button>
            </div>
            {aiFeedback && (
              <p className="mt-2 text-xs font-semibold text-emerald-700">{aiFeedback}</p>
            )}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {AI_QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAiEdit(chip)}
                  className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-brand hover:text-brand cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Invitation Text Fields */}
          <div className="space-y-3">
            <h2 className="font-display text-base font-bold">Wording</h2>

            {[
              { key: "eyebrow", label: "Top line" },
              { key: "greeting", label: "Greeting ({{guest_name}} becomes their name)" },
              { key: "headline", label: "Names or title" },
              { key: "subtitle", label: "Message" },
              { key: "dateLabel", label: "Date" },
              { key: "timeLabel", label: "Time" },
              { key: "venueName", label: "Venue" },
              { key: "venueAddress", label: "Address" },
              { key: "footerNote", label: "Footer note or dress code" },
              { key: "hostContact", label: "Your phone number, for guests to call" },
            ].map(({ key, label }) => (
              <div key={key}>
                <label htmlFor={`field-${key}`} className="field-label">
                  {label}
                </label>
                <input
                  id={`field-${key}`}
                  type="text"
                  value={fields[key] || ""}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="field"
                />
                {key === "dateLabel" && !dateUnderstood && (
                  <p className="mt-1.5 text-sm text-accent-ink">
                    Write it like 15 February 2027 so the countdown and calendar link stay correct.
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Editable Event Schedule */}
          <div className="space-y-3 border-t border-line pt-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Schedule ({schedule.length})</h2>
              <button
                type="button"
                onClick={addScheduleItem}
                className="rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand hover:bg-brand/20 cursor-pointer"
              >
                + Add
              </button>
            </div>

            {schedule.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-line bg-surface p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={item.name || ""}
                    onChange={(e) => updateScheduleItem(idx, "name", e.target.value)}
                    aria-label="Event name"
                    placeholder="Haldi ceremony"
                    className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={() => removeScheduleItem(idx)}
                    aria-label="Remove event"
                    title="Remove event"
                    className="text-muted hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={item.time || ""}
                    onChange={(e) => updateScheduleItem(idx, "time", e.target.value)}
                    aria-label="Time"
                    placeholder="14 Feb, 4 PM"
                    className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs outline-none focus:border-brand"
                  />
                  <input
                    type="text"
                    value={item.location || ""}
                    onChange={(e) => updateScheduleItem(idx, "location", e.target.value)}
                    aria-label="Place"
                    placeholder="Garden lawn"
                    className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs outline-none focus:border-brand"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-sm text-muted">Shown to</span>
                  <select
                    aria-label="Who sees this event"
                    value={item.audience || "all"}
                    onChange={(e) => updateScheduleItem(idx, "audience", e.target.value)}
                    className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-bold text-brand outline-none"
                  >
                    {SCHEDULE_AUDIENCES.map((aud) => (
                      <option key={aud.id} value={aud.id}>
                        {aud.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER PANE: Live Canvas Preview */}
        <main className="order-1 flex flex-col items-center p-5 sm:p-8 lg:order-2 lg:col-span-6">
          <div className="mb-6 flex w-full max-w-[440px] flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 whitespace-nowrap text-sm">
              <span className="text-muted">Preview for</span>
              <input
                type="text"
                value={previewGuestName}
                onChange={(e) => setPreviewGuestName(e.target.value)}
                className="field w-28 py-1.5"
              />
            </label>
            <div role="group" aria-label="Preview size" className="flex rounded-lg border border-line bg-surface p-1">
              {[
                { id: "desktop", label: "Card", icon: Monitor },
                { id: "mobile", label: "Phone", icon: Smartphone },
              ].map(({ id: modeId, label, icon: Icon }) => (
                <button
                  key={modeId}
                  type="button"
                  aria-pressed={previewMode === modeId}
                  onClick={() => setPreviewMode(modeId)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
                    previewMode === modeId ? "bg-brand text-on-brand" : "text-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            className={`transition-all duration-300 ${
              previewMode === "mobile"
                ? "w-[320px] rounded-[2.6rem] border-[10px] border-ink bg-surface p-3 shadow-2xl"
                : "w-full max-w-[440px]"
            }`}
          >
            {previewMode === "mobile" && (
              <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-ink/20" />
            )}
            <InvitationCard designData={designData} guestName={previewGuestName} />
          </div>

          {eventGuests[0] && (
            <Link
              to={`/i/${eventGuests[0].token}`}
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              See what {eventGuests[0].name.split(" ")[0]} will receive
              <ExternalLink className="h-4 w-4" />
            </Link>
          )}
        </main>

        {/* RIGHT PANE: Reveal Animation, Music, Theme & Typography */}
        <aside className="order-3 space-y-7 border-line bg-surface p-5 lg:col-span-3 lg:max-h-[calc(100vh-138px)] lg:overflow-y-auto lg:border-l">
          {/* Guest Reveal Animation Picker */}
          <div>
            <h2 className="font-display text-base font-bold">How it opens</h2>
            <div className="mt-2.5 space-y-2">
              {REVEAL_STYLES.map((style) => {
                const active = currentReveal === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() =>
                      updateEventDesign(event.id, (d) => {
                        d.revealStyle = style.id;
                        return d;
                      })
                    }
                    className={`w-full rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? "border-brand bg-brand/5"
                        : "border-line bg-surface hover:border-accent"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">{style.name}</span>
                      {active && <Check className="h-4 w-4 text-brand" />}
                    </div>
                    <p className="mt-0.5 text-xs leading-snug text-muted">
                      {style.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Background Music Picker */}
          <div>
            <h2 className="font-display text-base font-bold">Music</h2>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {MUSIC_STYLES.map((m) => {
                const active = currentMusic === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateEventDesign(event.id, (d) => {
                        d.musicStyle = m.id;
                        return d;
                      })
                    }
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? "border-brand bg-brand/5"
                        : "border-line bg-surface hover:border-accent"
                    }`}
                  >
                    <p className="text-xs font-bold text-ink">{m.name}</p>
                    <p className="text-xs text-muted">{m.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Theme */}
          <div>
            <h2 className="font-display text-base font-bold">Colours</h2>
            <div className="mt-2.5 space-y-2">
              {Object.values(DESIGN_THEMES).map((theme) => {
                const active = designData.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() =>
                      updateEventDesign(event.id, (d) => {
                        d.themeId = theme.id;
                        return d;
                      })
                    }
                    className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? "border-brand bg-brand/5"
                        : "border-line bg-surface hover:border-accent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/10"
                        style={{ backgroundColor: theme.background }}
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: theme.accentColor }}
                        />
                      </span>
                      <span className="text-xs font-semibold text-ink">
                        {theme.name}
                      </span>
                    </div>
                    {active && <Check className="h-4 w-4 text-brand" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Typography */}
          <div>
            <h2 className="font-display text-base font-bold">Lettering</h2>
            <div className="mt-2.5 space-y-2">
              {FONT_PAIRINGS.map((font) => {
                const active = designData.fontId === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() =>
                      updateEventDesign(event.id, (d) => {
                        d.fontId = font.id;
                        return d;
                      })
                    }
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                      active
                        ? "border-brand bg-brand/5"
                        : "border-line bg-surface hover:border-accent"
                    }`}
                  >
                    <div>
                      <p
                        className="text-base font-semibold text-ink"
                        style={{ fontFamily: font.family }}
                      >
                        {font.name}
                      </p>
                      <p className="text-xs text-muted">{font.style}</p>
                    </div>
                    {active && <Check className="h-4 w-4 text-brand" />}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
