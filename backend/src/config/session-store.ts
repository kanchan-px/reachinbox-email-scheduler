import session from "express-session";
import redis from "./redis";

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;
const key = (sid: string) => `session:${sid}`;
const ttl = (data: session.SessionData) => data.cookie.maxAge ?? DEFAULT_TTL_MS;

// Sessions live in Redis so a server restart does not log everyone out.
export class RedisSessionStore extends session.Store {
  get(sid: string, done: (err: unknown, data?: session.SessionData | null) => void) {
    redis
      .get(key(sid))
      .then((raw) => done(null, raw ? JSON.parse(raw) : null))
      .catch(done);
  }

  set(sid: string, data: session.SessionData, done?: (err?: unknown) => void) {
    redis
      .set(key(sid), JSON.stringify(data), "PX", ttl(data))
      .then(() => done?.())
      .catch((err) => done?.(err));
  }

  destroy(sid: string, done?: (err?: unknown) => void) {
    redis
      .del(key(sid))
      .then(() => done?.())
      .catch((err) => done?.(err));
  }

  touch(sid: string, data: session.SessionData, done?: () => void) {
    redis
      .pexpire(key(sid), ttl(data))
      .then(() => done?.())
      .catch(() => done?.());
  }
}
