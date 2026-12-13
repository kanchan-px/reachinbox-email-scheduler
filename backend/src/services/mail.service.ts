import nodemailer, { Transporter } from "nodemailer";
import type { Sender } from "@prisma/client";
import { env } from "../config/env";

// One transporter (connection settings) per sender, rebuilt if credentials change.
const transporters = new Map<string, Transporter>();

const transporterFor = (sender: Sender) => {
  const host = sender.smtpHost || env.smtp.host;
  const port = sender.smtpPort || env.smtp.port;
  const cacheKey = [sender.id, host, port, sender.smtpUser, sender.smtpPass].join("|");

  let transporter = transporters.get(cacheKey);
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465 || env.smtp.secure,
      auth: { user: sender.smtpUser, pass: sender.smtpPass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    transporters.set(cacheKey, transporter);
  }
  return transporter;
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const sendEmail = async (
  sender: Sender,
  message: { id: string; recipient: string; subject: string; body: string }
) => {
  const info = await transporterFor(sender).sendMail({
    from: sender.email,
    to: message.recipient,
    subject: message.subject,
    text: message.body,
    html: `<p>${escapeHtml(message.body).replace(/\n/g, "<br>")}</p>`,
    // Stable per email, so a duplicate would be recognisable downstream.
    messageId: `<${message.id}@reachinbox-scheduler>`,
  });

  return { messageId: info.messageId, previewUrl: nodemailer.getTestMessageUrl(info) || null };
};

/**
 * True only when the server certainly did NOT accept the message, so sending
 * again cannot create a duplicate. A timeout after the data was sent is
 * ambiguous and is deliberately not retried.
 */
export const isSafeToRetry = (error: any): boolean => {
  if (error?.responseCode >= 400 && error.responseCode < 500) return true;
  if (error?.responseCode) return false;
  return error?.command === "CONN" || ["EDNS", "ECONNREFUSED"].includes(error?.code);
};
