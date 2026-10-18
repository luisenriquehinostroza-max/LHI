import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { fetchDaily, clearCache } from './engine/data';
import { computeIndicators } from './engine/indicators';
import { lastTrigger } from './engine/backtest';
import { STRATEGIES } from './engine/strategies';
import { makeT } from './i18n';

const DEFAULT_WATCHLIST = ['AAPL', 'MSFT', 'NVDA', 'V', 'TSLA', 'SPY'];
const REFRESH_MS = 30 * 60 * 1000;
const KEY = 'trade-finder:v1';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function useAppStore() {
  const [loaded, setLoaded] = useState(false);
  const [lang, setLang] = useState('en');
  const [watchlist, setWatchlist] = useState(DEFAULT_WATCHLIST);
  // { [symbol]: { above, below, onTrigger } }
  const [alerts, setAlerts] = useState({});
  // { [ruleKey]: 'YYYY-MM-DD' } so each alert fires at most once per day
  const [fired, setFired] = useState({});
  // { [symbol]: { data, ind } | { error } }
  const [market, setMarket] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [notifGranted, setNotifGranted] = useState(true);
  // Lets the dashboard open a ticker/strategy in the Backtest tab.
  const [backtestPreset, setBacktestPreset] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved.lang) setLang(saved.lang);
        if (Array.isArray(saved.watchlist)) setWatchlist(saved.watchlist);
        if (saved.alerts) setAlerts(saved.alerts);
        if (saved.fired) setFired(saved.fired);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify({ lang, watchlist, alerts, fired })).catch(() => {});
  }, [loaded, lang, watchlist, alerts, fired]);

  const latest = useRef({});
  latest.current = { watchlist, alerts, fired, lang };

  const refresh = useCallback(async (force = false) => {
    const { watchlist: list } = latest.current;
    if (force) clearCache();
    setRefreshing(true);
    const results = await Promise.all(
      list.map(async (sym) => {
        try {
          const data = await fetchDaily(sym);
          return [sym, { data, ind: computeIndicators(data.bars) }];
        } catch (e) {
          return [sym, { error: String(e.message || e) }];
        }
      })
    );
    const next = Object.fromEntries(results);
    setMarket(next);
    setUpdatedAt(Date.now());
    setRefreshing(false);
    await checkAlerts(next);
  }, []);

  async function checkAlerts(mkt) {
    const { alerts: rules, fired: prevFired, lang: l } = latest.current;
    const t = makeT(l);
    const today = new Date().toISOString().slice(0, 10);
    const hits = [];
    for (const [sym, rule] of Object.entries(rules)) {
      const m = mkt[sym];
      if (!m?.data) continue;
      const price = m.data.price;
      if (rule.above != null && price >= rule.above) hits.push([`${sym}:above`, t.alertHit(sym, price.toFixed(2))]);
      if (rule.below != null && price <= rule.below) hits.push([`${sym}:below`, t.alertHit(sym, price.toFixed(2))]);
      if (rule.onTrigger) {
        for (const st of STRATEGIES) {
          if (lastTrigger(m.ind, st, 1) === 0) hits.push([`${sym}:${st.id}`, t.triggerHit(sym, st.name)]);
        }
      }
    }
    const fresh = hits.filter(([k]) => prevFired[k] !== today);
    if (!fresh.length) return;
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    for (const [, body] of fresh) {
      await Notifications.scheduleNotificationAsync({ content: { title: 'Trade Finder', body }, trigger: null });
    }
    setFired((f) => ({ ...f, ...Object.fromEntries(fresh.map(([k]) => [k, today])) }));
  }

  const requestNotifications = useCallback(async () => {
    const cur = await Notifications.getPermissionsAsync();
    const res = cur.status === 'granted' ? cur : await Notifications.requestPermissionsAsync();
    setNotifGranted(res.status === 'granted');
    return res.status === 'granted';
  }, []);

  // Initial load, when the watchlist changes, every 30 minutes, and when
  // the app comes back to the foreground.
  useEffect(() => {
    if (!loaded) return;
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [loaded, watchlist, refresh]);

  const addSymbol = (sym) => {
    const clean = sym.trim().toUpperCase().replace(/[^A-Z0-9.\-^=]/g, '');
    if (clean && !watchlist.includes(clean)) setWatchlist([...watchlist, clean]);
  };
  const removeSymbol = (sym) => {
    setWatchlist(watchlist.filter((x) => x !== sym));
    setAlerts(({ [sym]: _, ...rest }) => rest);
  };
  const setAlert = (sym, rule) => setAlerts((a) => ({ ...a, [sym]: rule }));

  return {
    loaded,
    lang,
    setLang,
    t: makeT(lang),
    watchlist,
    addSymbol,
    removeSymbol,
    alerts,
    setAlert,
    market,
    refresh,
    refreshing,
    updatedAt,
    notifGranted,
    requestNotifications,
    backtestPreset,
    setBacktestPreset,
  };
}

export const AppProvider = Ctx.Provider;
