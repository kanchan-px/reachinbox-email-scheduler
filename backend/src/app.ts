import express from "express";
import session from "express-session";
import passport from "./config/passport";
import cors from "cors";

import emailRoutes from "./routes/email.routes";
import recipientRoutes from "./routes/recipient.routes";
import slackRoutes from "./routes/slack.routes";
import searchRoutes from "./routes/search.routes";
import authRoutes from "./routes/auth.routes";

import bullBoard from "./config/bull-board";
import senderRoutes from "./routes/sender.routes";
import { requireAuth } from "./middleware/auth.middleware";

const app = express();
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "http://localhost:5173",
    credentials: true,
  })
);

app.use(
  session({
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite:
    process.env.NODE_ENV === "production"
      ? "none"
      : "lax",
  maxAge: 24 * 60 * 60 * 1000,
},
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "ReachInbox Email Scheduler API",
  });
});

app.use(
  "/api/emails",
  requireAuth,
  emailRoutes
);

app.use(
  "/api/recipients",
  requireAuth,
  recipientRoutes
);

app.use(
  "/api/senders",
  requireAuth,
  senderRoutes
);

app.use(
  "/api/search",
  requireAuth,
  searchRoutes
);

app.use("/admin/queues", bullBoard.getRouter());
app.use("/api/auth", authRoutes);
app.use("/api/slack", slackRoutes);
export default app;