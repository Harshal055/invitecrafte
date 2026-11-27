import { DESIGN_THEMES, FONT_PAIRINGS, interpolateText } from "@design-engine/index.js";
import { resolveAssetUrl } from "../services/api";

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = typeof r === "number" ? { tl: r, tr: r, br: r, bl: r } : r;
  ctx.beginPath();
  ctx.moveTo(x + rad.tl, y);
  ctx.lineTo(x + w - rad.tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad.tr);
  ctx.lineTo(x + w, y + h - rad.br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad.br, y + h);
  ctx.lineTo(x + rad.bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad.bl);
  ctx.lineTo(x, y + rad.tl);
  ctx.quadraticCurveTo(x, y, x + rad.tl, y);
  ctx.closePath();
}

function wrapText(ctx, text, centerX, startY, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  let y = startY;
  let count = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      count += 1;
      if (count >= maxLines) {
        ctx.fillText(`${line}…`, centerX, y);
        return y + lineHeight;
      }
      ctx.fillText(line, centerX, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, centerX, y);
    y += lineHeight;
  }
  return y;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Exports any InviteCraft JSON design document as a crisp 1080x1512 HD PNG file.
 */
export async function exportInvitationToPng(designData, guestName = "Amit", fileBase = "InviteCraft") {
  const W = 1080;
  const H = 1512;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const theme = DESIGN_THEMES[designData.themeId] || DESIGN_THEMES["royal-gold"];
  const font = FONT_PAIRINGS.find((f) => f.id === designData.fontId) || FONT_PAIRINGS[0];
  const fields = designData.fields || {};
  const photoUrl = resolveAssetUrl(designData.photoUrl);
  const photoShape = designData.photoShape || "arch";

  // 1. Background + radial glow
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, W, H);

  const grad = ctx.createRadialGradient(W / 2, H * 0.2, 40, W / 2, H * 0.2, W * 0.72);
  grad.addColorStop(0, `${theme.accentColor}38`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 2. Inner luxury border + corners
  ctx.strokeStyle = `${theme.accentColor}B0`;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 34);
  ctx.stroke();

  if (theme.borderStyle !== "minimal") {
    ctx.strokeStyle = `${theme.accentColor}66`;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 24);
    ctx.stroke();
  }

  let cursorY = 140;

  // 3. Optional couple photo
  if (photoUrl) {
    try {
      const img = await loadImage(photoUrl);
      const boxW = photoShape === "rounded" ? 340 : 280;
      const boxH = photoShape === "circle" ? 280 : photoShape === "rounded" ? 255 : 340;
      const boxX = (W - boxW) / 2;
      const boxY = cursorY;

      ctx.save();
      if (photoShape === "circle") {
        ctx.beginPath();
        ctx.arc(W / 2, boxY + boxH / 2, boxW / 2, 0, Math.PI * 2);
        ctx.closePath();
      } else if (photoShape === "rounded") {
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 32);
      } else {
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, { tl: boxW / 2, tr: boxW / 2, br: 24, bl: 24 });
      }
      ctx.clip();

      // Object-cover scaling
      const scale = Math.max(boxW / img.width, boxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
      ctx.restore();

      // Gold photo frame stroke
      ctx.strokeStyle = theme.accentColor;
      ctx.lineWidth = 5;
      if (photoShape === "circle") {
        ctx.beginPath();
        ctx.arc(W / 2, boxY + boxH / 2, boxW / 2 + 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (photoShape === "rounded") {
        drawRoundedRect(ctx, boxX - 4, boxY - 4, boxW + 8, boxH + 8, 34);
        ctx.stroke();
      } else {
        drawRoundedRect(ctx, boxX - 4, boxY - 4, boxW + 8, boxH + 8, {
          tl: boxW / 2 + 4,
          tr: boxW / 2 + 4,
          br: 26,
          bl: 26,
        });
        ctx.stroke();
      }

      cursorY = boxY + boxH + 56;
    } catch {
      cursorY = 200;
    }
  } else {
    // Emblem circle
    ctx.fillStyle = `${theme.accentColor}26`;
    ctx.beginPath();
    ctx.arc(W / 2, cursorY + 34, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `${theme.accentColor}99`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = theme.accentColor;
    ctx.font = "600 40px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("✦", W / 2, cursorY + 48);
    cursorY += 130;
  }

  ctx.textAlign = "center";

  // 4. Eyebrow
  ctx.fillStyle = theme.accentColor;
  ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(String(fields.eyebrow || "").toUpperCase(), W / 2, cursorY);
  cursorY += 72;

  // 5. Greeting Pill
  const greeting = interpolateText(fields.greeting, { guest_name: guestName });
  ctx.font = "600 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  const pillW = Math.min(W - 220, ctx.measureText(greeting).width + 76);
  ctx.fillStyle = theme.surfaceAccent;
  drawRoundedRect(ctx, (W - pillW) / 2, cursorY - 38, pillW, 56, 28);
  ctx.fill();
  ctx.fillStyle = theme.primaryColor;
  ctx.fillText(greeting, W / 2, cursorY);
  cursorY += 116;

  // 6. Headline
  ctx.fillStyle = theme.primaryColor;
  ctx.font = `700 ${photoUrl ? 84 : 104}px ${font.family}`;
  cursorY = wrapText(ctx, fields.headline, W / 2, cursorY, W - 180, photoUrl ? 96 : 114, 2);
  cursorY += 12;

  // Gold divider
  ctx.fillStyle = `${theme.accentColor}AA`;
  ctx.fillRect(W / 2 - 90, cursorY, 180, 3);
  cursorY += 56;

  // 7. Subtitle
  ctx.fillStyle = theme.mutedColor;
  ctx.font = "500 32px 'Plus Jakarta Sans', system-ui, sans-serif";
  wrapText(ctx, fields.subtitle, W / 2, cursorY, W - 220, 46, 3);

  // 8. Date, Time & Venue Box
  const boxY = H - 350;
  ctx.fillStyle = `${theme.surfaceAccent}E6`;
  drawRoundedRect(ctx, 110, boxY, W - 220, 178, 28);
  ctx.fill();
  ctx.strokeStyle = `${theme.accentColor}55`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = theme.primaryColor;
  ctx.font = "700 34px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(`${fields.dateLabel || ""}   •   ${fields.timeLabel || ""}`, W / 2, boxY + 68);

  ctx.fillStyle = theme.textColor;
  ctx.font = "700 30px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(fields.venueName || "", W / 2, boxY + 116);

  ctx.fillStyle = theme.mutedColor;
  ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(fields.venueAddress || "", W / 2, boxY + 152);

  // 9. Footer note
  if (fields.footerNote) {
    ctx.fillStyle = theme.mutedColor;
    ctx.font = "italic 24px Georgia, serif";
    ctx.fillText(fields.footerNote, W / 2, H - 108);
  }

  // Trigger download
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  const safeName = String(fileBase || "InviteCraft")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.download = `${safeName}-HD.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
