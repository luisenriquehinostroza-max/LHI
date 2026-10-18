import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useApp } from '../store';
import { STRATEGIES, strategyById } from '../engine/strategies';
import { backtest, DEFAULT_RULES } from '../engine/backtest';
import { fetchDaily } from '../engine/data';
import { Button, C, Card, Chip, date, money, pct, s, signColor, Sparkline, Stat } from '../ui';

const PERIODS = [1, 3, 5];

export default function Backtest() {
  const { t, lang, backtestPreset } = useApp();
  const [symbol, setSymbol] = useState('V');
  const [strategyId, setStrategyId] = useState('bullish-bursts');
  const [years, setYears] = useState(3);
  const [tp, setTp] = useState(String(DEFAULT_RULES.takeProfit * 100));
  const [sl, setSl] = useState(String(DEFAULT_RULES.stopLoss * 100));
  const [hold, setHold] = useState(String(DEFAULT_RULES.maxHoldDays));
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [width, setWidth] = useState(0);

  const run = async (sym = symbol, sid = strategyId, yrs = years) => {
    const clean = sym.trim().toUpperCase();
    if (!clean) return;
    setBusy(true);
    setError(null);
    try {
      const data = await fetchDaily(clean);
      const rules = {
        takeProfit: Math.max(0.1, parseFloat(tp) || 0) / 100,
        stopLoss: Math.max(0.1, parseFloat(sl) || 0) / 100,
        maxHoldDays: Math.max(1, parseInt(hold, 10) || 1),
      };
      setResult({ sym: clean, name: data.name, strategy: strategyById(sid), years: yrs, ...backtest(data.bars, strategyById(sid), { years: yrs, rules }) });
    } catch (e) {
      setResult(null);
      setError(`${t.errorPrefix} ${clean}: ${e.message || e}`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!backtestPreset) return;
    setSymbol(backtestPreset.symbol);
    setStrategyId(backtestPreset.strategyId);
    run(backtestPreset.symbol, backtestPreset.strategyId, years);
  }, [backtestPreset]);

  const st = strategyById(strategyId);
  const closed = result ? result.trades.filter((x) => !x.open).reverse() : [];

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>{t.tabBacktest}</Text>

      <Card>
        <Text style={s.label}>{t.ticker}</Text>
        <TextInput
          style={s.input}
          value={symbol}
          onChangeText={setSymbol}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => run()}
          placeholder="AAPL"
          placeholderTextColor={C.muted}
        />
        <Text style={s.label}>{t.strategy}</Text>
        <View style={s.wrap}>
          {STRATEGIES.map((x) => (
            <Chip key={x.id} label={x.name} active={x.id === strategyId} onPress={() => setStrategyId(x.id)} />
          ))}
        </View>
        <Text style={s.sub}>{st.desc[lang]}</Text>
        <Text style={s.label}>{t.period}</Text>
        <View style={s.wrap}>
          {PERIODS.map((y) => (
            <Chip key={y} label={`${y}y`} active={y === years} onPress={() => setYears(y)} />
          ))}
        </View>
        <Text style={s.label}>{t.rules}</Text>
        <View style={s.row}>
          <Field label={t.takeProfit} value={tp} onChange={setTp} />
          <Field label={t.stopLoss} value={sl} onChange={setSl} />
          <Field label={t.maxHold} value={hold} onChange={setHold} />
        </View>
        <Button label={busy ? '…' : t.run} onPress={() => run()} disabled={busy} />
      </Card>

      {busy && <ActivityIndicator color={C.muted} />}
      {error && <Text style={s.error}>{error}</Text>}

      {result && !busy && (
        <>
          <Card>
            <Text style={s.h2}>
              {result.sym} · {result.strategy.name} · {result.years}y
            </Text>
            <Text style={s.sub}>{result.name}</Text>
            <View style={s.wrap}>
              <Stat label={t.trades} value={`${result.count}  (${result.wins}/${result.losses})`} />
              <Stat label={t.winRate} value={`${(result.winRate * 100).toFixed(0)}%`} />
              <Stat label={t.avgTrade} value={pct(result.avgReturn)} color={signColor(result.avgReturn)} />
              <Stat label={t.totalReturn} value={pct(result.totalReturn)} color={signColor(result.totalReturn)} />
              <Stat label={t.maxDD} value={`-${(result.maxDrawdown * 100).toFixed(1)}%`} />
              <Stat label={t.buyHold} value={pct(result.buyHold)} color={signColor(result.buyHold)} />
            </View>
            {result.openTrade && (
              <Text style={[s.sub, { color: C.warn }]}>
                {t.openTrade} {date(result.openTrade.entryTime)} @ {money(result.openTrade.entry)}
              </Text>
            )}
          </Card>

          {result.curve.length > 1 && (
            <Card>
              <Text style={s.label}>{t.equity}</Text>
              <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
                <Sparkline values={result.curve.map((p) => p.value)} width={width} height={120} baseline={1} />
              </View>
            </Card>
          )}

          <Card>
            <Text style={s.label}>{t.tradeLog}</Text>
            {closed.length === 0 && <Text style={s.sub}>{t.noTrades}</Text>}
            {closed.map((x) => (
              <View key={x.entryTime} style={[s.between, { paddingVertical: 6, borderTopWidth: 1, borderTopColor: C.border }]}>
                <View>
                  <Text style={s.mono}>
                    {date(x.entryTime)} → {date(x.exitTime)}
                  </Text>
                  <Text style={[s.sub, { fontSize: 12 }]}>
                    {money(x.entry)} → {money(x.exit)} · {x.days}d · {t.reason[x.reason]}
                  </Text>
                </View>
                <Text style={[s.mono, { color: signColor(x.ret), fontWeight: '700' }]}>{pct(x.ret)}</Text>
              </View>
            ))}
          </Card>
          <Text style={[s.sub, { fontSize: 12 }]}>{t.disclaimer}</Text>
        </>
      )}
    </ScrollView>
  );
}

function Field({ label, value, onChange }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={[s.sub, { fontSize: 11 }]} numberOfLines={1}>
        {label}
      </Text>
      <TextInput style={s.input} value={value} onChangeText={onChange} keyboardType="decimal-pad" />
    </View>
  );
}
