import { Request, Response } from "express";

import { searchEmails } from "../services/elasticsearch.service";

export const searchEmailController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.query.userId as string;
    const query = req.query.q as string;

    if (!userId || !query) {
      return res.status(400).json({
        message: "userId and q are required",
      });
    }

    const emails = await searchEmails(
      userId,
      query
    );

    return res.status(200).json({
      count: emails.length,
      emails,
    });
  } catch (error) {
    console.error(
      "Elasticsearch search error:",
      error
    );

    return res.status(500).json({
      message: "Failed to search emails",
    });
  }
};