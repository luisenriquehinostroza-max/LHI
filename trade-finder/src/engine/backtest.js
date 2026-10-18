import { computeIndicators } from './indicators';

export const DEFAULT_RULES = { takeProfit: 0.08, stopLoss: 0.05, maxHoldDays: 10 };

const DAY = 24 * 60 * 60 * 1000;

// Simulates trading the stock (not options) every time `strategy` fires.
// Entry is at the signal day's close. Each later day: stop first (worst
// case), then target, then time exit at the close. One position at a time.
export function backtest(bars, strategy, { years = 3, rules = DEFAULT_RULES, ind } = {}) {
  ind = ind || computeIndicators(bars);
  const n = bars.length;
  const trades = [];
  if (n < 2) return summarize(trades, bars, 0);

  const startTime = bars[n - 1].time - years * 365 * DAY;
  let start = bars.findIndex((b) => b.time >= startTime);
  if (start < 1) start = 1;

  const dir = strategy.side === 'short' ? -1 : 1;
  let i = start;
  while (i < n) {
    if (!strategy.check(ind, i)) {
      i++;
      continue;
    }
    const entry = bars[i].close;
    const stop = entry * (1 - dir * rules.stopLoss);
    const target = entry * (1 + dir * rules.takeProfit);
    let exit = null;
    let j = i + 1;
    for (; j < n; j++) {
      const b = bars[j];
      const stopHit = dir === 1 ? b.low <= stop : b.high >= stop;
      const targetHit = dir === 1 ? b.high >= target : b.low <= target;
      const gapPastStop = dir === 1 ? b.open <= stop : b.open >= stop;
      const gapPastTarget = dir === 1 ? b.open >= target : b.open <= target;
      if (gapPastStop) exit = { price: b.open, reason: 'stop' };
      else if (gapPastTarget) exit = { price: b.open, reason: 'target' };
      else if (stopHit) exit = { price: stop, reason: 'stop' };
      else if (targetHit) exit = { price: target, reason: 'target' };
      else if (j - i >= rules.maxHoldDays) exit = { price: b.close, reason: 'time' };
      if (exit) break;
    }
    if (!exit) {
      trades.push({ entryTime: bars[i].time, entry, open: true });
      break;
    }
    const ret = dir * (exit.price / entry - 1);
    trades.push({
      entryTime: bars[i].time,
      exitTime: bars[j].time,
      entry,
      exit: exit.price,
      reason: exit.reason,
      days: j - i,
      ret,
    });
    i = j + 1;
  }
  return summarize(trades, bars, start);
}

function summarize(trades, bars, start) {
  const closed = trades.filter((t) => !t.open);
  const wins = closed.filter((t) => t.ret > 0);
  let equity = 1;
  let peak = 1;
  let maxDrawdown = 0;
  const curve = [{ time: bars[start]?.time, value: 1 }];
  for (const t of closed) {
    equity *= 1 + t.ret;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, 1 - equity / peak);
    curve.push({ time: t.exitTime, value: equity });
  }
  const last = bars[bars.length - 1];
  return {
    trades,
    openTrade: trades.find((t) => t.open) || null,
    count: closed.length,
    wins: wins.length,
    losses: closed.length - wins.length,
    winRate: closed.length ? wins.length / closed.length : 0,
    avgReturn: closed.length ? closed.reduce((a, t) => a + t.ret, 0) / closed.length : 0,
    totalReturn: equity - 1,
    maxDrawdown,
    buyHold: bars[start] && last ? last.close / bars[start].close - 1 : 0,
    curve,
  };
}

// The guide's rule for showing a trigger: win rate above 50% over both 1
// and 3 years, at least 2 wins over 3 years, and at least 15% over 1 year.
export function qualifies(bt1, bt3) {
  return bt1.winRate > 0.5 && bt3.winRate > 0.5 && bt3.wins >= 2 && bt1.totalReturn >= 0.15;
}

// How many sessions ago (0 = latest bar) the strategy last fired, looking
// back `lookback` bars, or null.
export function lastTrigger(ind, strategy, lookback = 3) {
  const n = ind.close.length;
  for (let k = 0; k < lookback && n - 1 - k >= 0; k++) {
    if (strategy.check(ind, n - 1 - k)) return k;
  }
  return null;
}
