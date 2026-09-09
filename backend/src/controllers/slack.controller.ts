import { Request, Response } from "express";

import {
  getSlackAuthorizationUrl,
  exchangeSlackCode,
} from "../services/slack.service";

export const startSlackOAuth = (
  req: Request,
  res: Response
) => {
  const userId = req.query.userId as string;

  if (!userId) {
    return res.status(400).json({
      message: "userId is required",
    });
  }

  const state = userId;

  const url =
    getSlackAuthorizationUrl(state);

  return res.redirect(url);
};


export const slackOAuthCallback = async (
  req: Request,
  res: Response
) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).json({
        message: "Missing Slack OAuth parameters",
      });
    }

    await exchangeSlackCode(
      code as string,
      state as string
    );

    return res.json({
      message:
        "Slack connected successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Slack OAuth failed",
    });
  }
};