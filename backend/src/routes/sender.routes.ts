import { Router } from "express";
import { getMySender } from "../controllers/sender.controller";

const router = Router();

router.get("/:userId", getMySender);

export default router;