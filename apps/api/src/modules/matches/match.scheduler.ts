import { deliverBall, dueMatchIds, ensureDemo, ensureUpcomingMatch } from "./match.service";

export async function startMatchScheduler() {
  await ensureDemo();
  await ensureUpcomingMatch();
  let stopped = false;
  let active: Promise<void> | undefined;
  let lastSchedule = Date.now();

  async function tick() {
    if (Date.now() - lastSchedule >= 5000) {
      lastSchedule = Date.now();
      await ensureUpcomingMatch();
    }
    const ids = await dueMatchIds();
    const outcomes = await Promise.allSettled(ids.map((id) => deliverBall(id)));
    outcomes.forEach((result, i) => {
      if (result.status === "rejected")
        console.error("Match scheduler delivery failed", ids[i], result.reason);
    });
  }
  function run() {
    if (stopped || active) return;
    active = tick()
      .catch((error) => console.error("Match scheduler tick failed", error))
      .finally(() => {
        active = undefined;
      });
  }
  const interval = setInterval(run, 100);
  run();

  return async function stopScheduler() {
    stopped = true;
    clearInterval(interval);
    await active;
  };
}
