import { randomUUID } from "node:crypto";
import { liveBallSchema, auxEventSchema, type AuxEvent, type LiveBall } from "@krikbuzz/shared";
import { redisClient } from "../../config/redis.config";

export async function createBallBus(
  channel: string,
  onBall: (event: LiveBall) => void,
  onAux: (event: AuxEvent) => void,
) {
  // A subscribed Redis connection cannot also be used for general commands.
  // Never queue stale publications while Redis is disconnected: PG repairs them.
  if (!redisClient.isReady) throw new Error("Redis publisher is not connected");

  const instance = randomUUID();
  const publisher = redisClient;
  const subscriber = publisher.duplicate();
  subscriber.on("error", (error) => console.error("Redis subscriber:", error.message));

  const disconnect = async () => {
    if (subscriber.isOpen) await subscriber.disconnect();
  };

  let timeout: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      (async () => {
        await subscriber.connect();
        await subscriber.subscribe(channel, (raw) => {
          try {
            const result = liveBallSchema.safeParse(JSON.parse(raw));
            if (result.success) onBall(result.data);
            else console.error("Invalid Redis ball message");
          } catch {
            console.error("Malformed Redis ball message");
          }
        });
        await subscriber.subscribe(channel + ":aux", (raw) => {
          try {
            const value = JSON.parse(raw);
            if (value.instance === instance) return;
            const parsed = auxEventSchema.safeParse(value.event);
            if (parsed.success) onAux(parsed.data);
          } catch {
            console.error("Invalid auxiliary event");
          }
        });
      })(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Redis startup timeout")), 10000);
      }),
    ]);
  } catch (error) {
    await disconnect();
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  return {
    async publish(ball: LiveBall) {
      await publisher.publish(channel, JSON.stringify(ball));
    },
    async publishAux(event: AuxEvent) {
      await publisher.publish(channel + ":aux", JSON.stringify({ instance, event }));
    },
    close: disconnect,
  };
}
