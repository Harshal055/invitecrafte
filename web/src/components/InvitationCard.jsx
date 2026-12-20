import React from "react";
import { DESIGN_THEMES, FONT_PAIRINGS, interpolateText } from "@design-engine/index.js";
import { Calendar, Clock, MapPin, Sparkles } from "lucide-react";
import { resolveAssetUrl } from "../services/api";

function CornerFiligree({ color, className = "" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={`w-10 h-10 opacity-75 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M4 60V12C4 7.58 7.58 4 12 4H60"
        stroke={color}
        strokeWidth="1.6"
      />
      <path
        d="M12 52V16C12 13.79 13.79 12 16 12H52"
        stroke={color}
        strokeWidth="0.9"
        strokeDasharray="2 3"
      />
      <circle cx="16" cy="16" r="2.5" fill={color} />
    </svg>
  );
}

export default function InvitationCard({
  designData,
  guestName = "Amit",
  compact = false,
  className = "",
}) {
  if (!designData) return null;

  const theme = DESIGN_THEMES[designData.themeId] || DESIGN_THEMES["royal-gold"];
  const font = FONT_PAIRINGS.find((f) => f.id === designData.fontId) || FONT_PAIRINGS[0];
  const fields = designData.fields || {};
  const photoUrl = resolveAssetUrl(designData.photoUrl);
  const photoShape = designData.photoShape || "arch";

  const greeting = interpolateText(fields.greeting, { guest_name: guestName });

  const photoShapeClass =
    photoShape === "circle"
      ? "rounded-full aspect-square"
      : photoShape === "rounded"
      ? "rounded-2xl aspect-[4/3]"
      : "rounded-t-full rounded-b-xl aspect-[4/5]";

  return (
    <div
      className={`relative overflow-hidden rounded-2xl shadow-xl select-none transition-all duration-300 ${className}`}
      style={{
        backgroundColor: theme.background,
        color: theme.textColor,
        border: `1px solid ${theme.accentColor}44`,
        aspectRatio: "5 / 7",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 18%, ${theme.accentColor}22 0%, transparent 62%)`,
        }}
      />

      <div
        className="pointer-events-none absolute inset-3 rounded-xl"
        style={{
          border:
            theme.borderStyle === "minimal"
              ? `1px solid ${theme.accentColor}40`
              : `1.5px solid ${theme.accentColor}75`,
        }}
      />

      {theme.borderStyle !== "minimal" && (
        <>
          <CornerFiligree color={theme.accentColor} className="pointer-events-none absolute top-3.5 left-3.5" />
          <CornerFiligree color={theme.accentColor} className="pointer-events-none absolute top-3.5 right-3.5 rotate-90" />
          <CornerFiligree color={theme.accentColor} className="pointer-events-none absolute bottom-3.5 left-3.5 -rotate-90" />
          <CornerFiligree color={theme.accentColor} className="pointer-events-none absolute bottom-3.5 right-3.5 rotate-180" />
        </>
      )}

      <div
        className={`relative z-10 flex h-full flex-col items-center justify-between text-center ${
          compact ? "px-5 py-5" : "px-8 py-8 sm:px-10 sm:py-10"
        }`}
      >
        <div className="flex flex-col items-center gap-1.5">
          {photoUrl ? (
            <div
              className={`overflow-hidden p-1 shadow-md ${photoShapeClass} ${
                compact ? "w-14" : "w-28 sm:w-32"
              }`}
              style={{
                border: `1.5px solid ${theme.accentColor}`,
                backgroundColor: `${theme.accentColor}22`,
              }}
            >
              <img
                src={photoUrl}
                alt={fields.headline || "Couple portrait"}
                crossOrigin="anonymous"
                className={`h-full w-full object-cover ${
                  photoShape === "circle"
                    ? "rounded-full"
                    : photoShape === "rounded"
                    ? "rounded-xl"
                    : "rounded-t-full rounded-b-lg"
                }`}
              />
            </div>
          ) : (
            <div
              className={`flex items-center justify-center rounded-full ${
                compact ? "h-7 w-7" : "h-10 w-10"
              }`}
              style={{
                backgroundColor: `${theme.accentColor}20`,
                border: `1px solid ${theme.accentColor}60`,
                color: theme.accentColor,
              }}
            >
              <Sparkles className={compact ? "h-3.5 w-3.5" : "h-4.5 w-4.5"} />
            </div>
          )}

          <p
            className={`uppercase tracking-[0.22em] font-semibold ${
              compact ? "text-[7px]" : "text-[10px]"
            }`}
            style={{ color: theme.accentColor }}
          >
            {fields.eyebrow}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1.5 my-auto">
          <span
            className={`rounded-full px-3 py-0.5 font-medium ${
              compact ? "text-[8px]" : "text-xs"
            }`}
            style={{
              backgroundColor: theme.surfaceAccent,
              color: theme.primaryColor,
            }}
          >
            {greeting}
          </span>

          <h2
            className={`font-semibold leading-tight tracking-tight ${
              compact
                ? photoUrl
                  ? "text-lg"
                  : "text-xl mt-1"
                : photoUrl
                ? "text-3xl sm:text-4xl mt-1"
                : "text-4xl sm:text-5xl mt-2"
            }`}
            style={{
              fontFamily: font.family,
              color: theme.primaryColor,
            }}
          >
            {fields.headline}
          </h2>

          <div
            className="h-px w-16 my-0.5"
            style={{ backgroundColor: `${theme.accentColor}88` }}
          />

          <p
            className={`max-w-[88%] leading-relaxed ${
              compact ? `text-[8px] ${designData.photoUrl ? "line-clamp-1" : "line-clamp-2"}` : "text-xs sm:text-sm"
            }`}
            style={{ color: theme.mutedColor }}
          >
            {fields.subtitle}
          </p>
        </div>

        <div
          className={`w-full rounded-xl ${
            compact ? "px-2.5 py-2 space-y-1" : "px-5 py-3.5 space-y-2"
          }`}
          style={{
            backgroundColor: `${theme.surfaceAccent}CC`,
            border: `1px solid ${theme.accentColor}33`,
          }}
        >
          <div
            className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-semibold ${
              compact ? "text-[8px]" : "text-sm"
            }`}
            style={{ color: theme.primaryColor }}
          >
            <span className="inline-flex items-center gap-1">
              <Calendar className={compact ? "h-2.5 w-2.5" : "h-3.5 w-3.5"} style={{ color: theme.accentColor }} />
              {fields.dateLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className={compact ? "h-2.5 w-2.5" : "h-3.5 w-3.5"} style={{ color: theme.accentColor }} />
              {fields.timeLabel}
            </span>
          </div>

          <div
            className={`flex items-center justify-center gap-1 ${
              compact ? "text-[8px]" : "text-xs sm:text-sm"
            }`}
            style={{ color: theme.mutedColor }}
          >
            <MapPin className={compact ? "h-2.5 w-2.5 shrink-0" : "h-3.5 w-3.5 shrink-0"} style={{ color: theme.accentColor }} />
            <span className={compact ? "truncate" : ""}>
              <strong style={{ color: theme.textColor }}>{fields.venueName}</strong>
              {!compact && fields.venueAddress ? ` · ${fields.venueAddress}` : ""}
            </span>
          </div>
        </div>

        {!compact && fields.footerNote && (
          <p
            className="text-[11px] tracking-wide italic mt-2"
            style={{ color: theme.mutedColor }}
          >
            {fields.footerNote}
          </p>
        )}
      </div>
    </div>
  );
}
