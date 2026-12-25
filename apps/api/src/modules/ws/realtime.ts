import type { Server } from "node:http";
import { matchEvents, type ballEvent } from "../../modules/matches/match.service";
import { createMatchHub } from "./hub";
import { onAux, publishAux } from "./aux-events";
import { serializeBall } from "./replay.repository";
import { leaderboard } from "../predictions/prediction.service";
import { createBallBus } from "../redis/redis";

export async function startRealtime(
  server: Server,
  options: {
    allowedOrigins: string[];
    channel?: string;
  },
) {
  const hub = createMatchHub(server, options);
  let bus: Awaited<ReturnType<typeof createBallBus>>;
  try {
    bus = await createBallBus(
      options.channel ?? "krikbuzz:balls:v1",
      hub.broadcast,
      hub.broadcastAux,
    );
  } catch (error) {
    await hub.close();
    throw error;
  }

  const onBall = (event: ReturnType<typeof ballEvent>) => {
    const ball = serializeBall(event);
    // Immediate local delivery; Redis sends to other instances.
    // Receiving our own Redis publication is harmless due to seq deduplication.
    hub.broadcast(ball);
    void bus.publish(ball).catch((error) => console.error("Redis ball publish failed:", error));
    if (ball.endsOver || ball.inningsEnded)
      void leaderboard(ball.matchId)
        .then((rows) =>
          publishAux({ type: "leaderboard", matchId: ball.matchId, leaderboard: rows }),
        )
        .catch((e) => console.error("Leaderboard update", e));
  };
  matchEvents.on("ball", onBall);
  const stopAux = onAux((event) => {
    hub.broadcastAux(event);
    void bus.publishAux(event).catch((e) => console.error("Aux publish", e));
  });

  return async () => {
    matchEvents.off("ball", onBall);
    stopAux();
    try {
      await hub.close();
    } finally {
      await bus.close();
    }
  };
}
