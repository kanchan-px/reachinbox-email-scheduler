import { DelayedError, Job, UnrecoverableError } from "bullmq";
import type { Email } from "@prisma/client";

import { env } from "../config/env";
import prisma from "../config/prisma";
import type { EmailJobData } from "../queues/email.queue";
import { indexEmails } from "./elasticsearch.service";
import { isSafeToRetry, sendEmail } from "./mail.service";
import { reserveSlot, waitForSenderGap } from "./rate-limit.service";
import { notifyHourlyLimit } from "./slack-rate-limit.service";

// A reservation older than this (e.g. the server was down) is booked again,
// so a restart does not release a burst of overdue emails at once.
const STALE_AFTER_MS = 60_000;

const save = async (id: string, data: Partial<Email>) => {
  const email = await prisma.email.update({ where: { id }, data });
  await indexEmails([email]);
};

export const deliverEmail = async (job: Job<EmailJobData>, token?: string) => {
  const email = await prisma.email.findUnique({
    where: { id: job.data.emailId },
    include: { sender: true },
  });
  if (!email || email.status === "SENT" || email.status === "FAILED") return;

  // A previous run died while talking to SMTP.
  if (email.sendingStartedAt) {
    await save(email.id, {
      status: "FAILED",
      error: "Interrupted while sending; delivery is unknown, so it was not sent again.",
    });
    return;
  }

  const notify = () =>
    notifyHourlyLimit({
      userId: email.userId,
      senderId: email.senderId,
      senderEmail: email.sender.email,
      limit: email.hourlyLimit,
    });

  // 1. Book a send slot (rate limit + delay between emails).
  let now = Date.now();
  let reservation = job.data.reservation;
  const stale =
    reservation &&
    (now > reservation.slot + STALE_AFTER_MS ||
      Math.floor(now / env.rateLimit.windowMs) > reservation.window);

  if (!reservation || stale) {
    const booked = await reserveSlot({
      senderId: email.senderId,
      batchId: email.batchId ?? email.id,
      gapMs: Math.max(email.minimumDelaySeconds * 1000, env.rateLimit.minDelayMs),
      campaignLimit: email.hourlyLimit,
    });
    reservation = { slot: booked.slot, window: booked.window, fillsQuota: booked.fillsQuota };
    await job.updateData({ emailId: email.id, reservation });

    if (booked.fillsQuota || booked.deferred) await notify();
  }

  // 2. Not our turn yet: move this same job to its slot (no duplicate job).
  now = Date.now();
  if (reservation.slot > now + 50) {
    // Store the real send time so the dashboard shows it.
    await save(email.id, { status: "SCHEDULED", scheduledAt: new Date(reservation.slot) });
    await job.moveToDelayed(reservation.slot, token);
    throw new DelayedError();
  }

  await waitForSenderGap(email.senderId);

  // 3. Atomic claim: only one worker can flip sendingStartedAt from empty.
  const claim = await prisma.email.updateMany({
    where: { id: email.id, status: { in: ["SCHEDULED", "PROCESSING"] }, sendingStartedAt: null },
    data: { status: "PROCESSING", sendingStartedAt: new Date(), attempts: { increment: 1 } },
  });
  if (claim.count === 0) return;

  // 4. Send. Only SMTP errors are handled here: if saving "SENT" fails, the
  //    email must stay claimed rather than be sent a second time.
  let result: Awaited<ReturnType<typeof sendEmail>>;
  try {
    result = await sendEmail(email.sender, email);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email error";
    const retry = isSafeToRetry(error) && job.attemptsMade + 1 < env.worker.maxAttempts;

    await save(email.id, {
      status: retry ? "SCHEDULED" : "FAILED",
      sendingStartedAt: null,
      error: message,
    });
    if (!retry) throw new UnrecoverableError(message);

    await job.updateData({ emailId: email.id }); // a retry books a new slot
    throw error;
  }

  await save(email.id, { status: "SENT", sentAt: new Date(), error: null, ...result });

  // The quota is reached right now. This also covers Slack being connected
  // after the slots were booked. notifyHourlyLimit sends once per window.
  if (reservation.fillsQuota) await notify();
};
