import { Request, Response } from "express";
import {
  createScheduledEmail,
} from "../services/email.service";
import prisma from "../config/prisma";

export const scheduleEmail = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      recipient,
      subject,
      body,
      scheduledAt,
      userId,
      senderId,
      minimumDelaySeconds,
      hourlyLimit,
    } = req.body;

    if (
      !recipient ||
      !subject ||
      !body ||
      !scheduledAt ||
      !userId ||
      !senderId
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const email = await createScheduledEmail({
      recipient,
      subject,
      body,
      scheduledAt: new Date(scheduledAt),
      userId,
      senderId,
      minimumDelaySeconds,
      hourlyLimit,
    });

    return res.status(201).json({
      message: "Email scheduled successfully",
      email,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to schedule email",
    });
  }
};

export const getScheduledEmails = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.params.userId as string;

    const emails = await prisma.email.findMany({
      where: {
        userId,
        status: "SCHEDULED",
      },
      orderBy: {
        scheduledAt: "asc",
      },
    });

    return res.status(200).json({
      count: emails.length,
      emails,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to fetch scheduled emails",
    });
  }
};

// GET /api/emails/scheduled/:userId
export const getSentEmails = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.params.userId as string;

    const emails = await prisma.email.findMany({
      where: {
        userId,
        status: {
          in: ["SENT", "FAILED"],
        },
      },
      orderBy: {
        sentAt: "desc",
      },
    });

    return res.status(200).json({
      count: emails.length,
      emails,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to fetch sent emails",
    });
  }
};

export const getEmailById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id as string;

    const email = await prisma.email.findUnique({
      where: {
        id,
      },
    });

    if (!email) {
      return res.status(404).json({
        message: "Email not found",
      });
    }

    return res.status(200).json({
      email,
    });
  } catch (error) {
    console.error(
      "Failed to fetch email:",
      error
    );

    return res.status(500).json({
      message: "Failed to fetch email",
    });
  }
};