import { Router } from "express";
import { addSender, getSenders } from "../controllers/sender.controller";

const router = Router();
router.get("/", getSenders);
router.post("/", addSender);

export default router;
