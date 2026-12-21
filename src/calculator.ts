export type CalcResult = {
  totalStake: number;
  stake1: number;
  stake2: number;
  odds1: number;
  odds2: number;
  return1: number;
  return2: number;
  profit: number;
  profitPct: number;
  isArb: boolean;
};

// Given two decimal odds, compute stakes for a total stake (default 100000)
// such that profit is equal regardless of outcome.
export function calcArb(odds1: number, odds2: number, totalStake = 100000): CalcResult {
  const o1 = Number(odds1);
  const o2 = Number(odds2);
  const inv1 = 1 / o1;
  const inv2 = 1 / o2;
  const sumInv = inv1 + inv2;
  const isArb = sumInv < 1;
  // stake proportional to implied probability
  const stake1 = totalStake * (inv1 / sumInv);
  const stake2 = totalStake * (inv2 / sumInv);
  const return1 = stake1 * o1;
  const return2 = stake2 * o2;
  const profit = Math.min(return1, return2) - totalStake;
  const profitPct = (profit / totalStake) * 100;
  return {
    totalStake,
    stake1: Math.round(stake1),
    stake2: Math.round(stake2),
    odds1: o1,
    odds2: o2,
    return1: Math.round(return1),
    return2: Math.round(return2),
    profit: Math.round(profit),
    profitPct: Math.round(profitPct * 100) / 100,
    isArb,
  };
}

// Check if two odds are "equal or close" within tolerance (e.g. 0.05)
export function oddsClose(a: number, b: number, tol = 0.05): boolean {
  return Math.abs(a - b) <= tol;
}

// Threshold check: profit > amount (default 100000? no, profit rarely >100k on 100k stake)
// Here "ganar mas de 100 mil" interpreted as total return > 100000.
export function returnExceeds(result: CalcResult, threshold = 100000): boolean {
  return result.return1 > threshold || result.return2 > threshold;
}
