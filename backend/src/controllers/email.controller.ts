import { Request, Response } from "express";
import { EmailStatus } from "@prisma/client";
import { z } from "zod";

import { env } from "../config/env";
import prisma from "../config/prisma";
import { currentUserId } from "../middleware/auth.middleware";
import { searchEmails } from "../services/elasticsearch.service";
import { scheduleEmails } from "../services/email.service";
import { HttpError } from "../utils/http-error";
import { parseRecipients } from "../utils/recipients";

const scheduleSchema = z.object({
  senderId: z.string().min(1),
  subject: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(100_000),
  recipients: z.union([z.string(), z.array(z.string())]).optional(),
  scheduledAt: z.coerce.date().optional(),
  minimumDelaySeconds: z.coerce.number().int().min(0).max(86_400).default(0),
  hourlyLimit: z.coerce.number().int().min(1).optional(),
});

/** Accepts JSON, or multipart with a CSV/TXT `file`. */
export const scheduleEmail = async (req: Request, res: Response) => {
  const input = scheduleSchema.parse(req.body ?? {});

  const typed = [input.recipients ?? []].flat().join(" ");
  const uploaded = req.file?.buffer.toString("utf-8") ?? "";
  const recipients = parseRecipients(`${typed} ${uploaded}`);

  if (!recipients.length) throw new HttpError(400, "No valid email addresses found");
  if (recipients.length > env.maxRecipients) {
    throw new HttpError(400, `At most ${env.maxRecipients} recipients per request`);
  }

  const result = await scheduleEmails({
    userId: currentUserId(req),
    senderId: input.senderId,
    subject: input.subject,
    body: input.body,
    recipients,
    startAt: input.scheduledAt ?? new Date(),
    delaySeconds: input.minimumDelaySeconds,
    hourlyLimit: input.hourlyLimit ?? env.rateLimit.maxPerHourPerSender,
    idempotencyKey: req.get("Idempotency-Key")?.slice(0, 100) || undefined,
  });

  res.status(result.duplicate ? 200 : 201).json(result);
};

const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const views: Record<"scheduled" | "sent", EmailStatus[]> = {
  scheduled: ["SCHEDULED", "PROCESSING"],
  sent: ["SENT", "FAILED"],
};

const listEmails = (view: keyof typeof views) => async (req: Request, res: Response) => {
  const { page, limit } = pageSchema.parse(req.query);
  const where = { userId: currentUserId(req), status: { in: views[view] } };

  const [emails, total] = await Promise.all([
    prisma.email.findMany({
      where,
      orderBy: view === "scheduled" ? { scheduledAt: "asc" } : { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.email.count({ where }),
  ]);

  res.json({ emails, total, page, limit });
};

export const getScheduledEmails = listEmails("scheduled");
export const getSentEmails = listEmails("sent");

export const getCounts = async (req: Request, res: Response) => {
  const userId = currentUserId(req);
  const [scheduled, sent] = await Promise.all(
    [views.scheduled, views.sent].map((statuses) =>
      prisma.email.count({ where: { userId, status: { in: statuses } } })
    )
  );
  res.json({ scheduled, sent });
};

export const getEmailById = async (req: Request, res: Response) => {
  // Filtering by owner too means other users' ids simply look "not found".
  const email = await prisma.email.findFirst({
    where: { id: String(req.params.id), userId: currentUserId(req) },
  });
  if (!email) throw new HttpError(404, "Email not found");
  res.json({ email });
};

export const searchEmail = async (req: Request, res: Response) => {
  const { q, view, page, limit } = pageSchema
    .extend({ q: z.string().trim().min(1).max(200), view: z.enum(["scheduled", "sent"]).optional() })
    .parse(req.query);

  const emails = await searchEmails({
    userId: currentUserId(req),
    query: q,
    statuses: view && views[view],
    page,
    limit,
  }).catch((error) => {
    console.error("Search failed:", error.message);
    throw new HttpError(503, "Search is unavailable right now");
  });

  res.json({ emails });
};
