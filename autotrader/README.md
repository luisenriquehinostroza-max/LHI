# AutoTrader

An iPhone and Android app (Expo / React Native) that trades automatically
using **paper money on a simulated market**. It places no real orders and
connects to no broker.

## What it does

- **Live bot**: a simulated price feed ticks every second. When the bot is on,
  the chosen strategy decides when to buy and sell, and the app tracks your
  equity, P&L, open position and recent trades.
- **Strategies**: SMA crossover (10/30 and 5/20) and RSI mean reversion (30/70).
- **Risk controls**: position size, stop-loss and take-profit. Fees are 0.1% per fill.
- **Backtest**: runs the current strategy and settings over 2,000 simulated bars,
  then compares the result with buy-and-hold and shows max drawdown and win rate.
- **Markets**: four simulated assets (tech stock, index ETF, crypto, corn futures).

The trader is long-only: one position at a time, no leverage, no shorting.

## Run it

```bash
cd autotrader
npm install
npm start          # scan the QR code with Expo Go on iPhone or Android
npm run ios        # iOS simulator (needs a Mac with Xcode)
npm run android    # Android emulator
npm run web        # in a browser
```

## Develop

```bash
npm test           # engine unit tests (Node 22+)
npm run typecheck
```

The trading logic lives in `src/engine/` as plain TypeScript with no React
dependencies:

| File | Purpose |
| --- | --- |
| `indicators.ts` | SMA, EMA, RSI |
| `strategies.ts` | `Strategy` interface and built-in strategies |
| `market.ts` | Seeded simulated price feed (geometric Brownian motion) |
| `trader.ts` | `PaperTrader`: executes signals with risk rules |
| `backtest.ts` | Runs a strategy over a price series and reports stats |

To add a strategy, implement `Strategy` and add it to `STRATEGIES`.

## Before using real money

This is a learning and testing tool. Simulated results say nothing about real
markets. Connecting a real broker would need a broker API (for example a
paper-trading account first), secure key storage on the device, order-failure
handling, and an understanding of the financial and regulatory risks.
