import { createServer } from "node:http";
import { createApp } from "./app";
import { env } from "./config/env.config";
import { pool } from "./config/postgresdb.config";
async function main() {
  await pool.query("select 1");
  const server = createServer(createApp());
  server.listen(env.PORT, "0.0.0.0", () => console.log(`API listening on port ${env.PORT}`));
  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 15000);
    timeout.unref();
    const httpClosed = new Promise<void>((resolve) => server.close(() => resolve()));

    await httpClosed;
    await pool.end();
    clearTimeout(timeout);
  }
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}
main().catch((error) => {
  console.error("Startup failed", error);
  process.exit(1);
});
