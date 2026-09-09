import prisma from "../config/prisma";
import { emailQueue } from "../queues/email.queue";
import { indexEmail } from "./elasticsearch.service";

interface ScheduleEmailData {
  recipient: string;
  subject: string;
  body: string;
  scheduledAt: Date;
  userId: string;
  senderId: string;
  minimumDelaySeconds?: number;
  hourlyLimit?: number;
}

export const createScheduledEmail = async (
  data: ScheduleEmailData
) => {
  console.log("Creating scheduled email:", {
    recipient: data.recipient,
    scheduledAt: data.scheduledAt,
    userId: data.userId,
    senderId: data.senderId,
  });

  // 1. Create email in PostgreSQL
  const email = await prisma.email.create({
    data: {
      recipient: data.recipient,
      subject: data.subject,
      body: data.body,
      scheduledAt: data.scheduledAt,
      userId: data.userId,
      senderId: data.senderId,
      minimumDelaySeconds:
        data.minimumDelaySeconds ?? 0,
      hourlyLimit:
        data.hourlyLimit ?? 100,
    },
  });

  console.log("Email created in database:", email.id);

  // 2. Index in Elasticsearch
  try {
    await indexEmail(email);

    console.log(
      "Email indexed in Elasticsearch:",
      email.id
    );
  } catch (error) {
    console.error(
      "Elasticsearch indexing failed:",
      error
    );
  }

  // 3. Calculate BullMQ delay
  const delay = Math.max(
    0,
    data.scheduledAt.getTime() - Date.now()
  );

  console.log("Adding email job to BullMQ:", {
    emailId: email.id,
    delay,
    scheduledAt: data.scheduledAt,
  });

  // 4. Add job to BullMQ
  const job = await emailQueue.add(
    "send-email",
    {
      emailId: email.id,
    },
    {
      delay,
      jobId: email.id,
      removeOnComplete: false,
      removeOnFail: false,
    }
  );

  console.log("EMAIL JOB ADDED SUCCESSFULLY:", {
    jobId: job.id,
    emailId: email.id,
    delay,
  });

  return email;
};

interface BulkScheduleEmailData {
  recipients: string[];
  subject: string;
  body: string;
  scheduledAt: Date;
  userId: string;
  senderId: string;
  minimumDelaySeconds?: number;
  hourlyLimit?: number;
}

export const createBulkScheduledEmails = async (
  data: BulkScheduleEmailData
) => {
  const emails = [];

  for (const recipient of data.recipients) {
    const email = await createScheduledEmail({
      recipient,
      subject: data.subject,
      body: data.body,
      scheduledAt: data.scheduledAt,
      userId: data.userId,
      senderId: data.senderId,
      minimumDelaySeconds:
        data.minimumDelaySeconds,
      hourlyLimit: data.hourlyLimit,
    });

    emails.push(email);
  }

  return emails;
};