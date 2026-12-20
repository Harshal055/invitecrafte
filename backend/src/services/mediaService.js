import fs from "fs";
import path from "path";
import crypto from "crypto";
import { persistentStorageRequired } from "../config/db.js";

// ImageKit is used when all three keys are set (dashboard > Developer options > API keys)
export function imageKitConfigured() {
  return Boolean(
    process.env.IMAGEKIT_URL_ENDPOINT?.trim() &&
      process.env.IMAGEKIT_PUBLIC_KEY?.trim() &&
      process.env.IMAGEKIT_PRIVATE_KEY?.trim()
  );
}

function cloudUploadFailed(message) {
  const err = new Error(message);
  err.statusCode = 503;
  return err;
}

export async function storeImageDataUrl(dataUrl, prefix = "img", uploadsDir) {
  if (!dataUrl || typeof dataUrl !== "string") {
    const err = new Error("Image dataUrl is required.");
    err.statusCode = 400;
    throw err;
  }

  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) {
    const err = new Error("Only PNG, JPG, or WEBP images are supported.");
    err.statusCode = 400;
    throw err;
  }

  const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 4.5 * 1024 * 1024) {
    const err = new Error("Image must be under 4.5 MB.");
    err.statusCode = 413;
    throw err;
  }

  if (imageKitConfigured()) {
    try {
      const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
      const form = new FormData();
      form.append("file", match[2]); // base64 contents
      form.append("fileName", filename);
      form.append("folder", "/invitecraft");
      form.append("useUniqueFileName", "true");

      const privateKey = process.env.IMAGEKIT_PRIVATE_KEY.trim();
      const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        signal: AbortSignal.timeout(30_000),
        headers: {
          Authorization: `Basic ${Buffer.from(`${privateKey}:`).toString("base64")}`,
        },
        body: form,
      });

      if (res.ok) {
        const uploaded = await res.json();
        return {
          url: uploaded.url,
          filename: uploaded.name,
          fileId: uploaded.fileId,
          provider: "imagekit",
        };
      }
      const detail = await res.text().catch(() => "");
      console.warn(`[InviteCraft Media] ImageKit returned ${res.status}: ${detail.slice(0, 200)}`);
    } catch (err) {
      console.warn("[InviteCraft Media] ImageKit upload failed:", err.message);
    }
  }

  // Files on a production server disk vanish on the next deploy, so refuse instead
  if (persistentStorageRequired()) {
    throw cloudUploadFailed("Photo upload is unavailable right now. Please try again in a minute.");
  }

  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), buffer);
  return { url: `/uploads/${filename}`, filename, provider: "local" };
}
