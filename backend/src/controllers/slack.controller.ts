import { Request, Response } from "express";
import { env } from "../config/env";
import { currentUserId } from "../middleware/auth.middleware";
import {
  consumeSlackState,
  disconnectSlack,
  exchangeSlackCode,
  getSlackAuthorizationUrl,
  getSlackStatus,
} from "../services/slack.service";

export const startSlackOAuth = async (req: Request, res: Response) => {
  res.redirect(await getSlackAuthorizationUrl(currentUserId(req)));
};

export const slackOAuthCallback = async (req: Request, res: Response) => {
  const done = (result: "success" | "failed") =>
    res.redirect(`${env.frontendUrl}/dashboard?slack=${result}`);

  try {
    const { code, state } = req.query;
    if (typeof code !== "string" || typeof state !== "string") return done("failed");

    const userId = await consumeSlackState(state);
    // If this browser is logged in, it must be the user who started the flow.
    // (The cookie can be absent when Slack redirects to a separate HTTPS tunnel.)
    if (!userId || (req.user && currentUserId(req) !== userId)) return done("failed");

    await exchangeSlackCode(code, userId);
    return done("success");
  } catch (error) {
    console.error("Slack OAuth callback failed:", (error as Error).message);
    return done("failed");
  }
};

export const slackStatus = async (req: Request, res: Response) => {
  res.json(await getSlackStatus(currentUserId(req)));
};

export const slackDisconnect = async (req: Request, res: Response) => {
  await disconnectSlack(currentUserId(req));
  res.json({ connected: false });
};
