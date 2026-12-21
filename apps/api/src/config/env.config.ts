import { config } from "dotenv";
import { z } from "zod";
config();
export const env = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(8080),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url(),
    ALLOWED_ORIGINS: z.string().transform((val) => val.split(",")),
  })
  .parse(process.env);
