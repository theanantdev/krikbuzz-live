import assert from "node:assert/strict";
import { test } from "node:test";
import { OrderedRoom } from "../src/modules/ws/ordered-room";

type Event = { matchId: string; seq: number };

function createPeer(cursor: number, frames: Event[]) {
  return {
    cursor,
    ready: false,
    closed: false,
    send(frame: string) {
      frames.push(JSON.parse(frame) as Event);
      return true;
    },
    close() {},
  };
}

test("reconnect replays every committed event after the client's cursor", async () => {
  const stored = Array.from({ length: 5 }, (_, index) => ({
    matchId: "demo",
    seq: index + 1,
  }));
  const frames: Event[] = [];
  const room = new OrderedRoom<Event>("demo", async (_matchId, since, limit) =>
    stored.filter((event) => event.seq > since).slice(0, limit),
  );
  const peer = createPeer(2, frames);

  await room.join(peer);
  stored.push({ matchId: "demo", seq: 6 });
  room.broadcast(stored[5]!);

  assert.deepEqual(
    frames.map((event) => event.seq),
    [3, 4, 5, 6],
  );
  assert.equal(peer.cursor, 6);
  assert.equal(peer.ready, true);
});

test("a missed live publish is repaired from the ordered persisted feed", async () => {
  const stored: Event[] = [];
  const frames: Event[] = [];
  const room = new OrderedRoom<Event>("demo", async (_matchId, since, limit) =>
    stored.filter((event) => event.seq > since).slice(0, limit),
  );
  const peer = createPeer(0, frames);
  await room.join(peer);

  stored.push({ matchId: "demo", seq: 1 }, { matchId: "demo", seq: 2 });
  room.broadcast(stored[1]!);
  await room.repair();

  assert.deepEqual(
    frames.map((event) => event.seq),
    [1, 2],
  );
  assert.equal(peer.cursor, 2);
});
