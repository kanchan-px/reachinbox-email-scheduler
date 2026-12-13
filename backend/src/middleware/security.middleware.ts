import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
import { HttpError } from "../utils/http-error";

// Production cookies are SameSite=None, so reject state-changing requests
// sent by any website other than our own frontend (CSRF protection).
export const checkOrigin = (req: Request, _res: Response, next: NextFunction) => {
  const origin = req.get("origin");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && origin && origin !== env.frontendUrl) {
    throw new HttpError(403, "Origin not allowed");
  }
  next();
};
