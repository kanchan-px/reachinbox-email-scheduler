import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

import prisma from "./prisma";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: process.env.GOOGLE_CALLBACK_URL!,
    },

    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const googleId = profile.id;

        const email = profile.emails?.[0]?.value;

        if (!email) {
          return done(
            new Error("Google account email not available")
          );
        }

        const name = profile.displayName || "Google User";

        const avatar = profile.photos?.[0]?.value || null;

        const user = await prisma.user.upsert({
          where: {
            googleId,
          },

          update: {
            name,
            email,
            avatar,
          },

          create: {
            googleId,
            name,
            email,
            avatar,
          },
        });

        // Create sender automatically if it doesn't exist
        await prisma.sender.upsert({
          where: {
            userId_email: {
              userId: user.id,
              email: process.env.SMTP_USER!,
            },
          },

          update: {
            smtpUser: process.env.SMTP_USER!,
            smtpPass: process.env.SMTP_PASS!,
          },

          create: {
            email: process.env.SMTP_USER!,
            smtpUser: process.env.SMTP_USER!,
            smtpPass: process.env.SMTP_PASS!,
            userId: user.id,
          },
        });

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id,
      },
    });

    done(null, user);
  } catch (error) {
    done(error);
  }
});

export default passport;