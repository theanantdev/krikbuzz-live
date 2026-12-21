import { createServer } from "http";

import { createApp } from "./app";
import { env } from "./config/env.config";

const server = createServer(createApp());

server.listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`));

let shutdownPromise: Promise<void> | undefined;

async function shutdown(signal: NodeJS.Signals) {
  if (shutdownPromise) return shutdownPromise;

  console.log(`Received ${signal}; shutting down`);
  const serverClosed = new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

  shutdownPromise = (async () => {
    try {
      await serverClosed;
    } finally {
      console.log("Shutdown complete");
    }
  })();

  return shutdownPromise;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void shutdown(signal).catch((error) => {
      console.error("API shutdown failed:", error);
      process.exitCode = 1;
    });
  });
}
