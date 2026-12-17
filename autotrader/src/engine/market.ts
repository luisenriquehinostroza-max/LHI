// Simulated market: geometric Brownian motion with a seeded RNG, so runs
// are repeatable. Swap this for a real data feed later.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface Asset {
  symbol: string;
  name: string;
  start: number;
  drift: number; // per-bar mean log return
  vol: number; // per-bar volatility
}

export const ASSETS: Asset[] = [
  { symbol: 'SIM-TECH', name: 'Simulated tech stock', start: 180, drift: 0.0003, vol: 0.018 },
  { symbol: 'SIM-ETF', name: 'Simulated index ETF', start: 450, drift: 0.0002, vol: 0.009 },
  { symbol: 'SIM-COIN', name: 'Simulated crypto', start: 60000, drift: 0.0004, vol: 0.035 },
  { symbol: 'SIM-CORN', name: 'Simulated corn futures', start: 4.5, drift: 0.0001, vol: 0.014 },
];

export class PriceFeed {
  private rand: () => number;
  private asset: Asset;
  price: number;

  constructor(asset: Asset, seed = 1) {
    this.asset = asset;
    this.rand = mulberry32(seed);
    this.price = asset.start;
  }

  next(): number {
    const { drift, vol } = this.asset;
    this.price *= Math.exp(drift - (vol * vol) / 2 + vol * gaussian(this.rand));
    return this.price;
  }

  series(n: number): number[] {
    const out: number[] = [];
    for (let i = 0; i < n; i++) out.push(this.next());
    return out;
  }
}
