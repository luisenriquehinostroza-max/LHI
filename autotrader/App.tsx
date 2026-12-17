import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import {
  ASSETS,
  DEFAULT_RISK,
  PaperTrader,
  PriceFeed,
  STRATEGIES,
  backtest,
  type BacktestResult,
  type RiskSettings,
  type Trade,
} from './src/engine/index.ts';

const TICK_MS = 1000;
const HISTORY_BARS = 120;
const STARTING_CASH = 10_000;

const money = (v: number) =>
  v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 10 ? 4 : 2 });
const pct = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}%`;

const MAX_BARS = 80;

function Sparkline({ values, color, window }: { values: number[]; color: string; window?: number }) {
  // Show the last `window` points, or the whole series downsampled to MAX_BARS.
  const src = window ? values.slice(-window) : values;
  const stride = Math.max(1, Math.ceil(src.length / MAX_BARS));
  const data = src.filter((_, i) => i % stride === 0 || i === src.length - 1);
  if (data.length < 2) return <View style={styles.chart} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  return (
    <View style={styles.chart}>
      {data.map((v, i) => (
        <View key={i} style={{ flex: 1, height: `${8 + ((v - min) / span) * 92}%`, backgroundColor: color, marginHorizontal: 0.5, borderRadius: 1 }} />
      ))}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function Stepper({ label, value, step, min, max, onChange }: { label: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000);
  return (
    <View style={styles.stepper}>
      <Text style={styles.muted}>{label}</Text>
      <View style={styles.row}>
        <Pressable style={styles.stepBtn} onPress={() => set(value - step)}><Text style={styles.stepText}>−</Text></Pressable>
        <Text style={styles.stepValue}>{value === 0 ? 'off' : `${Math.round(value * 100)}%`}</Text>
        <Pressable style={styles.stepBtn} onPress={() => set(value + step)}><Text style={styles.stepText}>+</Text></Pressable>
      </View>
    </View>
  );
}

export default function App() {
  const [assetIdx, setAssetIdx] = useState(0);
  const [strategyIdx, setStrategyIdx] = useState(0);
  const [risk, setRisk] = useState<RiskSettings>(DEFAULT_RISK);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const [bt, setBt] = useState<BacktestResult | null>(null);

  const asset = ASSETS[assetIdx];
  const strategy = STRATEGIES[strategyIdx];

  // The feed and trader live in refs so the timer can mutate them without re-creating.
  const feed = useRef<PriceFeed>(null as unknown as PriceFeed);
  const trader = useRef<PaperTrader>(null as unknown as PaperTrader);
  const equity = useRef<number[]>([]);

  const newSession = () => {
    feed.current = new PriceFeed(asset, Date.now() & 0xffffffff);
    trader.current = new PaperTrader(strategy, risk, STARTING_CASH);
    // Pre-load history (no trading) so indicators are warm from the first live tick.
    trader.current.closes = feed.current.series(HISTORY_BARS);
    equity.current = [STARTING_CASH];
  };

  // Start a fresh session whenever the asset or strategy changes. useMemo runs
  // during render, so the refs are filled before they are first read below.
  useMemo(() => {
    newSession();
    setBt(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetIdx, strategyIdx]);

  useEffect(() => {
    trader.current.risk = risk;
  }, [risk]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const price = feed.current.next();
      trader.current.onPrice(price);
      equity.current.push(trader.current.equity(price));
      setTick((t) => t + 1);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running, assetIdx, strategyIdx]);

  const t = trader.current;
  const price = t.lastPrice();
  const eq = t.equity(price);
  const pnl = eq / STARTING_CASH - 1;
  const recent: Trade[] = t.trades.slice(-8).reverse();

  const runBacktest = () => {
    const closes = new PriceFeed(asset, 12345).series(2000);
    setBt(backtest(closes, strategy, risk, STARTING_CASH));
  };

  const reset = () => {
    setRunning(false);
    newSession();
    setTick((x) => x + 1);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>AutoTrader</Text>
        <Text style={styles.banner}>Paper trading on a simulated market. No real money or orders.</Text>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.muted}>{asset.symbol} · {asset.name}</Text>
              <Text style={styles.big}>{money(price)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.muted}>Bot {running ? 'running' : 'stopped'}</Text>
              <Switch value={running} onValueChange={setRunning} />
            </View>
          </View>
          <Sparkline values={t.closes} color="#4f9cf9" window={MAX_BARS} />
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Portfolio</Text>
          <View style={styles.rowBetween}>
            <Stat label="Equity" value={money(eq)} />
            <Stat label="P&L" value={pct(pnl)} color={pnl >= 0 ? '#3ecf8e' : '#ff6b6b'} />
            <Stat label="Position" value={t.qty > 0 ? `${t.qty.toPrecision(4)} @ ${money(t.entryPrice)}` : 'flat'} />
          </View>
          <Sparkline values={equity.current} color={pnl >= 0 ? '#3ecf8e' : '#ff6b6b'} window={MAX_BARS} />
          <Pressable onPress={reset} style={styles.secondaryBtn}><Text style={styles.secondaryText}>Reset session</Text></Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Market</Text>
          <View style={styles.wrap}>
            {ASSETS.map((a, i) => <Chip key={a.symbol} label={a.symbol} active={i === assetIdx} onPress={() => { setRunning(false); setAssetIdx(i); }} />)}
          </View>
          <Text style={[styles.h2, { marginTop: 12 }]}>Strategy</Text>
          <View style={styles.wrap}>
            {STRATEGIES.map((s, i) => <Chip key={s.id} label={s.name} active={i === strategyIdx} onPress={() => { setRunning(false); setStrategyIdx(i); }} />)}
          </View>
          <Text style={styles.muted}>{strategy.description}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Risk controls</Text>
          <View style={styles.rowBetween}>
            <Stepper label="Position size" value={risk.positionSize} step={0.1} min={0.1} max={1} onChange={(v) => setRisk({ ...risk, positionSize: v })} />
            <Stepper label="Stop-loss" value={risk.stopLoss} step={0.01} min={0} max={0.5} onChange={(v) => setRisk({ ...risk, stopLoss: v })} />
            <Stepper label="Take-profit" value={risk.takeProfit} step={0.01} min={0} max={1} onChange={(v) => setRisk({ ...risk, takeProfit: v })} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Recent trades</Text>
          {recent.length === 0 && <Text style={styles.muted}>No trades yet. Turn the bot on.</Text>}
          {recent.map((tr, i) => (
            <View key={i} style={styles.rowBetween}>
              <Text style={{ color: tr.side === 'buy' ? '#4f9cf9' : '#f9a64f', fontWeight: '600' }}>{tr.side.toUpperCase()}</Text>
              <Text style={styles.text}>{money(tr.price)}</Text>
              <Text style={styles.muted}>{tr.reason}</Text>
              <Text style={{ color: (tr.pnl ?? 0) >= 0 ? '#3ecf8e' : '#ff6b6b' }}>{tr.pnl !== undefined ? money(tr.pnl) : ''}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Backtest</Text>
          <Text style={styles.muted}>2,000 simulated bars of {asset.symbol} with the current strategy and risk settings.</Text>
          <Pressable onPress={runBacktest} style={styles.primaryBtn}><Text style={styles.primaryText}>Run backtest</Text></Pressable>
          {bt && (
            <>
              <Sparkline values={bt.equity} color="#b48cff" />
              <View style={styles.rowBetween}>
                <Stat label="Strategy" value={pct(bt.totalReturn)} color={bt.totalReturn >= 0 ? '#3ecf8e' : '#ff6b6b'} />
                <Stat label="Buy & hold" value={pct(bt.buyHoldReturn)} />
                <Stat label="Max drawdown" value={pct(-bt.maxDrawdown)} />
                <Stat label="Win rate" value={`${Math.round(bt.winRate * 100)}% of ${bt.closedTrades}`} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ marginVertical: 6, flexShrink: 1 }}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={[styles.text, { fontWeight: '600' }, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0e1116' },
  container: { padding: 16, paddingBottom: 48 },
  title: { color: '#fff', fontSize: 28, fontWeight: '700', marginTop: 8 },
  banner: { color: '#f9d64f', marginBottom: 12, marginTop: 4 },
  card: { backgroundColor: '#171b22', borderRadius: 14, padding: 14, marginBottom: 12 },
  h2: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 8 },
  big: { color: '#fff', fontSize: 30, fontWeight: '700' },
  text: { color: '#e6e8eb' },
  muted: { color: '#8a93a3', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingVertical: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chart: { height: 90, flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#232a35' },
  chipActive: { backgroundColor: '#4f9cf9' },
  chipText: { color: '#c5cbd5', fontSize: 13 },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  stepper: { alignItems: 'center' },
  stepBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#232a35', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#fff', fontSize: 18 },
  stepValue: { color: '#fff', width: 46, textAlign: 'center' },
  primaryBtn: { backgroundColor: '#4f9cf9', borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10 },
  primaryText: { color: '#fff', fontWeight: '600' },
  secondaryBtn: { borderColor: '#2c3440', borderWidth: 1, borderRadius: 10, padding: 10, alignItems: 'center', marginTop: 10 },
  secondaryText: { color: '#c5cbd5' },
});
