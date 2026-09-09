import redis from "../config/redis";

export const shouldSendHourlyLimitNotification = async (
  senderId: string
): Promise<boolean> => {
  const hourBucket = Math.floor(
    Date.now() / (60 * 60 * 1000)
  );

  const key = `slack-rate-limit-notified:${senderId}:${hourBucket}`;

  const result = await redis.set(
    key,
    "1",
    "EX",
    3600,
    "NX"
  );

  return result === "OK";
};