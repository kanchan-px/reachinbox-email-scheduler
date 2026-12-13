import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

import { env } from "./env";
import prisma from "./prisma";
import { ensureDefaultSender } from "../services/sender.service";

passport.use(
  new GoogleStrategy(
    {
      clientID: env.google.clientId,
      clientSecret: env.google.clientSecret,
      callbackURL: env.google.callbackUrl,
      // Random value round-tripped through Google to block login CSRF.
      state: true,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error("Google account email not available"));

        const data = {
          email,
          name: profile.displayName || "Google User",
          avatar: profile.photos?.[0]?.value ?? null,
        };

        const user = await prisma.user.upsert({
          where: { googleId: profile.id },
          update: data,
          create: { googleId: profile.id, ...data },
        });

        // A sender problem must not stop someone from logging in.
        await ensureDefaultSender(user.id).catch((error) =>
          console.error("Could not create a default sender:", error.message)
        );

        return done(null, user);
      } catch (error) {
        return done(error as Error);
      }
    }
  )
);

passport.serializeUser((user, done) => done(null, (user as { id: string }).id));

passport.deserializeUser(async (id: string, done) => {
  try {
    done(null, await prisma.user.findUnique({ where: { id } }));
  } catch (error) {
    done(error);
  }
});

export default passport;
