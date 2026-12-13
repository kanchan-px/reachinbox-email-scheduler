import { Queue } from "bullmq";
import { env } from "../config/env";
import redis from "../config/redis";

export const QUEUE_NAME = "email-queue";

export interface EmailJobData {
  emailId: string;
  /** A send slot already counted against the hourly limit. */
  reservation?: { slot: number; window: number; fillsQuota: boolean };
}

export const emailQueue = new Queue<EmailJobData>(QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: env.worker.maxAttempts,
    backoff: { type: "exponential", delay: env.worker.retryBackoffMs },
    // Keep recent history for Bull Board without growing Redis forever.
    // PostgreSQL, not this history, is what prevents duplicate sends.
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  },
});

/** jobId = email id, so adding the same email twice is a no-op in BullMQ. */
export const enqueueEmails = async (emails: { id: string; scheduledAt: Date }[]) => {
  for (let i = 0; i < emails.length; i += 500) {
    await emailQueue.addBulk(
      emails.slice(i, i + 500).map((email) => ({
        name: "send-email",
        data: { emailId: email.id },
        opts: { jobId: email.id, delay: Math.max(0, email.scheduledAt.getTime() - Date.now()) },
      }))
    );
  }
};
