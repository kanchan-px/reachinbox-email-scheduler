import { Router } from "express";

import {
  startSlackOAuth,
  slackOAuthCallback,
} from "../controllers/slack.controller";

const router = Router();

router.get(
  "/oauth",
  startSlackOAuth
);

router.get(
  "/oauth/callback",
  slackOAuthCallback
);

export default router;