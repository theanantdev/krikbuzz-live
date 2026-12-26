/** Transport-independent ordered replay. A cursor only advances after enqueue succeeds. */
export type SequencedEvent = { seq: number; matchId: string };
export type Peer = {
  cursor: number;
  ready: boolean;
  closed: boolean;
  send: (frame: string) => boolean;
  close: (code: number, reason: string) => void;
};

const PAGE_SIZE = 256;
type ReadPage<T> = (matchId: string, since: number, limit: number) => Promise<T[]>;

export class OrderedRoom<T extends SequencedEvent> {
  private readonly peers = new Set<Peer>();
  private repairing: Promise<void> | null = null;
  private repairRequested = false;

  constructor(
    readonly matchId: string,
    private readonly readPage: ReadPage<T>,
    private readonly report: (error: unknown) => void = console.error,
  ) {}

  get size() {
    return this.peers.size;
  }

  remove(peer: Peer) {
    peer.closed = true;
    this.peers.delete(peer);
  }

  private fail(peer: Peer, code: number, reason: string) {
    this.remove(peer);
    peer.close(code, reason);
  }

  private offer(peer: Peer, event: T, frame: string): "sent" | "ignored" | "gap" {
    if (peer.closed || event.seq <= peer.cursor) return "ignored";
    if (event.seq !== peer.cursor + 1) return "gap";
    if (!peer.send(frame)) {
      this.fail(peer, 1013, "Slow connection; reconnect");
      return "ignored";
    }
    peer.cursor = event.seq;
    return "sent";
  }

  async join(peer: Peer) {
    if (peer.closed) return;
    this.peers.add(peer);
    peer.ready = false;
    try {
      // During initial replay, Redis events are not sent to this peer.
      while (!peer.closed) {
        const page = await this.readPage(this.matchId, peer.cursor, PAGE_SIZE);
        if (peer.closed) return;
        for (const event of page) {
          if (this.offer(peer, event, JSON.stringify(event)) === "gap") {
            this.fail(peer, 1011, "Stored sequence gap");
            return;
          }
          if (peer.closed) return;
        }
        if (page.length < PAGE_SIZE) break;
      }
      if (!peer.closed) {
        peer.ready = true;
        // A commit may land after the final replay SELECT but before ready=true.
        // A fresh shared reconciliation closes that race; the periodic tick
        // also repairs it if another reconciliation was already running.
        void this.repair();
      }
    } catch (error) {
      this.report(error);
      if (!peer.closed) this.fail(peer, 1011, "Replay unavailable; reconnect");
    }
  }

  broadcast(event: T) {
    if (event.matchId !== this.matchId) return;
    const frame = JSON.stringify(event);
    let gap = false;
    for (const peer of this.peers) {
      if (peer.ready && this.offer(peer, event, frame) === "gap") gap = true;
    }
    if (gap) void this.repair();
  }

  repair() {
    if (this.repairing) {
      this.repairRequested = true;
      return this.repairing;
    }
    this.repairing = (async () => {
      do {
        this.repairRequested = false;
        await this.reconcile();
      } while (this.repairRequested);
    })()
      .catch(this.report)
      .finally(() => {
        this.repairing = null;
      });
    return this.repairing;
  }

  private async reconcile() {
    // One database read per room (not one per connected fan) on the healthy path.
    while (true) {
      const ready = [...this.peers].filter((p) => p.ready && !p.closed);
      if (!ready.length) return;
      const since = ready.reduce((min, peer) => Math.min(min, peer.cursor), Infinity);
      const page = await this.readPage(this.matchId, since, PAGE_SIZE);
      for (const event of page) {
        const frame = JSON.stringify(event);
        for (const peer of ready) {
          if (this.offer(peer, event, frame) === "gap") {
            // A gap in sorted committed rows indicates broken persistence, not
            // a Redis delivery problem. Never skip it silently.
            this.fail(peer, 1011, "Stored sequence gap");
          }
        }
      }
      if (page.length < PAGE_SIZE) return;
    }
  }
}
