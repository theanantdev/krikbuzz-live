"use client";

import { useEffect } from "react";
import { auxEventSchema, liveBallSchema, type AuxEvent, type LiveBall } from "@krikbuzz/shared";

export interface MatchSubscription {
  matchId: string;
  since: number;
}

export function useMatchEvents(
  subscriptions: MatchSubscription[],
  websocketUrl: string,
  onBall: (ball: LiveBall) => void,
  onAux: (event: AuxEvent) => void,
) {
  const subscriptionKey = JSON.stringify(subscriptions);

  useEffect(() => {
    let stopped = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const sockets = new Set<WebSocket>();

    for (const subscription of JSON.parse(subscriptionKey) as MatchSubscription[]) {
      let cursor = subscription.since;
      let retryDelay = 500;
      let socket: WebSocket;

      const connect = () => {
        if (stopped) return;
        const url = new URL(`${websocketUrl}/ws`);
        url.searchParams.set("matchId", subscription.matchId);
        url.searchParams.set("since", String(cursor));
        url.searchParams.set("events", "1");
        socket = new WebSocket(url);
        sockets.add(socket);

        socket.addEventListener("message", (message) => {
          let value: unknown;
          try {
            value = JSON.parse(String(message.data));
          } catch {
            socket.close(1002, "Invalid server message");
            return;
          }

          const ball = liveBallSchema.safeParse(value);
          if (ball.success) {
            if (ball.data.matchId !== subscription.matchId || ball.data.seq <= cursor) return;
            if (ball.data.seq !== cursor + 1) {
              socket.close(1012, "Reconnecting for sequence replay");
              return;
            }
            onBall(ball.data);
            cursor = ball.data.seq;
            retryDelay = 500;
            return;
          }

          const event = auxEventSchema.safeParse(value);
          if (event.success && event.data.matchId === subscription.matchId) {
            onAux(event.data);
            retryDelay = 500;
          } else {
            socket.close(1002, "Invalid server message");
          }
        });

        socket.addEventListener("close", () => {
          sockets.delete(socket);
          if (stopped) return;
          const timer = setTimeout(() => {
            timers.delete(timer);
            connect();
          }, retryDelay);
          timers.add(timer);
          retryDelay = Math.min(retryDelay * 2, 30000);
        });

        socket.addEventListener("error", () => socket.close());
      };

      connect();
    }

    return () => {
      stopped = true;
      for (const timer of timers) clearTimeout(timer);
      for (const socket of sockets) socket.close();
      timers.clear();
      sockets.clear();
    };
  }, [onAux, onBall, subscriptionKey, websocketUrl]);
}
