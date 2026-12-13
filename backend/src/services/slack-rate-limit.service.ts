import { env } from "../config/env";
import redis from "../config/redis";
import { sendSlackNotification } from "./slack.service";

/**
 * One message per sender per rate window, across all worker instances.
 * The "already notified" mark is removed if nothing was delivered (for example
 * Slack not connected yet), so connecting later works straight away.
 */
export const notifyHourlyLimit = async (details: {
  userId: string;
  senderId: string;
  senderEmail: string;
  limit: number;
}) => {
  const window = Math.floor(Date.now() / env.rateLimit.windowMs);
  const key = `rate-limit-notified:${details.senderId}:${window}`;

  if ((await redis.set(key, "1", "PX", env.rateLimit.windowMs, "NX")) !== "OK") return;

  const resumesAt = new Date((window + 1) * env.rateLimit.windowMs).toISOString();
  const delivered = await sendSlackNotification(
    details.userId,
    `⚠️ Hourly email limit reached (${details.limit} emails).\nSender: ${details.senderEmail}\nRemaining emails are rescheduled, not dropped. Next window starts at ${resumesAt}.`
  );
  if (!delivered) await redis.del(key);
};
