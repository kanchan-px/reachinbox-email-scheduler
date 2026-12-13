import { env } from "../config/env";
import redis from "../config/redis";

export interface Slot {
  /** Epoch ms at which this email may be sent. */
  slot: number;
  /** Rate window the slot was counted in. */
  window: number;
  /** True if this email uses up the last of the quota in its window. */
  fillsQuota: boolean;
  /** True if it had to move to a later window because an earlier one was full. */
  deferred: boolean;
}

/*
 * Atomically books the earliest send slot that respects
 *   1. the sender's hourly cap   (all campaigns, all workers)
 *   2. the campaign's hourly cap (chosen in the compose form)
 *   3. the campaign's delay between emails
 * The booking is counted immediately, so the job is rescheduled at most once
 * and later jobs cannot take its place. Redis runs a Lua script as one step,
 * which is why this is safe with any number of workers.
 */
const RESERVE = `
local senderId, batchId = ARGV[1], ARGV[2]
local now, gap = tonumber(ARGV[3]), tonumber(ARGV[4])
local senderLimit, batchLimit = tonumber(ARGV[5]), tonumber(ARGV[6])
local size = tonumber(ARGV[7])

local window = math.floor(now / size)
for i = 0, 100000 do
  local w = window + i
  local senderKey = 'rate:sender:' .. senderId .. ':' .. w
  local batchKey = 'rate:batch:' .. batchId .. ':' .. w
  local lastKey = 'rate:last:' .. batchId .. ':' .. w
  local senderCount = tonumber(redis.call('GET', senderKey) or '0')
  local batchCount = tonumber(redis.call('GET', batchKey) or '0')

  if senderCount < senderLimit and batchCount < batchLimit then
    local slot = math.max(now, w * size)
    local last = redis.call('GET', lastKey)
    if last then slot = math.max(slot, tonumber(last) + gap) end

    if slot < (w + 1) * size then
      local expireAt = (w + 2) * size
      redis.call('INCR', senderKey)
      redis.call('INCR', batchKey)
      redis.call('SET', lastKey, slot)
      redis.call('PEXPIREAT', senderKey, expireAt)
      redis.call('PEXPIREAT', batchKey, expireAt)
      redis.call('PEXPIREAT', lastKey, expireAt)

      local full = senderCount + 1 >= senderLimit or batchCount + 1 >= batchLimit
      return { slot, w, full and 1 or 0, i > 0 and 1 or 0 }
    end
  end
end
return redis.error_reply('no free send slot')
`;

export const reserveSlot = async (params: {
  senderId: string;
  batchId: string;
  gapMs: number;
  campaignLimit: number;
  now?: number;
}): Promise<Slot> => {
  const [slot, window, fillsQuota, deferred] = (await redis.eval(
    RESERVE,
    0,
    params.senderId,
    params.batchId,
    params.now ?? Date.now(),
    params.gapMs,
    env.rateLimit.maxPerHourPerSender,
    Math.min(params.campaignLimit, env.rateLimit.maxPerHourPerSender),
    env.rateLimit.windowMs
  )) as [number, number, number, number];

  return { slot, window, fillsQuota: fillsQuota === 1, deferred: deferred === 1 };
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Final guard for provider throttling: two sends from one sender are never
 * closer than MIN_DELAY_BETWEEN_EMAILS_MS, even across campaigns or instances.
 */
export const waitForSenderGap = async (senderId: string) => {
  const gap = env.rateLimit.minDelayMs;
  if (gap === 0) return;
  const key = `rate:gap:${senderId}`;
  while ((await redis.set(key, "1", "PX", gap, "NX")) !== "OK") {
    await sleep(Math.max(await redis.pttl(key), 10));
  }
};
