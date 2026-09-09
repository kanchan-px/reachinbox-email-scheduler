import redis from "../config/redis";

type ReservationResult = {
  allowed: boolean;
  delayMs: number;
  reason: "ALLOWED" | "MINIMUM_DELAY" | "HOURLY_LIMIT";
};

export const reserveSendSlot = async (
  senderId: string,
  minimumDelaySeconds: number,
  hourlyLimit: number
): Promise<ReservationResult> => {
  const now = Date.now();

  const hourKey = `email-rate:${senderId}:${Math.floor(
    now / (60 * 60 * 1000)
  )}`;

  const lastSentKey = `email-last-sent:${senderId}`;

  const script = `
    local now = tonumber(ARGV[1])
    local minimumDelay = tonumber(ARGV[2])
    local hourlyLimit = tonumber(ARGV[3])

    local lastSent = tonumber(redis.call("GET", KEYS[2]) or "0")

    local nextAllowedTime = lastSent + minimumDelay

    if now < nextAllowedTime then
      return {0, nextAllowedTime - now}
    end

    local count = tonumber(redis.call("GET", KEYS[1]) or "0")

    if count >= hourlyLimit then
      local nextHour =
        (math.floor(now / 3600000) + 1) * 3600000

      return {1, nextHour - now}
    end

    redis.call("INCR", KEYS[1])

    if count == 0 then
      redis.call("PEXPIRE", KEYS[1], 3600000)
    end

    redis.call("SET", KEYS[2], now)

    return {2, 0}
  `;

  const result = (await redis.eval(
    script,
    2,
    hourKey,
    lastSentKey,
    now,
    minimumDelaySeconds * 1000,
    hourlyLimit
  )) as [number, number];

  const [status, delayMs] = result;

  if (status === 0) {
    return {
      allowed: false,
      delayMs,
      reason: "MINIMUM_DELAY",
    };
  }

  if (status === 1) {
    return {
      allowed: false,
      delayMs,
      reason: "HOURLY_LIMIT",
    };
  }

  return {
    allowed: true,
    delayMs: 0,
    reason: "ALLOWED",
  };
};