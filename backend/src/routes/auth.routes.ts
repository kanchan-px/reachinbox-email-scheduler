import { Router } from "express";
import { env } from "../config/env";
import passport from "../config/passport";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: `${env.frontendUrl}/?login=failed` }),
  (_req, res) => res.redirect(`${env.frontendUrl}/dashboard`)
);

router.get("/me", requireAuth, (req, res) => {
  const { id, name, email, avatar } = req.user as {
    id: string; name: string; email: string; avatar: string | null;
  };
  res.json({ user: { id, name, email, avatar } });
});

router.post("/logout", (req, res, next) => {
  req.logout((logoutError) => {
    if (logoutError) return next(logoutError);
    req.session.destroy((destroyError) => {
      if (destroyError) return next(destroyError);
      res.clearCookie("connect.sid");
      res.json({ message: "Logged out successfully" });
    });
  });
});

export default router;
