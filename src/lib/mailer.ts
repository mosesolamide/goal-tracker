// Sends email with Resend (RESEND_API_KEY) or any SMTP server (SMTP_HOST, SMTP_USER, SMTP_PASS).
// EMAIL_FROM is the sender, e.g. "Goal Tracker <hello@yourdomain.com>".
import nodemailer from "nodemailer";

export type Email = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

export const emailConfigured = () =>
  Boolean(process.env.EMAIL_FROM && (process.env.RESEND_API_KEY || process.env.SMTP_HOST));

export async function sendEmail(email: Email) {
  const from = process.env.EMAIL_FROM;
  // Subjects can contain text people typed, so keep them on one line.
  const message = { ...email, from, subject: email.subject.replace(/\s+/g, " ").trim().slice(0, 150) };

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
        connectionTimeout: 15_000,
        socketTimeout: 20_000,
      })
      .sendMail(message);
    return;
  }

  throw new Error("Email isn't set up. Add EMAIL_FROM and RESEND_API_KEY (or SMTP_HOST). See .env.example.");
}
