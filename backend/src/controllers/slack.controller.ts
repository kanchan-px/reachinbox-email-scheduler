import { Request, Response } from "express";

import {
  getSlackAuthorizationUrl,
  exchangeSlackCode,
} from "../services/slack.service";

export const startSlackOAuth = (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.query.userId as string;

    if (!userId) {
      return res.status(400).json({
        message: "userId is required",
      });
    }

    const state = userId;

    const url = getSlackAuthorizationUrl(state);

    console.log("Starting Slack OAuth");
    console.log("User ID:", userId);
    console.log(
      "Slack redirect URI:",
      process.env.SLACK_REDIRECT_URI
    );

    return res.redirect(url);
  } catch (error) {
    console.error(
      "Failed to start Slack OAuth:",
      error
    );

    return res.status(500).json({
      message: "Unable to start Slack OAuth",
    });
  }
};

export const slackOAuthCallback = async (
  req: Request,
  res: Response
) => {
  try {
    const { code, state, error } = req.query;

    console.log("Slack OAuth callback received");

    if (error) {
      console.error(
        "Slack returned OAuth error:",
        error
      );

      return res.redirect(
        `${process.env.FRONTEND_URL}/dashboard?slack=failed`
      );
    }

    if (!code || !state) {
      console.error(
        "Missing Slack OAuth parameters:",
        {
          code: !!code,
          state: !!state,
        }
      );

      return res.redirect(
        `${process.env.FRONTEND_URL}/dashboard?slack=failed`
      );
    }

    console.log("Exchanging Slack OAuth code...");

    await exchangeSlackCode(
      code as string,
      state as string
    );

    console.log(
      "Slack connected successfully"
    );

    return res.redirect(
      `${process.env.FRONTEND_URL}/dashboard?slack=success`
    );
  } catch (error) {
    console.error(
      "SLACK OAUTH CALLBACK ERROR:",
      error
    );

    return res.redirect(
      `${process.env.FRONTEND_URL}/dashboard?slack=failed`
    );
  }
};