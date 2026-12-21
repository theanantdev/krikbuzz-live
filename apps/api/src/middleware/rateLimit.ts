import { randomUUID } from "node:crypto";
import { ApiError } from "../lib/response";
import { connectRedis, disconnectRedis, redisClient } from "../config/redis.config";

export async function connectRateLimiter() {
  await connectRedis();
  return async () => {
    await disconnectRedis();
  };
}
const slide = `
local time=redis.call('TIME')
local now=tonumber(time[1])*1000+math.floor(tonumber(time[2])/1000)
redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',now-tonumber(ARGV[1]))
if redis.call('ZCARD',KEYS[1])>=tonumber(ARGV[2]) then return 0 end
redis.call('ZADD',KEYS[1],now,ARGV[3])
redis.call('PEXPIRE',KEYS[1],ARGV[1])
return 1
`;
export async function takeSlot(key: string, windowMs = 10000, max = 5) {
  let allowed: unknown;
  try {
    allowed = await redisClient.eval(slide, {
      keys: [`krikbuzz:limit:${key}`],
      arguments: [String(windowMs), String(max), randomUUID()],
    });
  } catch {
    throw new ApiError(503, "RATE_LIMIT_UNAVAILABLE", "Try again shortly");
  }
  if (allowed !== 1) throw new ApiError(429, "RATE_LIMIT", "Too many requests. Try again shortly.");
}
