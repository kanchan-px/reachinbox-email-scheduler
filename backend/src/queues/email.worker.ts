import { Worker } from "bullmq";
import { env } from "../config/env";
import redis from "../config/redis";
import { deliverEmail } from "../services/delivery.service";
import { EmailJobData, QUEUE_NAME } from "./email.queue";

export const startEmailWorker = () => {
  const worker = new Worker<EmailJobData>(QUEUE_NAME, deliverEmail, {
    connection: redis,
    concurrency: env.worker.concurrency,
  });

  worker.on("failed", (job, error) => console.error(`Job ${job?.id} failed: ${error.message}`));
  worker.on("error", (error) => console.error("Worker error:", error.message));

  console.log(`Email worker started (concurrency ${env.worker.concurrency})`);
  return worker;
};
