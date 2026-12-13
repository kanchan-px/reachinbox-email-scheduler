import { env } from "./config/env";
import app from "./app";
import prisma from "./config/prisma";
import redis from "./config/redis";
import { emailQueue } from "./queues/email.queue";
import { startEmailWorker } from "./queues/email.worker";
import { ensureEmailIndex } from "./services/elasticsearch.service";
import { recoverPendingEmails } from "./services/recovery.service";

const start = async () => {
  // Search is optional at boot: sending must work even if Elasticsearch is down.
  await ensureEmailIndex().catch((error) =>
    console.warn("Elasticsearch unavailable, search is disabled for now:", error.message)
  );
  await recoverPendingEmails();

  const worker = env.worker.enabled ? startEmailWorker() : undefined;
  const server = app.listen(env.port, () =>
    console.log(`Server running on http://localhost:${env.port}`)
  );

  const shutdown = async () => {
    console.log("Shutting down: finishing jobs in progress...");
    server.close();
    await worker?.close();
    await emailQueue.close();
    await prisma.$disconnect();
    redis.disconnect();
    process.exit(0);
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
};

start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
