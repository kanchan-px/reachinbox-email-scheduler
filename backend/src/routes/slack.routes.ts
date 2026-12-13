import { Router } from "express";
import {
  slackDisconnect,
  slackOAuthCallback,
  slackStatus,
  startSlackOAuth,
} from "../controllers/slack.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();
router.get("/oauth", requireAuth, startSlackOAuth);
router.get("/oauth/callback", slackOAuthCallback); // protected by the single-use state
router.get("/status", requireAuth, slackStatus);
router.delete("/", requireAuth, slackDisconnect);

export default router;
