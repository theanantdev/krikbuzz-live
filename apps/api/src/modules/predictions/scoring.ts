export type Bucket = "0-5" | "6-10" | "11+";
const order: Bucket[] = ["0-5", "6-10", "11+"];
export function runsBucket(runs: number): Bucket {
  return runs <= 5 ? "0-5" : runs <= 10 ? "6-10" : "11+";
}
export function scorePrediction(guess: Bucket, runs: number): number {
  const distance = Math.abs(order.indexOf(guess) - order.indexOf(runsBucket(runs)));
  return distance === 0 ? 10 : distance === 1 ? 3 : 0;
}
export function nextPredictableOver(legalBalls: number, deliveriesInOver: number): number | null {
  const next = Math.floor(legalBalls / 6) + (deliveriesInOver === 0 ? 1 : 2);
  return next <= 20 ? next : null;
}
