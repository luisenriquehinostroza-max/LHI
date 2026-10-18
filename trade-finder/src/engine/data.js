// Daily price history from Yahoo Finance's public chart endpoint (no API
// key). Results are cached in memory for 30 minutes, matching the guide's
// scan interval.

const CACHE_MS = 30 * 60 * 1000;
const cache = new Map();

export async function fetchDaily(symbol, range = '5y') {
  const key = `${symbol}:${range}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${range}&interval=1d&includePrePost=false`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const json = await res.json();
  const data = parseChart(json, symbol);
  cache.set(key, { at: Date.now(), data });
  return data;
}

export function parseChart(json, symbol) {
  const r = json?.chart?.result?.[0];
  if (!r) throw new Error(json?.chart?.error?.description || `${symbol}: no data`);
  const q = r.indicators?.quote?.[0] || {};
  const bars = [];
  (r.timestamp || []).forEach((t, i) => {
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if ([o, h, l, c].every((v) => typeof v === 'number')) {
      bars.push({ time: t * 1000, open: o, high: h, low: l, close: c, volume: q.volume?.[i] || 0 });
    }
  });
  if (bars.length === 0) throw new Error(`${symbol}: no price data`);
  return {
    symbol: r.meta?.symbol || symbol,
    name: r.meta?.shortName || r.meta?.longName || symbol,
    price: r.meta?.regularMarketPrice ?? bars[bars.length - 1].close,
    prevClose: bars.length > 1 ? bars[bars.length - 2].close : bars[0].close,
    bars,
  };
}

export function clearCache() {
  cache.clear();
}
