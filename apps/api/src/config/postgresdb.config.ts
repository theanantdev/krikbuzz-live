import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import { env } from "./env.config";
export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", () => {
  console.error("Unexpected PostgreSQL connection error");
});

export const db = drizzle({ client: pool });

export async function connectDB() {
  await pool.query("SELECT 1");
  console.log("PostgreSQL connected successfully");
}

export async function disconnectDB() {
  await pool.end();
  console.log("PostgreSQL disconnected successfully");
}
