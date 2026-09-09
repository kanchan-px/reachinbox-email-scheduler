import { Router } from "express";
import passport from "../config/passport";

const router = Router();

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/api/auth/login-failed",
  }),
  (_req, res) => {
    res.redirect(
      `${process.env.FRONTEND_URL}/dashboard`
    );
  }
);

router.get(
  "/login-failed",
  (_req, res) => {
    res.status(401).json({
      message: "Google authentication failed",
    });
  }
);

router.get(
  "/me",
  (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({
        message: "Not authenticated",
      });
    }

    return res.json({
      user: req.user,
    });
  }
);

router.post(
  "/logout",
  (req, res, next) => {
    req.logout((error) => {
      if (error) {
        return next(error);
      }

      req.session.destroy((error) => {
        if (error) {
          return next(error);
        }

        res.clearCookie("connect.sid");

        return res.json({
          message: "Logged out successfully",
        });
      });
    });
  }
);

export default router;