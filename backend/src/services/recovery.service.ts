import prisma from "../config/prisma";
import { emailQueue, enqueueEmails } from "../queues/email.queue";

/**
 * Runs once at startup (not a cron). Jobs normally survive in Redis; this covers
 * the gaps: Redis data loss, a crash between the database write and the queue
 * write, or a job BullMQ gave up on. It never touches SENT or FAILED emails.
 */
export const recoverPendingEmails = async () => {
  let cursor: string | undefined;
  let restored = 0;

  while (true) {
    const emails = await prisma.email.findMany({
      where: { status: { in: ["SCHEDULED", "PROCESSING"] } },
      select: { id: true, scheduledAt: true },
      orderBy: { id: "asc" },
      take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (!emails.length) break;
    cursor = emails[emails.length - 1].id;

    const missing: typeof emails = [];
    for (const email of emails) {
      const job = await emailQueue.getJob(email.id);
      const state = job ? await job.getState() : "unknown";
      if (state === "completed" || state === "failed") await job!.remove();
      if (["completed", "failed", "unknown"].includes(state)) missing.push(email);
    }
    await enqueueEmails(missing);
    restored += missing.length;
  }

  if (restored) console.log(`Recovery: re-queued ${restored} pending email(s)`);
  return restored;
};
