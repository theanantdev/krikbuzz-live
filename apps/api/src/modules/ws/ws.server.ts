import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer } from "ws";
import { env } from "../../config/env.config";
import { matchEvents, type ballEvent } from "../matches/match.service";

const matchIdPattern = /^[a-zA-Z0-9-]{1,64}$/;

function rejectUpgrade(socket: Duplex, status: number, message: string) {
  socket.write(
    `HTTP/1.1 ${status} ${message}\r\n` +
      "Connection: close\r\n" +
      "Content-Type: text/plain\r\n" +
      "\r\n" +
      `${message}\n`,
  );
  socket.destroy();
}

export function attachMatchWebSocket(server: Server): () => Promise<void> {
  const webSocketServer = new WebSocketServer({ noServer: true });
  const clients = new Map<WebSocket, string>();

  const onUpgrade = (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== "/ws") {
      rejectUpgrade(socket, 404, "Not Found");
      return;
    }

    const origin = request.headers.origin;
    if (origin && !env.ALLOWED_ORIGINS.includes(origin)) {
      rejectUpgrade(socket, 403, "Forbidden");
      return;
    }

    const matchId = url.searchParams.get("matchId");
    if (!matchId || !matchIdPattern.test(matchId)) {
      rejectUpgrade(socket, 400, "Bad Request");
      return;
    }

    webSocketServer.handleUpgrade(request, socket, head, (client) => {
      clients.set(client, matchId);
      client.on("close", () => clients.delete(client));
      client.on("error", (error) => console.error("Match WebSocket client error", error));
      webSocketServer.emit("connection", client, request);
    });
  };

  const onBall = (event: ReturnType<typeof ballEvent>) => {
    const payload = JSON.stringify(event);
    for (const [client, matchId] of clients) {
      if (matchId !== event.matchId || client.readyState !== WebSocket.OPEN) continue;
      client.send(payload, (error) => {
        if (error) {
          console.error("Match WebSocket delivery failed", error);
          client.terminate();
        }
      });
    }
  };

  server.on("upgrade", onUpgrade);
  matchEvents.on("ball", onBall);

  return () =>
    new Promise<void>((resolve) => {
      server.off("upgrade", onUpgrade);
      matchEvents.off("ball", onBall);

      const terminateTimer = setTimeout(() => {
        for (const client of webSocketServer.clients) client.terminate();
      }, 3000);
      terminateTimer.unref();

      webSocketServer.close(() => {
        clearTimeout(terminateTimer);
        resolve();
      });
      for (const client of webSocketServer.clients) {
        client.close(1001, "Server shutting down");
      }
    });
}
