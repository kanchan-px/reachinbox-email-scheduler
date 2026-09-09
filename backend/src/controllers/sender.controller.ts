import { Request, Response } from "express";
import prisma from "../config/prisma";

export const getMySender = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.params.userId as string;

    const sender = await prisma.sender.findFirst({
      where: {
        userId,
      },
    });

    if (!sender) {
      return res.status(404).json({
        message: "Sender not found",
      });
    }

    return res.status(200).json({
      sender: {
        id: sender.id,
        email: sender.email,
      },
    });
  } catch (error) {
    console.error("Failed to fetch sender:", error);

    return res.status(500).json({
      message: "Failed to fetch sender",
    });
  }
};