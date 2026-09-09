import { Router } from "express";
import multer from "multer";

import {
  uploadAndScheduleRecipients,
} from "../controllers/recipient.controller";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

router.post(
  "/upload-and-schedule",
  upload.single("file"),
  uploadAndScheduleRecipients
);

export default router;