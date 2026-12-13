import "dotenv/config";

// Every setting is read (and validated) here, so nothing else touches process.env.
const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

const int = (name: string, fallback: number, min = 0): number => {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min) {
    throw new Error(`${name} must be an integer >= ${min}, got "${raw}"`);
  }
  return value;
};

const list = (name: string): string[] =>
  (process.env[name] ?? "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  port: int("PORT", 5000, 1),
  frontendUrl: (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, ""),
  databaseUrl: required("DATABASE_URL"),
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  sessionSecret: required("SESSION_SECRET"),
  adminEmails: list("ADMIN_EMAILS"),

  google: {
    clientId: required("GOOGLE_CLIENT_ID"),
    clientSecret: required("GOOGLE_CLIENT_SECRET"),
    callbackUrl: required("GOOGLE_CALLBACK_URL"),
  },

  smtp: {
    host: process.env.SMTP_HOST || "smtp.ethereal.email",
    port: int("SMTP_PORT", 587, 1),
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    allowedHosts: list("ALLOWED_SMTP_HOSTS"),
  },

  worker: {
    enabled: process.env.RUN_WORKER !== "false",
    concurrency: int("WORKER_CONCURRENCY", 5, 1),
    maxAttempts: int("EMAIL_MAX_ATTEMPTS", 3, 1),
    retryBackoffMs: int("EMAIL_RETRY_BACKOFF_MS", 5000),
  },

  rateLimit: {
    minDelayMs: int("MIN_DELAY_BETWEEN_EMAILS_MS", 2000),
    maxPerHourPerSender: int("MAX_EMAILS_PER_HOUR_PER_SENDER", 200, 1),
    // One hour in real use. Lower it (e.g. 60000) to demo the limit quickly.
    windowMs: int("RATE_LIMIT_WINDOW_MS", 3_600_000, 1000),
  },

  maxRecipients: int("MAX_RECIPIENTS_PER_REQUEST", 5000, 1),

  slack: {
    clientId: process.env.SLACK_CLIENT_ID || "",
    clientSecret: process.env.SLACK_CLIENT_SECRET || "",
    redirectUri: process.env.SLACK_REDIRECT_URI || "",
  },

  elasticsearch: {
    url: process.env.ELASTICSEARCH_URL || "http://localhost:9200",
    apiKey: process.env.ELASTICSEARCH_API_KEY || "",
  },
};
