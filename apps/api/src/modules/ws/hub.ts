import type { Server, IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer } from "ws";
import type { LiveBall, AuxEvent } from "@krikbuzz/shared";
import { OrderedRoom, type Peer } from "./ordered-room";
import { getLastSeq, readBallPage } from "./replay.repository";
import { listChat } from "../chat/chat.service";

type Options = {
  allowedOrigins: string[];
  maxClients?: number;
};

const matchIdPattern = /^[A-Za-z0-9_-]{1,64}$/;
const maxBufferedBytes = 1024 * 1024;

export function createMatchHub(server: Server, options: Options) {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  wss.on("error", (error) => console.error("WebSocket server error:", error));
  const rooms = new Map<string, OrderedRoom<LiveBall>>();
  const auxRooms = new Map<string, Set<WebSocket>>();
  const alive = new WeakMap<WebSocket, boolean>();

  function reject(socket: Duplex, status: string) {
    socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  }

  function upgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
    socket.on("error", () => socket.destroy());
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (url.pathname !== "/ws") return reject(socket, "404 Not Found");
      const origin = request.headers.origin;
      // Browser origins must be approved; CLI/test clients may omit Origin.
      if (origin && !options.allowedOrigins.includes(origin))
        return reject(socket, "403 Forbidden");
      const matchId = url.searchParams.get("matchId") ?? "";
      const rawSince = url.searchParams.get("since") ?? "0";
      const since = Number(rawSince);
      if (
        !matchIdPattern.test(matchId) ||
        !/^\d+$/.test(rawSince) ||
        !Number.isSafeInteger(since) ||
        since > 2147483647
      ) {
        return reject(socket, "400 Bad Request");
      }
      if (wss.clients.size >= (options.maxClients ?? 10000)) {
        return reject(socket, "503 Service Unavailable");
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        void connect(ws, matchId, since, url.searchParams.get("events") === "1");
      });
    } catch {
      reject(socket, "400 Bad Request");
    }
  }

  async function connect(ws: WebSocket, matchId: string, since: number, auxiliary: boolean) {
    let room: OrderedRoom<LiveBall> | undefined;
    const peer: Peer = {
      cursor: since,
      ready: false,
      closed: false,
      send(frame) {
        if (
          ws.readyState !== WebSocket.OPEN ||
          ws.bufferedAmount + Buffer.byteLength(frame) > maxBufferedBytes
        ) {
          return false;
        }
        try {
          ws.send(frame, (error) => {
            if (error) ws.terminate();
          });
          return true;
        } catch {
          return false;
        }
      },
      close(code, reason) {
        ws.close(code, reason);
      },
    };

    alive.set(ws, true);
    ws.on("pong", () => alive.set(ws, true));
    ws.on("error", () => ws.terminate());
    ws.on("message", () => ws.close(1008, "Read-only connection"));
    ws.once("close", () => {
      peer.closed = true;
      const targets = auxRooms.get(matchId);
      targets?.delete(ws);
      if (targets?.size === 0) auxRooms.delete(matchId);
      room?.remove(peer);
      if (room && !room.size && rooms.get(matchId) === room) rooms.delete(matchId);
    });

    try {
      const lastSeq = await getLastSeq(matchId);
      if (peer.closed) return;
      if (lastSeq === null) return ws.close(1008, "Match not found");
      if (since > lastSeq) return ws.close(1008, "Cursor ahead of match");
      if (auxiliary) {
        const targets = auxRooms.get(matchId) ?? new Set<WebSocket>();
        targets.add(ws);
        auxRooms.set(matchId, targets);
        const messages = await listChat(matchId);
        for (const message of messages) {
          if (!peer.send(JSON.stringify({ type: "chat", matchId, message }))) {
            peer.close(1013, "Slow connection; reconnect");
            return;
          }
        }
      }
      room = rooms.get(matchId);
      if (!room) {
        room = new OrderedRoom(matchId, readBallPage);
        rooms.set(matchId, room);
      }
      await room.join(peer);
    } catch (error) {
      console.error("WebSocket connection failed", error);
      ws.close(1011, "Replay unavailable; reconnect");
    }
  }

  server.on("upgrade", upgrade);
  const reconcile = setInterval(() => {
    for (const room of rooms.values()) void room.repair();
  }, 400);
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (alive.get(ws) === false) {
        ws.terminate();
        continue;
      }
      alive.set(ws, false);
      if (ws.readyState === WebSocket.OPEN) ws.ping();
    }
  }, 30000);
  reconcile.unref();
  heartbeat.unref();

  return {
    broadcast(ball: LiveBall) {
      rooms.get(ball.matchId)?.broadcast(ball);
    },
    broadcastAux(event: AuxEvent) {
      const frame = JSON.stringify(event);
      for (const ws of auxRooms.get(event.matchId) ?? []) {
        if (ws.readyState !== WebSocket.OPEN) continue;
        if (ws.bufferedAmount + Buffer.byteLength(frame) > maxBufferedBytes) {
          ws.close(1013, "Slow connection");
          continue;
        }
        ws.send(frame, (error) => {
          if (error) ws.terminate();
        });
      }
    },
    async close() {
      server.off("upgrade", upgrade);
      clearInterval(reconcile);
      clearInterval(heartbeat);
      for (const ws of wss.clients) ws.terminate();
      await new Promise<void>((resolve, reject) =>
        wss.close((error) => (error ? reject(error) : resolve())),
      );
      rooms.clear();
    },
  };
}
