// Standalone worker, for running extra instances: `npm run worker`.
import { startEmailWorker } from "./queues/email.worker";
import { recoverPendingEmails } from "./services/recovery.service";

recoverPendingEmails()
  .then(() => {
    const worker = startEmailWorker();
    const shutdown = () => worker.close().then(() => process.exit(0));
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  })
  .catch((error) => {
    console.error("Failed to start worker:", error);
    process.exit(1);
  });
