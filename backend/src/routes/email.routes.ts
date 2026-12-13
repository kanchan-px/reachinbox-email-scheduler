import { Router } from "express";
import multer from "multer";
import {
  getCounts,
  getEmailById,
  getScheduledEmails,
  getSentEmails,
  scheduleEmail,
  searchEmail,
} from "../controllers/email.controller";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();
router.post("/schedule", upload.single("file"), scheduleEmail);
router.get("/scheduled", getScheduledEmails);
router.get("/sent", getSentEmails);
router.get("/counts", getCounts);
router.get("/search", searchEmail);
router.get("/:id", getEmailById); // keep last: it matches anything

export default router;
