import { EventEmitter } from "node:events";
import type { AuxEvent } from "@krikbuzz/shared";
const events = new EventEmitter();
export function publishAux(event: AuxEvent) {
  events.emit("event", event);
}
export function onAux(listener: (event: AuxEvent) => void) {
  events.on("event", listener);
  return () => {
    events.off("event", listener);
  };
}
