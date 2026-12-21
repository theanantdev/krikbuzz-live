import { defineConfig } from "drizzle-kit";
import { z } from "zod";
import { env } from "./src/config/env.config.ts";
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/config/schema.ts",
  out: "./drizzle/migrations",

  dbCredentials: {
    url: z.string().url().parse(env.DATABASE_URL),
  },
});
