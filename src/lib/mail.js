import nodemailer from 'nodemailer';

const g = globalThis;

/** Sends an email. In local tests the email is kept in memory instead (g.__outbox). */
export async function sendMail({ to, subject, text, html, attachments }) {
  if (process.env.USE_PGLITE === '1') {
    (g.__outbox ??= []).push({ to, subject, text, html, attachments: (attachments || []).map(a => ({ filename: a.filename, size: a.content.length, content: a.content })) });
    return;
  }
  if (!process.env.SMTP_HOST) throw new Error('Email is not set up. Add the SMTP settings in the Vercel environment variables.');
  g.__mailer ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    pool: true, maxConnections: 3
  });
  await g.__mailer.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html, attachments });
}
