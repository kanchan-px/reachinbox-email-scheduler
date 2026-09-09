import { Request, Response } from "express";

import { parseRecipients } from "../services/recipient.service";
import { createBulkScheduledEmails } from "../services/email.service";

export const uploadAndScheduleRecipients = async (
  req: Request,
  res: Response
) => {
  try {
    // 1. Check CSV file
    if (!req.file) {
      return res.status(400).json({
        message: "CSV file is required",
      });
    }

    // 2. Read CSV
    const content = req.file.buffer.toString("utf-8");

    // 3. Extract valid email addresses
    const recipients = parseRecipients(content);

    if (recipients.length === 0) {
      return res.status(400).json({
        message: "No valid email addresses found",
      });
    }

    // 4. Get scheduling data
    const {
      subject,
      body,
      scheduledAt,
      userId,
      senderId,
      minimumDelaySeconds,
      hourlyLimit,
    } = req.body;

    // 5. Validate required fields
    if (
      !subject ||
      !body ||
      !scheduledAt ||
      !userId ||
      !senderId
    ) {
      return res.status(400).json({
        message: "Invalid scheduling data",
      });
    }

    // 6. Schedule one BullMQ job for every recipient
    const emails = await createBulkScheduledEmails({
      recipients,
      subject,
      body,
      scheduledAt: new Date(scheduledAt),
      userId,
      senderId,
      minimumDelaySeconds: Number(minimumDelaySeconds) || 0,
      hourlyLimit: Number(hourlyLimit) || 100,
    });

    // 7. Response
    return res.status(201).json({
      message: "CSV uploaded and emails scheduled successfully",
      count: emails.length,
      recipients,
      emails,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to upload and schedule emails",
    });
  }
};