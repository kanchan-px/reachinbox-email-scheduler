import express from "express";
import session from "express-session";
import cors from "cors";

import { env } from "./config/env";
import passport from "./config/passport";
import bullBoard from "./config/bull-board";
import { RedisSessionStore } from "./config/session-store";
import { requireAdmin, requireAuth } from "./middleware/auth.middleware";
import { errorHandler } from "./middleware/error.middleware";
import { checkOrigin } from "./middleware/security.middleware";
import authRoutes from "./routes/auth.routes";
import emailRoutes from "./routes/email.routes";
import senderRoutes from "./routes/sender.routes";
import slackRoutes from "./routes/slack.routes";

const app = express();
if (env.isProduction) app.set("trust proxy", 1);

app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(
  session({
    store: new RedisSessionStore(),
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: env.isProduction ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);
app.use(passport.initialize());
app.use(passport.session());

app.get("/", (_req, res) => {
  res.json({ message: "ReachInbox Email Scheduler API" });
});

// Bull Board handles its own requests, so it sits before the origin check.
app.use("/admin/queues", requireAuth, requireAdmin, bullBoard.getRouter());

app.use(checkOrigin);
app.use(express.json({ limit: "1mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/slack", slackRoutes);
app.use("/api/emails", requireAuth, emailRoutes);
app.use("/api/senders", requireAuth, senderRoutes);

app.use(errorHandler);

export default app;
