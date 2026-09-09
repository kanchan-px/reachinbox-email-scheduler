import prisma from "../config/prisma";

export const getSlackAuthorizationUrl = (state: string) => {
  const clientId = process.env.SLACK_CLIENT_ID;

  const redirectUri = encodeURIComponent(
    process.env.SLACK_REDIRECT_URI!
  );

  const scopes = encodeURIComponent(
    "chat:write,incoming-webhook"
  );

  return (
    `https://slack.com/oauth/v2/authorize` +
    `?client_id=${clientId}` +
    `&scope=${scopes}` +
    `&redirect_uri=${redirectUri}` +
    `&state=${state}`
  );
};

export const exchangeSlackCode = async (
  code: string,
  userId: string
) => {
  const redirectUri =
    process.env.SLACK_REDIRECT_URI;

  console.log("Slack OAuth token exchange:", {
    userId,
    redirectUri,
    hasClientId:
      !!process.env.SLACK_CLIENT_ID,
    hasClientSecret:
      !!process.env.SLACK_CLIENT_SECRET,
    codeReceived: !!code,
  });

  const response = await fetch(
    "https://slack.com/api/oauth.v2.access",
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded",
      },

      body: new URLSearchParams({
        client_id:
          process.env.SLACK_CLIENT_ID!,
        client_secret:
          process.env.SLACK_CLIENT_SECRET!,
        code,
        redirect_uri: redirectUri!,
      }),
    }
  );

  const data = await response.json();

  console.log("Slack OAuth response:", {
    ok: data.ok,
    error: data.error,
    team: data.team?.name,
    hasAccessToken: !!data.access_token,
    hasWebhook:
      !!data.incoming_webhook?.url,
  });

  if (!data.ok) {
    throw new Error(
      `Slack OAuth error: ${
        data.error || "Unknown Slack error"
      }`
    );
  }

  await prisma.slackConnection.upsert({
    where: {
      userId,
    },

    update: {
      accessToken: data.access_token,
      teamId: data.team?.id,
      teamName: data.team?.name,
      channelId:
        data.incoming_webhook?.channel_id,
      webhookUrl:
        data.incoming_webhook?.url,
    },

    create: {
      userId,
      accessToken: data.access_token,
      teamId: data.team?.id,
      teamName: data.team?.name,
      channelId:
        data.incoming_webhook?.channel_id,
      webhookUrl:
        data.incoming_webhook?.url,
    },
  });

  return data;
};

export const sendSlackNotification = async (
  userId: string,
  message: string
) => {
  const connection = await prisma.slackConnection.findUnique({
    where: {
      userId,
    },
  });

  if (!connection) {
    console.log(
      `Slack is not connected for user ${userId}`
    );
    return;
  }

  if (!connection.webhookUrl) {
    console.log(
      `Slack webhook is not configured for user ${userId}`
    );
    return;
  }

  try {
    const response = await fetch(
      connection.webhookUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: message,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Slack webhook failed: ${response.status}`
      );
    }

    console.log("Slack notification sent successfully");
  } catch (error) {
    console.error(
      "Failed to send Slack notification:",
      error
    );
  }
};