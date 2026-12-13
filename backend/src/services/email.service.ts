import { Prisma } from "@prisma/client";
import { env } from "../config/env";
import prisma from "../config/prisma";
import { enqueueEmails } from "../queues/email.queue";
import { HttpError } from "../utils/http-error";
import { indexEmails } from "./elasticsearch.service";

export interface ScheduleRequest {
  userId: string;
  senderId: string;
  recipients: string[];
  subject: string;
  body: string;
  startAt: Date;
  delaySeconds: number;
  hourlyLimit: number;
  idempotencyKey?: string;
}

const findBatch = (userId: string, idempotencyKey: string) =>
  prisma.batch.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey } },
    include: { emails: true },
  });

/** A repeated request: return the original emails and make sure they are queued. */
const replay = async (emails: { id: string; scheduledAt: Date; status: string }[]) => {
  await enqueueEmails(emails.filter((email) => email.status === "SCHEDULED"));
  return { count: emails.length, duplicate: true };
};

export const scheduleEmails = async (request: ScheduleRequest) => {
  const { userId, senderId, idempotencyKey } = request;

  const sender = await prisma.sender.findFirst({ where: { id: senderId, userId } });
  if (!sender) throw new HttpError(404, "Sender not found");

  if (idempotencyKey) {
    const existing = await findBatch(userId, idempotencyKey);
    if (existing) return replay(existing.emails);
  }

  // The server's settings are the floor and ceiling; the form can only be stricter.
  const gapMs = Math.max(request.delaySeconds * 1000, env.rateLimit.minDelayMs);
  const hourlyLimit = Math.min(request.hourlyLimit, env.rateLimit.maxPerHourPerSender);
  const startAt = Math.max(request.startAt.getTime(), Date.now());

  let emails;
  try {
    emails = await prisma.$transaction(async (tx) => {
      const batch = await tx.batch.create({ data: { userId, idempotencyKey } });
      return tx.email.createManyAndReturn({
        data: request.recipients.map((recipient, index) => ({
          userId,
          senderId,
          batchId: batch.id,
          recipient,
          subject: request.subject,
          body: request.body,
          scheduledAt: new Date(startAt + index * gapMs),
          minimumDelaySeconds: request.delaySeconds,
          hourlyLimit,
        })),
      });
    }, { timeout: 30_000 });
  } catch (error) {
    // Two identical requests raced: the unique key let only one of them win.
    if (idempotencyKey && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await findBatch(userId, idempotencyKey);
      if (existing) return replay(existing.emails);
    }
    throw error;
  }

  // If this fails, the rows are still saved: startup recovery queues them.
  await enqueueEmails(emails);
  await indexEmails(emails);

  return { count: emails.length, duplicate: false };
};
