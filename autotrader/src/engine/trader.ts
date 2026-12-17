import type { Signal, Strategy } from './strategies.ts';

export interface RiskSettings {
  // Fraction of equity committed when opening a position (0-1).
  positionSize: number;
  // Close the position if price falls this fraction below entry (0 = off).
  stopLoss: number;
  // Close the position if price rises this fraction above entry (0 = off).
  takeProfit: number;
  // Fee charged on each fill, as a fraction of its value.
  feeRate: number;
}

export const DEFAULT_RISK: RiskSettings = {
  positionSize: 0.5,
  stopLoss: 0.05,
  takeProfit: 0.1,
  feeRate: 0.001,
};

export type TradeReason = 'signal' | 'stop-loss' | 'take-profit';

export interface Trade {
  bar: number;
  side: 'buy' | 'sell';
  qty: number;
  price: number;
  fee: number;
  reason: TradeReason;
  pnl?: number; // realized, on sells
}

// Long-only paper trader: one position at a time, no leverage, no shorting.
export class PaperTrader {
  cash: number;
  qty = 0;
  entryPrice = 0;
  trades: Trade[] = [];
  closes: number[] = [];
  strategy: Strategy;
  risk: RiskSettings;
  startingCash: number;

  constructor(strategy: Strategy, risk: RiskSettings = DEFAULT_RISK, startingCash = 10_000) {
    this.strategy = strategy;
    this.risk = risk;
    this.startingCash = startingCash;
    this.cash = startingCash;
  }

  equity(price = this.lastPrice()): number {
    return this.cash + this.qty * price;
  }

  lastPrice(): number {
    return this.closes[this.closes.length - 1] ?? 0;
  }

  // Feed one new closing price. Returns the trade made on this bar, if any.
  onPrice(price: number): Trade | undefined {
    this.closes.push(price);
    const bar = this.closes.length - 1;

    if (this.qty > 0) {
      const { stopLoss, takeProfit } = this.risk;
      if (stopLoss > 0 && price <= this.entryPrice * (1 - stopLoss)) return this.sell(bar, price, 'stop-loss');
      if (takeProfit > 0 && price >= this.entryPrice * (1 + takeProfit)) return this.sell(bar, price, 'take-profit');
    }

    const signal: Signal = this.strategy.signal(this.closes);
    if (signal === 'buy' && this.qty === 0) return this.buy(bar, price);
    if (signal === 'sell' && this.qty > 0) return this.sell(bar, price, 'signal');
    return undefined;
  }

  private buy(bar: number, price: number): Trade | undefined {
    const budget = this.equity(price) * this.risk.positionSize;
    const qty = budget / (price * (1 + this.risk.feeRate));
    if (!(qty > 0)) return undefined;
    const fee = qty * price * this.risk.feeRate;
    this.cash -= qty * price + fee;
    this.qty = qty;
    this.entryPrice = price;
    return this.record({ bar, side: 'buy', qty, price, fee, reason: 'signal' });
  }

  private sell(bar: number, price: number, reason: TradeReason): Trade {
    const qty = this.qty;
    const fee = qty * price * this.risk.feeRate;
    const pnl = qty * (price - this.entryPrice) - fee;
    this.cash += qty * price - fee;
    this.qty = 0;
    this.entryPrice = 0;
    return this.record({ bar, side: 'sell', qty, price, fee, reason, pnl });
  }

  private record(t: Trade): Trade {
    this.trades.push(t);
    return t;
  }
}
