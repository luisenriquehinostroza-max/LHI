// Run with: npm test
const assert = require('assert');
const { sma, ema, rsi } = require('../src/engine/indicators');
const { STRATEGIES, strategyById } = require('../src/engine/strategies');
const { backtest, qualifies, lastTrigger } = require('../src/engine/backtest');
const { computeIndicators } = require('../src/engine/indicators');
const { parseChart } = require('../src/engine/data');

const DAY = 86400000;

// Deterministic random walk with drift.
function makeBars(n, seed = 1, drift = 0.0006) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let price = 100;
  const bars = [];
  for (let i = 0; i < n; i++) {
    const open = price;
    const close = open * (1 + drift + (rand() - 0.5) * 0.04);
    const high = Math.max(open, close) * (1 + rand() * 0.01);
    const low = Math.min(open, close) * (1 - rand() * 0.01);
    bars.push({ time: Date.UTC(2021, 0, 1) + i * DAY * 1.45, open, high, low, close });
    price = close;
  }
  return bars;
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('ok -', name);
}

test('sma', () => {
  assert.deepStrictEqual(sma([1, 2, 3, 4, 5], 3), [null, null, 2, 3, 4]);
});

test('ema seeds with sma and converges', () => {
  const e = ema([1, 2, 3, 4, 5, 6], 3);
  assert.strictEqual(e[1], null);
  assert.strictEqual(e[2], 2);
  assert.strictEqual(e[3], 3);
});

test('rsi extremes', () => {
  const up = Array.from({ length: 30 }, (_, i) => i + 1);
  assert.strictEqual(rsi(up, 14)[29], 100);
  const down = up.slice().reverse();
  assert.ok(rsi(down, 14)[29] < 1);
});

test('backtest stats are self-consistent for every strategy', () => {
  const bars = makeBars(1300, 7);
  const ind = computeIndicators(bars);
  for (const s of STRATEGIES) {
    const r = backtest(bars, s, { years: 3, ind });
    assert.strictEqual(r.wins + r.losses, r.count, s.id);
    for (const t of r.trades.filter((t) => !t.open)) {
      assert.ok(t.ret >= -0.05 - 0.05 || t.reason === 'stop', s.id); // gaps can exceed the stop
      assert.ok(t.days >= 1 && t.days <= 10, `${s.id} hold ${t.days}`);
      assert.ok(t.exitTime > t.entryTime);
    }
    const compounded = r.trades.filter((t) => !t.open).reduce((e, t) => e * (1 + t.ret), 1) - 1;
    assert.ok(Math.abs(compounded - r.totalReturn) < 1e-9);
    console.log(`   ${s.name.padEnd(22)} trades=${r.count} win=${(r.winRate * 100).toFixed(0)}% total=${(r.totalReturn * 100).toFixed(1)}%`);
  }
});

test('target and stop exits use the right prices', () => {
  // Flat, then a signal-free strategy that fires on bar 5 only.
  const bars = Array.from({ length: 20 }, (_, i) => ({ time: i * DAY, open: 100, high: 101, low: 99, close: 100 }));
  bars[7] = { time: 7 * DAY, open: 100, high: 109, low: 99, close: 108 };
  const fire5 = { side: 'long', check: (_d, i) => i === 5 };
  const r = backtest(bars, fire5, { years: 10, rules: { takeProfit: 0.08, stopLoss: 0.05, maxHoldDays: 10 } });
  assert.strictEqual(r.count, 1);
  assert.strictEqual(r.trades[0].reason, 'target');
  assert.ok(Math.abs(r.trades[0].ret - 0.08) < 1e-9);

  bars[7] = { time: 7 * DAY, open: 93, high: 94, low: 92, close: 93 };
  const r2 = backtest(bars, fire5, { years: 10 });
  assert.strictEqual(r2.trades[0].reason, 'stop');
  assert.ok(Math.abs(r2.trades[0].ret - -0.07) < 1e-9, 'gap below stop fills at open');

  const short = { side: 'short', check: (_d, i) => i === 5 };
  const r3 = backtest(bars, short, { years: 10 });
  assert.strictEqual(r3.trades[0].reason, 'target');
  assert.ok(Math.abs(r3.trades[0].ret - 0.08) < 1e-9);
});

test('time exit and open trade', () => {
  const bars = Array.from({ length: 30 }, (_, i) => ({ time: i * DAY, open: 100, high: 101, low: 99, close: 100 + i * 0.01 }));
  const r = backtest(bars, { side: 'long', check: (_d, i) => i === 2 || i === 25 }, { years: 10 });
  assert.strictEqual(r.trades[0].reason, 'time');
  assert.strictEqual(r.trades[0].days, 10);
  assert.ok(r.openTrade);
  assert.strictEqual(r.count, 1);
});

test('qualifies uses the guide rule', () => {
  assert.ok(qualifies({ winRate: 0.6, totalReturn: 0.2 }, { winRate: 0.55, wins: 3 }));
  assert.ok(!qualifies({ winRate: 0.6, totalReturn: 0.1 }, { winRate: 0.55, wins: 3 }));
  assert.ok(!qualifies({ winRate: 0.6, totalReturn: 0.2 }, { winRate: 0.5, wins: 3 }));
});

test('lastTrigger finds recent signals', () => {
  const ind = { close: [1, 2, 3, 4] };
  assert.strictEqual(lastTrigger(ind, { check: (_d, i) => i === 2 }), 1);
  assert.strictEqual(lastTrigger(ind, { check: () => false }), null);
  assert.ok(strategyById('bullish-bursts'));
});

test('parseChart drops null bars', () => {
  const d = parseChart({
    chart: { result: [{ meta: { symbol: 'V', regularMarketPrice: 3 }, timestamp: [1, 2, 3],
      indicators: { quote: [{ open: [1, null, 3], high: [1, 2, 3], low: [1, 2, 3], close: [1, 2, 3] }] } }] },
  }, 'V');
  assert.strictEqual(d.bars.length, 2);
  assert.strictEqual(d.price, 3);
  assert.throws(() => parseChart({ chart: { result: null, error: { description: 'No data found' } } }, 'X'), /No data/);
});

console.log(`\n${passed} tests passed`);
