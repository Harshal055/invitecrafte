// Sends account emails (password reset, email verification) through Resend's
// HTTP API. Without RESEND_API_KEY the email is printed to the server log
// instead, which is handy in development.

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmail({ heading, intro, buttonLabel, link, footnote }) {
  return `<!DOCTYPE html>
<html><body style="margin:0;background:#F6F8F6;font-family:Arial,Helvetica,sans-serif;color:#1c2b27">
  <div style="max-width:480px;margin:32px auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:bold;color:#0B5D4E;font-size:18px">InviteCraft</p>
    <h1 style="margin:0 0 12px;font-size:22px">${escapeHtml(heading)}</h1>
    <p style="margin:0 0 24px;line-height:1.5">${escapeHtml(intro)}</p>
    <a href="${escapeHtml(link)}" style="display:inline-block;background:#0B5D4E;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${escapeHtml(buttonLabel)}</a>
    <p style="margin:24px 0 0;font-size:13px;color:#5b6b66;line-height:1.5">${escapeHtml(footnote)}</p>
    <p style="margin:16px 0 0;font-size:12px;color:#8a9893;word-break:break-all">${escapeHtml(link)}</p>
  </div>
</body></html>`;
}

export async function sendMail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[InviteCraft Mail] RESEND_API_KEY is not set; could not send "${subject}" to ${to}.`);
    } else {
      console.log(`[InviteCraft Mail] (dev, not sent) To: ${to}\nSubject: ${subject}\n${text}\n`);
    }
    return { sent: false };
  }

  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM?.trim() || "InviteCraft <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[InviteCraft Mail] Resend returned ${res.status}: ${detail.slice(0, 300)}`);
    return { sent: false };
  }
  return { sent: true };
}

export function sendPasswordResetEmail(user, link) {
  const intro = `Hi ${user.name}, we got a request to reset your InviteCraft password. The link works for 1 hour.`;
  const footnote = "If you didn't ask for this, you can ignore this email. Your password won't change.";
  return sendMail({
    to: user.email,
    subject: "Reset your InviteCraft password",
    html: renderEmail({ heading: "Reset your password", intro, buttonLabel: "Choose a new password", link, footnote }),
    text: `${intro}\n\n${link}\n\n${footnote}`,
  });
}

export function sendVerificationEmail(user, link) {
  const intro = `Hi ${user.name}, please confirm this is your email address so we can send you account updates. The link works for 24 hours.`;
  const footnote = "If you didn't create an InviteCraft account, you can ignore this email.";
  return sendMail({
    to: user.email,
    subject: "Confirm your email for InviteCraft",
    html: renderEmail({ heading: "Confirm your email", intro, buttonLabel: "Confirm email", link, footnote }),
    text: `${intro}\n\n${link}\n\n${footnote}`,
  });
}
