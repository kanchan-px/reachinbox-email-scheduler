// Needs a running Redis: docker compose up -d redis
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";

// Settings must be in place before the modules under test are loaded.
Object.assign(process.env, {
  DATABASE_URL: "postgresql://unused", SESSION_SECRET: "test",
  GOOGLE_CLIENT_ID: "x", GOOGLE_CLIENT_SECRET: "x", GOOGLE_CALLBACK_URL: "http://x",
  MAX_EMAILS_PER_HOUR_PER_SENDER: "5", RATE_LIMIT_WINDOW_MS: "3600000",
  REDIS_URL: process.env.TEST_REDIS_URL || "redis://localhost:6379/15", // separate test db
});

const redis: typeof import("../src/config/redis").default = require("../src/config/redis").default;
const { reserveSlot }: typeof import("../src/services/rate-limit.service") = require("../src/services/rate-limit.service");

const HOUR = 3_600_000;
const now = Math.ceil(Date.now() / HOUR) * HOUR + 1000; // just after a window starts
const book = (batchId = "batch", campaignLimit = 100, gapMs = 2000, senderId = "sender") =>
  reserveSlot({ senderId, batchId, campaignLimit, gapMs, now });
const windowOf = (slot: number) => Math.floor(slot / HOUR) - Math.floor(now / HOUR);

beforeEach(() => redis.flushdb());
after(() => redis.quit());

test("spaces emails by the delay and keeps their order", async () => {
  const slots = [await book(), await book(), await book()].map((r) => r.slot - now);
  assert.deepEqual(slots, [0, 2000, 4000]);
});

test("moves overflow to later hours instead of dropping it", async () => {
  const results = [];
  for (let i = 0; i < 12; i++) results.push(await book());
  assert.deepEqual(results.map((r) => windowOf(r.slot)), [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2]);
  assert.ok(results.every((r, i) => i === 0 || r.slot > results[i - 1].slot), "order preserved");
  assert.equal(results[3].fillsQuota, false);
  assert.equal(results[4].fillsQuota, true); // the send that fills the quota
  assert.equal(results[5].deferred, true);
});

test("a campaign limit does not block other campaigns", async () => {
  await book("small", 1);
  assert.equal(windowOf((await book("small", 1)).slot), 1);
  assert.equal(windowOf((await book("other", 100)).slot), 0);
});

test("the sender cap applies across campaigns", async () => {
  for (let i = 0; i < 5; i++) await book(`batch-${i}`);
  assert.equal(windowOf((await book("batch-6")).slot), 1);
  assert.equal(windowOf((await book("batch-7", 100, 2000, "another-sender")).slot), 0);
});

test("parallel workers can never exceed the cap", async () => {
  const results = await Promise.all(Array.from({ length: 50 }, () => book()));
  const perWindow = new Map<number, number>();
  results.forEach((r) => perWindow.set(r.window, (perWindow.get(r.window) ?? 0) + 1));
  assert.ok([...perWindow.values()].every((count) => count <= 5));
  assert.equal(new Set(results.map((r) => r.slot)).size, 50);
});
