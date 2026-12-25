import { createServer } from "node:http";
import { createApp } from "./app";
import { env } from "./config/env.config";
import { connectDB, disconnectDB } from "./config/postgresdb.config";
import { connectRateLimiter } from "./middleware/rateLimit";
import { startMatchScheduler } from "./modules/matches/match.scheduler";
import { startRealtime } from "./modules/ws/realtime";
import { startAiWorker } from "./modules/ai/worker";
async function main() {
  await connectDB();
  const server = createServer(createApp());
  const closeLimiter = await connectRateLimiter();
  const closeAi = startAiWorker();
  const closeRealtime = await startRealtime(server, {
    allowedOrigins: env.ALLOWED_ORIGINS,
  });
  const closeScheduler: () => Promise<void> = await startMatchScheduler();

  server.listen(env.PORT, "0.0.0.0", () => console.log(`API listening on port ${env.PORT}`));
  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 15000);
    timeout.unref();
    const httpClosed = new Promise<void>((resolve) => server.close(() => resolve()));
    await Promise.allSettled([closeScheduler(), closeRealtime(), closeAi()]);

    await httpClosed;
    await disconnectDB();
    await closeLimiter();
    clearTimeout(timeout);
  }
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}
main().catch((error) => {
  console.error("Startup failed", error);
  process.exit(1);
});
