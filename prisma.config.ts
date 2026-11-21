import "dotenv/config";
import { defineConfig, env } from "prisma/config";

import { verifiedDatabaseUrl } from "./src/lib/database-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: verifiedDatabaseUrl(env("DIRECT_URL")),
  },
});
