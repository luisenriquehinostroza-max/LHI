// Rule-based setups modeled on the ones named in the guide. `check(ind, i)`
// returns true when the setup fires on the bar at index i.

const ok = (...xs) => xs.every((x) => x != null);

export const STRATEGIES = [
  {
    id: 'bullish-bursts',
    name: 'Bullish Bursts',
    level: 'beginner',
    side: 'long',
    desc: {
      en: 'Price crosses back above its 10-day EMA while above the 200-day SMA, below the 50-day SMA, and RSI(20) under 70. These are the rules the guide shows for Visa.',
      es: 'El precio vuelve a cruzar por encima de su EMA de 10 días, estando sobre la SMA de 200 días, bajo la SMA de 50 días y con RSI(20) menor a 70. Son las reglas que muestra la guía para Visa.',
    },
    check: (d, i) =>
      i > 0 &&
      ok(d.ema10[i], d.ema10[i - 1], d.sma200[i], d.sma50[i], d.rsi20[i]) &&
      d.close[i] >= d.ema10[i] &&
      d.close[i - 1] < d.ema10[i - 1] &&
      d.close[i] > d.sma200[i] &&
      d.sma50[i] > d.close[i] &&
      d.rsi20[i] < 70,
  },
  {
    id: 'bearish-bursts',
    name: 'Bearish Bursts',
    level: 'beginner',
    side: 'short',
    desc: {
      en: 'Mirror of Bullish Bursts: price drops back below its 10-day EMA while below the 200-day SMA, above the 50-day SMA, and RSI(20) over 30.',
      es: 'Inverso de Bullish Bursts: el precio vuelve a caer bajo su EMA de 10 días, estando bajo la SMA de 200 días, sobre la SMA de 50 días y con RSI(20) mayor a 30.',
    },
    check: (d, i) =>
      i > 0 &&
      ok(d.ema10[i], d.ema10[i - 1], d.sma200[i], d.sma50[i], d.rsi20[i]) &&
      d.close[i] <= d.ema10[i] &&
      d.close[i - 1] > d.ema10[i - 1] &&
      d.close[i] < d.sma200[i] &&
      d.sma50[i] < d.close[i] &&
      d.rsi20[i] > 30,
  },
  {
    id: 'buy-the-dip',
    name: 'Buy the Dip',
    level: 'beginner',
    side: 'long',
    desc: {
      en: 'Long-term uptrend (above the 200-day SMA) with a short-term oversold reading: RSI(14) crosses under 35.',
      es: 'Tendencia alcista de largo plazo (sobre la SMA de 200 días) con sobreventa de corto plazo: el RSI(14) cruza por debajo de 35.',
    },
    check: (d, i) =>
      i > 0 &&
      ok(d.sma200[i], d.rsi14[i], d.rsi14[i - 1]) &&
      d.close[i] > d.sma200[i] &&
      d.rsi14[i] < 35 &&
      d.rsi14[i - 1] >= 35,
  },
  {
    id: 'bollinger-dip',
    name: 'Bollinger Buy the Dip',
    level: 'advanced',
    side: 'long',
    desc: {
      en: 'Price closes below the lower Bollinger Band (20, 2) while still above the 200-day SMA.',
      es: 'El precio cierra bajo la banda inferior de Bollinger (20, 2) mientras sigue sobre la SMA de 200 días.',
    },
    check: (d, i) =>
      i > 0 &&
      ok(d.bb.lower[i], d.bb.lower[i - 1], d.sma200[i]) &&
      d.close[i] < d.bb.lower[i] &&
      d.close[i - 1] >= d.bb.lower[i - 1] &&
      d.close[i] > d.sma200[i],
  },
  {
    id: 'macd-momentum',
    name: 'MACD Momentum',
    level: 'advanced',
    side: 'long',
    desc: {
      en: 'MACD line crosses above its signal line while price is above the 50-day SMA.',
      es: 'La línea MACD cruza por encima de su línea de señal mientras el precio está sobre la SMA de 50 días.',
    },
    check: (d, i) =>
      i > 0 &&
      ok(d.macd.line[i], d.macd.signal[i], d.macd.line[i - 1], d.macd.signal[i - 1], d.sma50[i]) &&
      d.macd.line[i] > d.macd.signal[i] &&
      d.macd.line[i - 1] <= d.macd.signal[i - 1] &&
      d.close[i] > d.sma50[i],
  },
  {
    id: 'buy-the-selloff',
    name: 'Buy the Sell-off',
    level: 'advanced',
    side: 'long',
    desc: {
      en: 'Three down days in a row totaling a drop of 5% or more, while above the 200-day SMA.',
      es: 'Tres días seguidos a la baja que suman una caída de 5% o más, estando sobre la SMA de 200 días.',
    },
    check: (d, i) =>
      i > 3 &&
      ok(d.sma200[i]) &&
      d.close[i] < d.close[i - 1] &&
      d.close[i - 1] < d.close[i - 2] &&
      d.close[i - 2] < d.close[i - 3] &&
      d.close[i] / d.close[i - 3] - 1 <= -0.05 &&
      d.close[i] > d.sma200[i],
  },
];

export const strategyById = (id) => STRATEGIES.find((s) => s.id === id);
