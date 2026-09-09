import { Router } from "express";

import {
  searchEmailController,
} from "../controllers/search.controller";

const router = Router();

router.get(
  "/emails",
  searchEmailController
);

export default router;