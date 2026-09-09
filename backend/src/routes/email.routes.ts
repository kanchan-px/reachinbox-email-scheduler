import { Router } from "express";

import {
  scheduleEmail,
  getScheduledEmails,
  getSentEmails,
  getEmailById,
} from "../controllers/email.controller";

const router = Router();

router.post(
  "/schedule",
  scheduleEmail
);

router.get(
  "/scheduled/:userId",
  getScheduledEmails
);

router.get(
  "/sent/:userId",
  getSentEmails
);

router.get("/:id", getEmailById);

export default router;