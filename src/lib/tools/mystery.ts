/** Welcome Mystery Box prizes and their odds (percent, summing to 100). */
export const MYSTERY_PRIZES = [
  { id: "credits5", weight: 50, credits: 5 },
  { id: "credits10", weight: 20, credits: 10 },
  { id: "discount10", weight: 20, discount: 10 },
  { id: "discount50", weight: 8, discount: 50 },
  { id: "credits100", weight: 1, credits: 100 },
  { id: "proDay", weight: 1, proDays: 1 },
] as const;

export type MysteryPrizeId = (typeof MYSTERY_PRIZES)[number]["id"];
export type MysteryPrize = {
  id: MysteryPrizeId;
  credits?: number;
  discount?: number;
  proDays?: number;
};

/** Picks a prize for a random number in [0, 1). */
export function drawPrize(r: number): MysteryPrize {
  const total = MYSTERY_PRIZES.reduce((n, p) => n + p.weight, 0);
  let x = Math.min(Math.max(r, 0), 0.999999) * total;
  for (const p of MYSTERY_PRIZES) {
    if (x < p.weight) return p as MysteryPrize;
    x -= p.weight;
  }
  return MYSTERY_PRIZES[0] as MysteryPrize;
}

/** For invited friends: always a real prize, never the smallest one. */
export function drawGuaranteedPrize(r: number): MysteryPrize {
  const pool = MYSTERY_PRIZES.filter((p) => p.id !== "credits5");
  const total = pool.reduce((n, p) => n + p.weight, 0);
  let x = Math.min(Math.max(r, 0), 0.999999) * total;
  for (const p of pool) {
    if (x < p.weight) return p as MysteryPrize;
    x -= p.weight;
  }
  return pool[0] as MysteryPrize;
}

/** A uniform random number from the platform's secure generator. */
export function secureRandom(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}

/** Accounts newer than this see the box once. */
export const MYSTERY_NEW_ACCOUNT_DAYS = 7;
