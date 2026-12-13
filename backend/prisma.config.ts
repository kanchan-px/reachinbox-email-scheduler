import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // The fallback lets `prisma generate` run before .env exists.
    url: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/reachinbox",
  },
});
