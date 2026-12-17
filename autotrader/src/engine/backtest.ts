import type { Strategy } from './strategies.ts';
import { DEFAULT_RISK, PaperTrader, type RiskSettings, type Trade } from './trader.ts';

export interface BacktestResult {
  equity: number[];
  trades: Trade[];
  finalEquity: number;
  totalReturn: number; // fraction
  buyHoldReturn: number; // fraction
  maxDrawdown: number; // fraction, positive
  winRate: number; // fraction of closed trades with pnl > 0
  closedTrades: number;
}

export function backtest(
  closes: number[],
  strategy: Strategy,
  risk: RiskSettings = DEFAULT_RISK,
  startingCash = 10_000,
): BacktestResult {
  const trader = new PaperTrader(strategy, risk, startingCash);
  const equity: number[] = [];
  let peak = startingCash;
  let maxDrawdown = 0;
  for (const p of closes) {
    trader.onPrice(p);
    const e = trader.equity(p);
    equity.push(e);
    peak = Math.max(peak, e);
    maxDrawdown = Math.max(maxDrawdown, (peak - e) / peak);
  }
  const closed = trader.trades.filter((t) => t.side === 'sell');
  const wins = closed.filter((t) => (t.pnl ?? 0) > 0).length;
  const finalEquity = equity[equity.length - 1] ?? startingCash;
  return {
    equity,
    trades: trader.trades,
    finalEquity,
    totalReturn: finalEquity / startingCash - 1,
    buyHoldReturn: closes.length ? closes[closes.length - 1] / closes[0] - 1 : 0,
    maxDrawdown,
    winRate: closed.length ? wins / closed.length : 0,
    closedTrades: closed.length,
  };
}
