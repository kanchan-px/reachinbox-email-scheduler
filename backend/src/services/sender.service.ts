import nodemailer from "nodemailer";
import { env } from "../config/env";
import prisma from "../config/prisma";
import { HttpError } from "../utils/http-error";

export interface SenderInput {
  email?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
}

// Never return SMTP credentials to the browser.
const publicFields = { id: true, email: true, createdAt: true } as const;

export const listSenders = (userId: string) =>
  prisma.sender.findMany({ where: { userId }, select: publicFields, orderBy: { createdAt: "asc" } });

/** Adds a sender. With no credentials, a fresh Ethereal test inbox is generated. */
export const createSender = async (userId: string, input: SenderInput) => {
  let data = input;

  if (!input.smtpUser || !input.smtpPass) {
    const account = await nodemailer.createTestAccount().catch(() => {
      throw new HttpError(502, "Could not create an Ethereal account. Try again or enter SMTP details.");
    });
    data = {
      email: account.user,
      smtpHost: account.smtp.host,
      smtpPort: account.smtp.port,
      smtpUser: account.user,
      smtpPass: account.pass,
    };
  }

  // Users choose the SMTP host, so restrict it: otherwise the server could be
  // used to probe arbitrary internal hosts.
  const host = (data.smtpHost || env.smtp.host).toLowerCase();
  const allowed = [env.smtp.host.toLowerCase(), "smtp.ethereal.email", ...env.smtp.allowedHosts];
  if (!allowed.includes(host)) throw new HttpError(400, `SMTP host "${host}" is not allowed`);

  const email = data.email || data.smtpUser!;
  const values = {
    smtpHost: host,
    smtpPort: data.smtpPort || env.smtp.port,
    smtpUser: data.smtpUser!,
    smtpPass: data.smtpPass!,
  };

  return prisma.sender.upsert({
    where: { userId_email: { userId, email } },
    update: values,
    create: { userId, email, ...values },
    select: publicFields,
  });
};

export const ensureDefaultSender = async (userId: string) => {
  if (env.smtp.user && env.smtp.pass) {
    return createSender(userId, {
      email: env.smtp.user,
      smtpHost: env.smtp.host,
      smtpPort: env.smtp.port,
      smtpUser: env.smtp.user,
      smtpPass: env.smtp.pass,
    });
  }
  if ((await prisma.sender.count({ where: { userId } })) === 0) {
    return createSender(userId, {});
  }
};
