// Email HTML. Inline styles and tables on purpose: Gmail and Outlook ignore most CSS.
// Everything that isn't fixed text goes through esc(), so typed text can't add HTML.
import { APP_NAME } from "../lib/config";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const brand = "#4f46e5";
const muted = "#5d6170";
const line = "#e4e5ea";

function layout(content: string, footer: string) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f7f7f9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f9;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;border:1px solid ${line}">
<tr><td style="padding:20px 24px;border-bottom:1px solid ${line};font-weight:600;font-size:15px;color:#16171d"><span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${brand};margin-right:8px"></span>${esc(APP_NAME)}</td></tr>
<tr><td style="padding:24px;color:#16171d;font-size:16px;line-height:1.55">${content}</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid ${line};font-size:13px;color:${muted};line-height:1.5">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" target="_top" style="display:inline-block;background:${brand};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">${esc(label)}</a>`;

export type ReminderEmailProps = {
  firstName: string;
  goalTitle: string;
  /** For example "12 days left". */
  timeLeft: string;
  done: number;
  total: number;
  message: string;
  nextStep: string;
  ctaUrl: string;
  settingsUrl: string;
  unsubscribeUrl: string;
};

export function reminderEmail(p: ReminderEmailProps) {
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
  const html = layout(
    `<p style="margin:0 0 16px">Hey ${esc(p.firstName)},</p>
<p style="margin:0 0 20px">${esc(p.message).replace(/\n+/g, "<br><br>")}</p>
<div style="background:#f1f2f5;border-radius:10px;padding:16px;margin-bottom:20px">
<p style="margin:0;font-size:13px;color:${muted}">Your goal · ${esc(p.timeLeft)}</p>
<p style="margin:4px 0 12px;font-weight:600">${esc(p.goalTitle)}</p>
<div style="height:8px;background:${line};border-radius:999px;overflow:hidden"><div style="width:${pct}%;height:8px;background:${brand};border-radius:999px"></div></div>
<p style="margin:8px 0 0;font-size:13px;color:${muted}">${p.done} of ${p.total} milestones done</p>
</div>
<p style="margin:0 0 24px"><strong>This week:</strong> ${esc(p.nextStep)}</p>
${button(p.ctaUrl, "Update my progress")}`,
    `You get this because you set a goal on ${esc(APP_NAME)}.
<a href="${esc(p.settingsUrl)}" target="_top" style="color:${muted}">Change how often</a> ·
<a href="${esc(p.unsubscribeUrl)}" target="_top" style="color:${muted}">Unsubscribe</a>`,
  );
  const text = `Hey ${p.firstName},

${p.message}

${p.goalTitle} (${p.timeLeft}, ${p.done} of ${p.total} milestones done)
This week: ${p.nextStep}

Update my progress: ${p.ctaUrl}
Change how often: ${p.settingsUrl}
Unsubscribe: ${p.unsubscribeUrl}`;
  return { html, text };
}

function linkEmail(intro: string, url: string, label: string, footer: string) {
  return {
    html: layout(`<p style="margin:0 0 24px">${esc(intro)}</p>${button(url, label)}`, esc(footer)),
    text: `${intro}\n\n${label}: ${url}\n\n${footer}`,
  };
}

export const verifyEmail = (url: string) =>
  linkEmail(
    `Confirm this is your email so ${APP_NAME} can send you reminders.`, url, "Confirm my email",
    "The link works for 3 days. If you didn't sign up, ignore this email and you won't hear from us again.",
  );

export const resetEmail = (url: string) =>
  linkEmail(
    "Someone asked to reset the password for this account. If that was you, choose a new one.", url, "Choose a new password",
    "The link works for 1 hour. If you didn't ask for this, ignore this email. Your password stays the same.",
  );
