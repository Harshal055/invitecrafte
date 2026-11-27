import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Sparkles,
  Smartphone,
  Monitor,
  Users,
  Wand2,
  Palette,
  Type,
  FileText,
  ExternalLink,
  Cloud,
  RefreshCw,
  ImagePlus,
  Trash2,
  CalendarPlus,
  Download,
  Music,
} from "lucide-react";
import {
  DESIGN_THEMES,
  FONT_PAIRINGS,
  REVEAL_STYLES,
  MUSIC_STYLES,
  PHOTO_SHAPES,
  SCHEDULE_AUDIENCES,
} from "@design-engine/index.js";
import { useInviteStore } from "../store/useInviteStore";
import { inviteApi, resolveAssetUrl } from "../services/api";
import { exportInvitationToPng } from "../utils/exportCardPng";
import InvitationCard from "../components/InvitationCard";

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

  const event = events.find((e) => e.id === id) || events[0];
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

  if (!event) {
    return (
      <div className="p-16 text-center">
        <p className="text-sm text-[#645E78]">Loading invitation workspace…</p>
      </div>
    );
  }

  const { designData } = event;
  const fields = designData.fields;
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
        name: "Haldi Ceremony",
        time: "14 Feb · 11:00 AM",
        location: "Garden Pavilion",
        audience: "family",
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
    setUploadingPhoto(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await inviteApi.uploadImage(dataUrl);
      updateEventDesign(event.id, (d) => {
        d.photoUrl = res.url;
        d.photoShape = d.photoShape || "arch";
        return d;
      });
    } catch (err) {
      alert(err.message || "Could not upload image");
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
    if (!query) return;
    await applyAiPromptToEvent(event.id, query);
    setAiFeedback(`Applied & synced: "${query}"`);
    setAiPrompt("");
    setTimeout(() => setAiFeedback(""), 3200);
  }

  function handlePublish() {
    updateEventMeta(event.id, { status: "published" });
  }

  return (
    <div className="flex min-h-[calc(100vh-65px)] flex-col bg-[#F3EFE8]/70">
      {/* Studio Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD3] bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DFD3] text-[#1E1B2E] hover:bg-[#FAF8F5]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <input
              type="text"
              value={event.title}
              onChange={(e) => updateEventMeta(event.id, { title: e.target.value })}
              className="bg-transparent text-sm font-bold text-[#1E1B2E] outline-none focus:underline sm:text-base"
            />
            <div className="flex items-center gap-2 text-[11px] text-[#645E78]">
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  syncStatus === "saving"
                    ? "text-amber-700"
                    : syncStatus === "offline"
                    ? "text-rose-700"
                    : "text-emerald-700"
                }`}
              >
                {syncStatus === "saving" ? (
                  <RefreshCw className="h-3 w-3 animate-spin" />
                ) : (
                  <Cloud className="h-3 w-3" />
                )}
                {syncStatus === "saving"
                  ? "Syncing to server…"
                  : syncStatus === "offline"
                  ? "Local mode (backend offline)"
                  : "Synced across Phone & PC"}
              </span>
              <span>·</span>
              <span>Reveal: {currentReveal}</span>
            </div>
          </div>
        </div>

        {/* Center Preview Controls */}
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] p-1">
            <button
              onClick={() => setPreviewMode("desktop")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                previewMode === "desktop" ? "bg-white text-[#4C1D95] shadow-xs" : "text-[#645E78]"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              PC
            </button>
            <button
              onClick={() => setPreviewMode("mobile")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                previewMode === "mobile" ? "bg-white text-[#4C1D95] shadow-xs" : "text-[#645E78]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile
            </button>
          </div>

          <div className="hidden items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-1.5 text-xs sm:flex">
            <span className="text-[#645E78]">Preview as:</span>
            <input
              type="text"
              value={previewGuestName}
              onChange={(e) => setPreviewGuestName(e.target.value)}
              className="w-20 bg-transparent font-semibold text-[#4C1D95] outline-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportPng}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-xs font-bold text-[#1E1B2E] hover:border-[#4C1D95] hover:text-[#4C1D95] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Exporting…" : "HD PNG"}
          </button>
          <button
            onClick={handlePublish}
            className="rounded-xl border border-[#C6A15B] bg-[#F7EFE0] px-3.5 py-2 text-xs font-bold text-[#A6823F] hover:bg-[#efe2c7] cursor-pointer"
          >
            {event.status === "published" ? "Published ✓" : "Publish"}
          </button>
          <Link
            to={`/events/${event.id}/share`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#3B1378]"
          >
            <Users className="h-3.5 w-3.5" />
            Guests & Share
          </Link>
        </div>
      </div>

      {/* 3-Pane Editor Workspace */}
      <div className="grid flex-1 lg:grid-cols-12">
        {/* LEFT PANE: Couple Photo + AI Assistant + Invitation Text + Sub-Event Schedule */}
        <aside className="border-r border-[#E6DFD3] bg-white p-5 lg:col-span-3 space-y-6 overflow-y-auto max-h-[calc(100vh-132px)]">
          {/* Couple Photo Uploader */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B2E]">
                <ImagePlus className="h-3.5 w-3.5 text-[#A6823F]" />
                Couple Photo / Crest
              </div>
              {designData.photoUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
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

            {designData.photoUrl ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveAssetUrl(designData.photoUrl)}
                    alt="Uploaded couple"
                    className="h-12 w-12 rounded-xl object-cover border border-[#C6A15B]"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#4C1D95]/5 cursor-pointer"
                  >
                    {uploadingPhoto ? "Uploading…" : "Change Photo"}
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
                      className={`rounded-lg py-1.5 text-[10px] font-bold border cursor-pointer ${
                        currentPhotoShape === shape.id
                          ? "border-[#4C1D95] bg-[#4C1D95] text-white"
                          : "border-[#E6DFD3] bg-white text-[#645E78]"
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
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C6A15B] bg-white py-3 text-xs font-semibold text-[#4C1D95] hover:bg-[#F7EFE0]/40 cursor-pointer"
              >
                <ImagePlus className="h-4 w-4" />
                {uploadingPhoto ? "Uploading photo…" : "Upload Photo (PNG/JPG)"}
              </button>
            )}
          </div>

          {/* AI Editing Assistant */}
          <div className="rounded-2xl border border-[#4C1D95]/20 bg-[#4C1D95]/5 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#4C1D95]">
              <Wand2 className="h-3.5 w-3.5" />
              Mode 2 · AI Editing Assistant
            </div>
            <div className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAiEdit()}
                placeholder="e.g. Make it dark violet..."
                className="w-full rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#4C1D95]"
              />
              <button
                type="button"
                onClick={() => handleAiEdit()}
                className="rounded-lg bg-[#4C1D95] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3B1378] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {aiFeedback && (
              <p className="mt-2 text-[11px] font-semibold text-emerald-700">{aiFeedback}</p>
            )}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {AI_QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleAiEdit(chip)}
                  className="rounded-full border border-[#E6DFD3] bg-white px-2.5 py-1 text-[10px] font-medium text-[#1E1B2E] hover:border-[#4C1D95] hover:text-[#4C1D95] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Invitation Text Fields */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#645E78]">
              <FileText className="h-3.5 w-3.5 text-[#A6823F]" />
              Invitation Text
            </div>

            {[
              { key: "eyebrow", label: "Top Line" },
              { key: "greeting", label: "Personalized Greeting (use {{guest_name}})" },
              { key: "headline", label: "Couple / Event Headline" },
              { key: "subtitle", label: "Invitation Message" },
              { key: "dateLabel", label: "Event Date" },
              { key: "timeLabel", label: "Event Time" },
              { key: "venueName", label: "Venue Name" },
              { key: "venueAddress", label: "Venue City / Address" },
              { key: "footerNote", label: "Footer Note / Dress Code" },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="block text-[11px] font-semibold text-[#645E78]">
                  {label}
                </label>
                <input
                  type="text"
                  value={fields[key] || ""}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#1E1B2E] outline-none focus:border-[#4C1D95] focus:bg-white"
                />
              </div>
            ))}
          </div>

          {/* Editable Event Schedule */}
          <div className="space-y-3 border-t border-[#E6DFD3] pt-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#645E78]">
                <CalendarPlus className="h-3.5 w-3.5 text-[#A6823F]" />
                Event Schedule ({schedule.length})
              </div>
              <button
                type="button"
                onClick={addScheduleItem}
                className="rounded-lg bg-[#4C1D95]/10 px-2.5 py-1 text-[11px] font-bold text-[#4C1D95] hover:bg-[#4C1D95]/20 cursor-pointer"
              >
                + Add
              </button>
            </div>

            {schedule.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={item.name || ""}
                    onChange={(e) => updateScheduleItem(idx, "name", e.target.value)}
                    placeholder="Event name (e.g. Mehendi)"
                    className="w-full rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#4C1D95]"
                  />
                  <button
                    type="button"
                    onClick={() => removeScheduleItem(idx)}
                    title="Remove event"
                    className="text-[#645E78] hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={item.time || ""}
                    onChange={(e) => updateScheduleItem(idx, "time", e.target.value)}
                    placeholder="14 Feb · 4 PM"
                    className="rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-[11px] outline-none focus:border-[#4C1D95]"
                  />
                  <input
                    type="text"
                    value={item.location || ""}
                    onChange={(e) => updateScheduleItem(idx, "location", e.target.value)}
                    placeholder="Lawn / Hall"
                    className="rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-[11px] outline-none focus:border-[#4C1D95]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[10px] font-semibold text-[#645E78]">Visible to:</span>
                  <select
                    value={item.audience || "all"}
                    onChange={(e) => updateScheduleItem(idx, "audience", e.target.value)}
                    className="rounded-lg border border-[#E6DFD3] bg-white px-2 py-1 text-[10px] font-bold text-[#4C1D95] outline-none"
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
        <main className="flex flex-col items-center justify-center p-6 sm:p-10 lg:col-span-6">
          <div
            className={`transition-all duration-300 ${
              previewMode === "mobile"
                ? "w-[320px] rounded-[2.6rem] border-[10px] border-[#1E1B2E] bg-[#FAF8F5] p-3 shadow-2xl"
                : "w-full max-w-[440px]"
            }`}
          >
            {previewMode === "mobile" && (
              <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-[#1E1B2E]/20" />
            )}
            <InvitationCard designData={designData} guestName={previewGuestName} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs text-[#645E78]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 border border-[#E6DFD3]">
              <Sparkles className="h-3.5 w-3.5 text-[#A6823F]" />
              Dynamic <code className="font-mono text-[#4C1D95]">{"{{guest_name}}"}</code> active
            </span>
            {eventGuests[0] && (
              <Link
                to={`/i/${eventGuests[0].token}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4C1D95] px-3.5 py-1.5 font-semibold text-white hover:bg-[#3B1378]"
              >
                Preview Animated Guest Reveal
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </main>

        {/* RIGHT PANE: Reveal Animation, Music, Theme & Typography */}
        <aside className="border-l border-[#E6DFD3] bg-white p-5 lg:col-span-3 space-y-6 overflow-y-auto max-h-[calc(100vh-132px)]">
          {/* Guest Reveal Animation Picker */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#645E78]">
              <Sparkles className="h-3.5 w-3.5 text-[#A6823F]" />
              Guest Entrance Animation
            </div>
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
                        ? "border-[#4C1D95] bg-[#4C1D95]/5"
                        : "border-[#E6DFD3] bg-[#FAF8F5] hover:border-[#C6A15B]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1E1B2E]">{style.name}</span>
                      {active && <Check className="h-4 w-4 text-[#4C1D95]" />}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-[#645E78]">
                      {style.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Background Music Picker */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#645E78]">
              <Music className="h-3.5 w-3.5 text-[#A6823F]" />
              Reveal Music
            </div>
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
                        ? "border-[#4C1D95] bg-[#4C1D95]/5"
                        : "border-[#E6DFD3] bg-[#FAF8F5] hover:border-[#C6A15B]"
                    }`}
                  >
                    <p className="text-[11px] font-bold text-[#1E1B2E]">{m.name}</p>
                    <p className="text-[10px] text-[#645E78]">{m.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Theme */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#645E78]">
              <Palette className="h-3.5 w-3.5 text-[#A6823F]" />
              Color Theme
            </div>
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
                        ? "border-[#4C1D95] bg-[#4C1D95]/5"
                        : "border-[#E6DFD3] bg-[#FAF8F5] hover:border-[#C6A15B]"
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
                      <span className="text-xs font-semibold text-[#1E1B2E]">
                        {theme.name}
                      </span>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#4C1D95]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Typography */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#645E78]">
              <Type className="h-3.5 w-3.5 text-[#A6823F]" />
              Typography
            </div>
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
                        ? "border-[#4C1D95] bg-[#4C1D95]/5"
                        : "border-[#E6DFD3] bg-[#FAF8F5] hover:border-[#C6A15B]"
                    }`}
                  >
                    <div>
                      <p
                        className="text-base font-semibold text-[#1E1B2E]"
                        style={{ fontFamily: font.family }}
                      >
                        {font.name}
                      </p>
                      <p className="text-[10px] text-[#645E78]">{font.style}</p>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#4C1D95]" />}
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
