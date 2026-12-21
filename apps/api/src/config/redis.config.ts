import { createClient } from "redis";
import { env } from "./env.config";

export const redisClient = createClient({
  url: env.REDIS_URL,
  disableOfflineQueue: true,
  socket: { connectTimeout: 5000 },
});

redisClient.on("error", (err) => console.error("Redis Client Error:", err));

export async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log(" Connected to Redis");
  }
}

export async function disconnectRedis() {
  if (redisClient.isOpen) {
    await redisClient.quit();
    console.log(" Disconnected from Redis");
  }
}
