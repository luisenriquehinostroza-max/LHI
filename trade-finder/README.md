# Trade Finder

A simple iPhone app (it also runs on Android) inspired by the "A.I. Trade Finder" in *Charlie Moon's Ultimate Guide to Trading with A.I.* It's built with Expo / React Native and is available in English and Spanish.

| Tab | What it does |
| --- | --- |
| **Dashboard** | Checks your watchlist against 6 rule-based setups (Bullish/Bearish Bursts, Buy the Dip, Bollinger Buy the Dip, MACD Momentum and Buy the Sell-off). Each trigger from the last 3 sessions is listed with its 3-year backtest and a mark showing whether it meets the guide's rule (above 50% wins over 1y and 3y, at least 2 wins, at least +15% over 1y). Tap a row to open it in Backtest. |
| **Backtest** | Pick any ticker, a strategy, a period (1/3/5y) and exit rules (take profit, stop loss, max days held). Shows win rate, average and total return, max drawdown, a buy-and-hold comparison, an equity curve and the full trade log. |
| **Watchlist** | Add or remove tickers and see price, daily change and a 90-day chart. Tap a ticker to set alerts: price above or below a level, or "any setup triggered". Alerts arrive as local notifications. |
| **Learn** | Options 101, what each strategy does, the glossary, and a disclaimer. Switches between English and Spanish. |

Prices are daily bars from Yahoo Finance's public chart endpoint, which needs no API key. Data refreshes every 30 minutes while the app is open, when it returns to the foreground, and when you pull to refresh.

## Run it on your iPhone

1. Install **Expo Go** from the App Store.
2. On your computer (Node 20+):
   ```bash
   cd trade-finder
   npm install
   npx expo start
   ```
3. Scan the QR code with the iPhone Camera app. Your phone and computer need to be on the same Wi-Fi. If they aren't, use `npx expo start --tunnel`.

To install it as a real app or publish it to the App Store, use EAS: `npx eas-cli@latest build -p ios` (requires an Apple Developer account).

## Tests

```bash
npm test
```

This tests the indicators, strategy rules and backtest engine (`src/engine/`).

## Limits of this simple version

- Backtests trade the **stock**, not options. The guide's "40-delta calls with a 60% stop and 40% target" would need historical options prices, which aren't free.
- Entries are at the signal day's close. Exits check the stop first, then the target, then the time limit. Commissions and slippage are ignored.
- Alerts only run while the app is open or when you reopen it. Background alerts would need a server or a background task.
- There's no "Ask GPT" chat. It could be added later with the Claude API through a small backend that keeps the API key secret.
- The web preview (`npx expo start --web`) can't load prices, because Yahoo blocks browser requests. Use the iPhone or Android app.

Hypothetical results only. This app is for education, not investment advice.
