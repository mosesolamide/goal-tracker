// Sends email in one of three ways:
// - Gmail, no domain needed: GMAIL_USER and GMAIL_APP_PASSWORD
// - Resend: RESEND_API_KEY and EMAIL_FROM
// - any SMTP server: SMTP_HOST, SMTP_USER, SMTP_PASS and EMAIL_FROM
// EMAIL_FROM is the sender, e.g. "Goal Tracker <hello@yourdomain.com>". Gmail always sends from its own address.
import nodemailer from "nodemailer";
import { APP_NAME } from "./config";

export type Email = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

const gmailConfigured = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

export const emailConfigured = () =>
  gmailConfigured() || Boolean(process.env.EMAIL_FROM && (process.env.RESEND_API_KEY || process.env.SMTP_HOST));

const TIMEOUTS = { connectionTimeout: 15_000, socketTimeout: 20_000 };

export async function sendEmail(email: Email) {
  const from = process.env.EMAIL_FROM;
  // Subjects can contain text people typed, so keep them on one line.
  const message = { ...email, from, subject: email.subject.replace(/\s+/g, " ").trim().slice(0, 150) };

  if (gmailConfigured()) {
    const user = process.env.GMAIL_USER!.trim();
    await nodemailer
      .createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        // Google shows the app password in groups of four, with spaces that aren't part of it.
        auth: { user, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s/g, "") },
        ...TIMEOUTS,
      })
      .sendMail({ ...message, from: { name: APP_NAME, address: user } });
    return;
  }

  if (from && process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`Resend refused the email (${res.status}): ${(await res.text()).slice(0, 300)}`);
    return;
  }

  if (from && process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 465);
    await nodemailer
      .createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
        ...TIMEOUTS,
      })
      .sendMail(message);
    return;
  }

  throw new Error("Email isn't set up. Add GMAIL_USER and GMAIL_APP_PASSWORD. See .env.example.");
}
