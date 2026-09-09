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

  try {
  await indexEmail(email);
} catch (error) {
  console.error(
    "Elasticsearch indexing failed:",
    error
  );
}

  const delay = Math.max(
    0,
    data.scheduledAt.getTime() - Date.now()
  );

  await emailQueue.add(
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
      minimumDelaySeconds: data.minimumDelaySeconds,
      hourlyLimit: data.hourlyLimit,
    });

    emails.push(email);
  }

  return emails;
};
