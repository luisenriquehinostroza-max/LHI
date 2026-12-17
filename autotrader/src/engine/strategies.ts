import { rsi, sma } from './indicators.ts';

export type Signal = 'buy' | 'sell' | 'hold';

export interface Strategy {
  id: string;
  name: string;
  description: string;
  // Bars of history the strategy needs before it can signal.
  warmup: number;
  // Signal for the latest price in `closes`.
  signal(closes: number[]): Signal;
}

export function smaCrossover(fast = 10, slow = 30): Strategy {
  return {
    id: `sma-${fast}-${slow}`,
    name: `SMA crossover ${fast}/${slow}`,
    description: `Buy when the ${fast}-bar average crosses above the ${slow}-bar average; sell when it crosses below.`,
    warmup: slow + 1,
    signal(closes) {
      const n = closes.length;
      if (n < slow + 1) return 'hold';
      const window = closes.slice(n - slow - 1);
      const f = sma(window, fast);
      const s = sma(window, slow);
      const last = window.length - 1;
      const prevDiff = f[last - 1] - s[last - 1];
      const diff = f[last] - s[last];
      if (prevDiff <= 0 && diff > 0) return 'buy';
      if (prevDiff >= 0 && diff < 0) return 'sell';
      return 'hold';
    },
  };
}

export function rsiReversion(period = 14, low = 30, high = 70): Strategy {
  return {
    id: `rsi-${period}-${low}-${high}`,
    name: `RSI reversion ${low}/${high}`,
    description: `Buy when RSI(${period}) drops below ${low} (oversold); sell when it rises above ${high} (overbought).`,
    warmup: period + 1,
    signal(closes) {
      if (closes.length < period + 2) return 'hold';
      // A bounded window keeps this cheap on long histories; Wilder smoothing
      // converges well within 10x the period.
      const window = closes.slice(-Math.max(period * 10, period + 2));
      const r = rsi(window, period);
      const v = r[r.length - 1];
      if (v < low) return 'buy';
      if (v > high) return 'sell';
      return 'hold';
    },
  };
}

export const STRATEGIES: Strategy[] = [smaCrossover(10, 30), smaCrossover(5, 20), rsiReversion(14, 30, 70)];
