import { Request, Response } from "express";
import { z } from "zod";
import { currentUserId } from "../middleware/auth.middleware";
import { createSender, listSenders } from "../services/sender.service";

const senderSchema = z.object({
  email: z.string().email().optional(),
  smtpHost: z.string().min(1).optional(),
  smtpPort: z.coerce.number().int().min(1).max(65535).optional(),
  smtpUser: z.string().min(1).optional(),
  smtpPass: z.string().min(1).optional(),
});

export const getSenders = async (req: Request, res: Response) => {
  res.json({ senders: await listSenders(currentUserId(req)) });
};

export const addSender = async (req: Request, res: Response) => {
  const input = senderSchema.parse(req.body ?? {});
  res.status(201).json({ sender: await createSender(currentUserId(req), input) });
};
