import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
import { HttpError } from "../utils/http-error";

export const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.isAuthenticated()) throw new HttpError(401, "Authentication required");
  next();
};

/** The only trusted source of "who is calling". Never read a userId from the request. */
export const currentUserId = (req: Request): string => (req.user as { id: string }).id;

/** Restricts Bull Board to ADMIN_EMAILS when that variable is set. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  const email = (req.user as { email: string }).email.toLowerCase();
  if (env.adminEmails.length && !env.adminEmails.includes(email)) {
    throw new HttpError(403, "Admin access required");
  }
  next();
};
