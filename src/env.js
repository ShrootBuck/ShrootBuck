import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]),
    SECRET: z.string(),
    SLEEP_EXPORT_TOKEN: z.string().min(32).optional(),
    SLEEP_LOCAL_FIXTURE: z.enum(["1"]).optional(),
    DATABASE_URL: z.string(),
    DIRECT_URL: z.string(),
  },

  client: {
    // Add client-side environment variables here
  },

  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    SECRET: process.env.SECRET,
    SLEEP_EXPORT_TOKEN: process.env.SLEEP_EXPORT_TOKEN,
    SLEEP_LOCAL_FIXTURE: process.env.SLEEP_LOCAL_FIXTURE,
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
