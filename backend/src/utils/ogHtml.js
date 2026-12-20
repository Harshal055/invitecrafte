import { hashToken } from "./tokens.js";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function absoluteAssetUrl(url, origin) {
  if (!url) return "";
  return /^https?:\/\//.test(url) ? url : `${origin}${url}`;
}

export function getOgMetaForPath(urlPath = "", store, assetOrigin = "") {
  const cleanPath = String(urlPath || "").split("?")[0];

  const inviteMatch = cleanPath.match(/^\/(?:s\/)?i\/([^/?#]+)/);
  if (inviteMatch) {
    const rawToken = decodeURIComponent(inviteMatch[1]);
    const link = store.links.find((l) => l.tokenHash === hashToken(rawToken) && l.status === "active");
    const event = link && store.events.find((e) => e.id === link.eventId);
    const guest = link && store.guests.find((g) => g.id === link.guestId);
    if (event && guest && guest.status !== "revoked") {
      const firstName = guest.name.split(" ")[0];
      const headline = event.designData?.fields?.headline || event.title;
      const dateLabel = event.designData?.fields?.dateLabel || "";
      const title = `${firstName}, You're Invited — ${headline}`;
      const description = event.privateLockEnabled
        ? "Personal private invitation · Enter your verification code to unlock."
        : `${dateLabel ? `${dateLabel} · ` : ""}Open your personal animated invitation & RSVP on InviteCraft.`;
      const image = absoluteAssetUrl(event.designData?.photoUrl, assetOrigin);
      return { title, description, image, targetPath: `/i/${rawToken}` };
    }
  }

  const eventMatch = cleanPath.match(/^\/(?:s\/)?e\/([^/?#]+)/);
  if (eventMatch) {
    const slug = decodeURIComponent(eventMatch[1]).toLowerCase().trim();
    const event = store.events.find((e) => e.slug === slug || e.id === slug);
    if (event) {
      const headline = event.designData?.fields?.headline || event.title;
      const dateLabel = event.designData?.fields?.dateLabel || "";
      const isPrivate = (event.accessMode || "private") === "private";
      const title = `${headline} — InviteCraft Digital Invitation`;
      const description = isPrivate
        ? "Private Invite-Only Celebration · Verify your invited mobile number to open your invitation."
        : `${dateLabel ? `${dateLabel} · ` : ""}Enter your name & phone to unlock your personal animated invitation.`;
      const image = absoluteAssetUrl(event.designData?.photoUrl, assetOrigin);
      return { title, description, image, targetPath: `/e/${event.slug}` };
    }
  }

  return null;
}

export function injectOgTagsIntoHtml(html, meta, canonicalUrl = "") {
  if (!meta) return html;
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeImg = meta.image ? escapeHtml(meta.image) : "";
  const safeUrl = canonicalUrl ? escapeHtml(canonicalUrl) : "";

  const ogBlock = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="InviteCraft" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    safeImg ? `<meta property="og:image" content="${safeImg}" />` : "",
    safeUrl ? `<meta property="og:url" content="${safeUrl}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  ]
    .filter(Boolean)
    .join("\n    ");

  let out = html.replace(/<title>.*?<\/title>/is, () => `<title>${safeTitle}</title>`);
  out = out.replace(/<!--\s*OG_META_START\s*-->[\s\S]*?<!--\s*OG_META_END\s*-->/i, () => ogBlock);
  if (!out.includes(`property="og:title"`)) {
    out = out.replace("</head>", () => `    ${ogBlock}\n  </head>`);
  }
  return out;
}

export function renderShareRedirectHtml(meta, redirectUrl) {
  const safeTitle = escapeHtml(meta?.title || "InviteCraft Digital Invitation");
  const safeDesc = escapeHtml(
    meta?.description || "Open your personalized animated invitation on InviteCraft."
  );
  const safeImg = meta?.image ? escapeHtml(meta.image) : "";
  const safeRedirect = escapeHtml(redirectUrl);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${safeTitle}</title>
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="InviteCraft" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    ${safeImg ? `<meta property="og:image" content="${safeImg}" />` : ""}
    <meta property="og:url" content="${safeRedirect}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta http-equiv="refresh" content="0;url=${safeRedirect}" />
  </head>
  <body style="font-family:Georgia,serif;background:#FAF8F5;color:#1E1B2E;display:flex;align-items:center;justify-content:center;min-height:100vh;">
    <p>Opening your invitation… <a href="${safeRedirect}">Continue</a></p>
    <script>window.location.replace(${JSON.stringify(redirectUrl).replace(/</g, "\\u003c")});</script>
  </body>
</html>`;
}
