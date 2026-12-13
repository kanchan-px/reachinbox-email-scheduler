import { ExpressAdapter } from "@bull-board/express";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";

import { emailQueue } from "../queues/email.queue";

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath("/admin/queues");

createBullBoard({
  // Read-only: a viewer must not be able to delete or retry other users' jobs.
  queues: [new BullMQAdapter(emailQueue, { readOnlyMode: true })],
  serverAdapter,
});

export default serverAdapter;
