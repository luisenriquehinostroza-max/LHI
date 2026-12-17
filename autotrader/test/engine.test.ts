import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSETS, PaperTrader, PriceFeed, backtest, rsi, rsiReversion, sma, smaCrossover } from '../src/engine/index.ts';

test('sma averages the trailing window', () => {
  const out = sma([1, 2, 3, 4, 5], 3);
  assert.ok(Number.isNaN(out[1]));
  assert.deepEqual(out.slice(2), [2, 3, 4]);
});

test('rsi is 100 on a steady rise and 0 on a steady fall', () => {
  const up = Array.from({ length: 20 }, (_, i) => i + 1);
  assert.equal(rsi(up, 14)[19], 100);
  const down = up.slice().reverse();
  assert.equal(rsi(down, 14)[19], 0);
});

test('sma crossover buys on an upturn and sells on a downturn', () => {
  const s = smaCrossover(2, 4);
  const closes = [10, 9, 8, 7, 6, 5];
  assert.equal(s.signal(closes), 'hold');
  closes.push(9);
  assert.equal(s.signal(closes), 'buy');
  closes.push(12, 13, 4);
  assert.equal(s.signal(closes), 'sell');
});

test('price feed is repeatable for the same seed', () => {
  const a = new PriceFeed(ASSETS[0], 42).series(50);
  const b = new PriceFeed(ASSETS[0], 42).series(50);
  assert.deepEqual(a, b);
});

test('stop-loss closes a losing position', () => {
  const always = { id: 'x', name: 'x', description: '', warmup: 0, signal: () => 'buy' as const };
  const t = new PaperTrader(always, { positionSize: 1, stopLoss: 0.05, takeProfit: 0, feeRate: 0 }, 1000);
  t.onPrice(100);
  assert.equal(t.qty, 10);
  const trade = t.onPrice(94);
  assert.equal(trade?.reason, 'stop-loss');
  assert.equal(t.qty, 0);
  assert.equal(Math.round(t.cash), 940);
});

test('cash never goes negative and equity stays consistent in a backtest', () => {
  for (const asset of ASSETS) {
    const closes = new PriceFeed(asset, 7).series(1000);
    for (const strat of [smaCrossover(10, 30), rsiReversion()]) {
      const r = backtest(closes, strat);
      assert.ok(r.finalEquity > 0);
      assert.ok(r.maxDrawdown >= 0 && r.maxDrawdown < 1);
      assert.equal(r.equity.length, closes.length);
      let cash = 10_000;
      for (const tr of r.trades) {
        cash += tr.side === 'buy' ? -(tr.qty * tr.price + tr.fee) : tr.qty * tr.price - tr.fee;
        assert.ok(cash >= -1e-6, `cash went negative for ${asset.symbol}`);
      }
    }
  }
});
