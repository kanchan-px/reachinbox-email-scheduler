import { Worker, Job } from "bullmq";

import redis from "../config/redis";
import prisma from "../config/prisma";

import { sendEmail } from "../services/mail.service";
import { reserveSendSlot } from "../services/rate-limit.service";

import { emailQueue } from "./email.queue";

import { sendSlackNotification } from "../services/slack.service";
import {
  shouldSendHourlyLimitNotification,
} from "../services/slack-rate-limit.service";

import {
  updateIndexedEmail,
} from "../services/elasticsearch.service";

interface EmailJobData {
  emailId: string;
}

const worker = new Worker<EmailJobData>(
  "email-queue",

  async (job: Job<EmailJobData>) => {
    console.log(`Processing email job: ${job.id}`);

    // 1. Get email from database
    const email = await prisma.email.findUnique({
      where: {
        id: job.data.emailId,
      },
    });

    if (!email) {
      throw new Error(
        `Email ${job.data.emailId} not found`
      );
    }

    // 2. Prevent duplicate sending
    if (email.status === "SENT") {
      console.log(
        `Email ${email.id} already sent. Skipping.`
      );
      return;
    }

    // 3. Atomically reserve sending slot
    const reservation = await reserveSendSlot(
      email.senderId,
      email.minimumDelaySeconds,
      email.hourlyLimit
    );

    // 4. Minimum delay
    if (
      !reservation.allowed &&
      reservation.reason === "MINIMUM_DELAY"
    ) {
      console.log(
        `Minimum delay active for ${email.id}. Rescheduling in ${reservation.delayMs}ms`
      );

      await emailQueue.add(
        "send-email",
        {
          emailId: email.id,
        },
        {
          delay: reservation.delayMs,
          jobId: `${email.id}-delay-${Date.now()}`,
          removeOnComplete: false,
          removeOnFail: false,
        }
      );

      return;
    }

    // 5. Hourly limit
    if (
      !reservation.allowed &&
      reservation.reason === "HOURLY_LIMIT"
    ) {
      console.log(
        `Hourly limit reached for sender ${email.senderId}. Rescheduling in ${reservation.delayMs}ms`
      );

      // Send only one Slack notification
      // per sender per hour
      const shouldNotify =
        await shouldSendHourlyLimitNotification(
          email.senderId
        );

      if (shouldNotify) {
        await sendSlackNotification(
          email.userId,
          `⚠️ Hourly email limit reached.

Sender: ${email.senderId}
Status: Emails are temporarily paused.
Emails will automatically resume when the hourly limit resets.`
        );
      }

      // Reschedule the email instead of failing it
      await emailQueue.add(
        "send-email",
        {
          emailId: email.id,
        },
        {
          delay: reservation.delayMs,
          jobId: `${email.id}-rate-${Date.now()}`,
          removeOnComplete: false,
          removeOnFail: false,
        }
      );

      return;
    }

    // 6. Mark email as processing
    await prisma.email.update({
      where: {
        id: email.id,
      },
      data: {
        status: "PROCESSING",
        attempts: {
          increment: 1,
        },
      },
    });

    // Update Elasticsearch
    try {
  await updateIndexedEmail(email.id, {
    status: "PROCESSING",
  });
} catch (error) {
  console.error(
    "Elasticsearch update failed:",
    error
  );
}
    try {
      // 7. Send email
      const info = await sendEmail({
        recipient: email.recipient,
        subject: email.subject,
        body: email.body,
      });

      // 8. Mark email as sent
      const sentAt = new Date();

      await prisma.email.update({
        where: {
          id: email.id,
        },
        data: {
          status: "SENT",
          sentAt,
          messageId: info.messageId,
          error: null,
        },
      });

      // Update Elasticsearch
      try {
  await updateIndexedEmail(email.id, {
    status: "PROCESSING",
  });
} catch (error) {
  console.error(
    "Elasticsearch update failed:",
    error
  );
}

      console.log(
        `Email sent successfully: ${email.id}`
      );

      console.log(
        `Message ID: ${info.messageId}`
      );
    } catch (error) {
      // Convert error to readable message
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unknown email error";

      // Mark email as failed in PostgreSQL
      await prisma.email.update({
        where: {
          id: email.id,
        },
        data: {
          status: "FAILED",
          error: errorMessage,
        },
      });

      // Update Elasticsearch
      try {
  await updateIndexedEmail(email.id, {
    status: "PROCESSING",
  });
} catch (error) {
  console.error(
    "Elasticsearch update failed:",
    error
  );
}

      // Let BullMQ know that the job failed
      throw error;
    }
  },

  {
    connection: redis,

    concurrency:
      Number(process.env.WORKER_CONCURRENCY) || 5,
  }
);

// BullMQ completed event
worker.on("completed", (job) => {
  console.log(
    `Job ${job.id} completed`
  );
});

// BullMQ failed event
worker.on("failed", (job, error) => {
  console.error(
    `Job ${job?.id} failed:`,
    error.message
  );
});

console.log("Email worker started");