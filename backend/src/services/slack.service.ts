import { randomBytes } from "crypto";
import { env } from "../config/env";
import prisma from "../config/prisma";
import redis from "../config/redis";
import { HttpError } from "../utils/http-error";

const stateKey = (state: string) => `slack-oauth-state:${state}`;

export const getSlackAuthorizationUrl = async (userId: string) => {
  if (!env.slack.clientId || !env.slack.redirectUri) {
    throw new HttpError(503, "Slack is not configured on the server");
  }
  // The state is random and single-use; the user id stays on the server.
  const state = randomBytes(24).toString("hex");
  await redis.set(stateKey(state), userId, "EX", 600);

  const params = new URLSearchParams({
    client_id: env.slack.clientId,
    scope: "incoming-webhook",
    redirect_uri: env.slack.redirectUri,
    state,
  });
  return `https://slack.com/oauth/v2/authorize?${params}`;
};

export const consumeSlackState = (state: string) => redis.getdel(stateKey(state));

export const exchangeSlackCode = async (code: string, userId: string) => {
  const response = await fetch("https://slack.com/api/oauth.v2.access", {
    method: "POST",
    body: new URLSearchParams({
      client_id: env.slack.clientId,
      client_secret: env.slack.clientSecret,
      code,
      redirect_uri: env.slack.redirectUri,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data: any = await response.json();
  if (!data.ok || !data.incoming_webhook?.url) {
    throw new Error(`Slack OAuth error: ${data.error || "no webhook returned"}`);
  }

  const values = {
    accessToken: data.access_token,
    teamId: data.team?.id,
    teamName: data.team?.name,
    channelId: data.incoming_webhook.channel_id,
    webhookUrl: data.incoming_webhook.url,
  };
  await prisma.slackConnection.upsert({
    where: { userId },
    update: values,
    create: { userId, ...values },
  });
};

export const getSlackStatus = async (userId: string) => {
  const connection = await prisma.slackConnection.findUnique({ where: { userId } });
  return { connected: Boolean(connection), teamName: connection?.teamName ?? null };
};

export const disconnectSlack = (userId: string) =>
  prisma.slackConnection.deleteMany({ where: { userId } });

/** Returns true only if Slack actually accepted the message. Never throws. */
export const sendSlackNotification = async (userId: string, text: string): Promise<boolean> => {
  try {
    const connection = await prisma.slackConnection.findUnique({ where: { userId } });
    if (!connection?.webhookUrl) return false;

    const response = await fetch(connection.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(5000),
    });

    // 404/410 mean the webhook was revoked inside Slack: show as disconnected.
    if (response.status === 404 || response.status === 410) await disconnectSlack(userId);
    return response.ok;
  } catch (error) {
    console.error("Slack notification failed:", (error as Error).message);
    return false;
  }
};
