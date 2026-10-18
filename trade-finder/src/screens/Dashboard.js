import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useApp } from '../store';
import { STRATEGIES } from '../engine/strategies';
import { backtest, lastTrigger, qualifies } from '../engine/backtest';
import { C, Card, pct, s, signColor } from '../ui';

export default function Dashboard({ onOpenBacktest }) {
  const { t, market, refresh, refreshing, updatedAt, watchlist } = useApp();

  const rows = useMemo(
    () =>
      STRATEGIES.map((st) => {
        const hits = [];
        for (const sym of watchlist) {
          const m = market[sym];
          if (!m?.ind) continue;
          const ago = lastTrigger(m.ind, st, 3);
          if (ago == null) continue;
          const bt3 = backtest(m.data.bars, st, { years: 3, ind: m.ind });
          const bt1 = backtest(m.data.bars, st, { years: 1, ind: m.ind });
          hits.push({ sym, ago, bt3, ok: qualifies(bt1, bt3) });
        }
        hits.sort((a, b) => a.ago - b.ago || b.bt3.totalReturn - a.bt3.totalReturn);
        return { st, hits };
      }),
    [market, watchlist]
  );

  const errors = watchlist.filter((sym) => market[sym]?.error);
  const loading = Object.keys(market).length === 0;

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refresh(true)} tintColor={C.muted} />}
    >
      <Text style={s.h1}>{t.triggersTitle}</Text>
      <Text style={s.sub}>{t.triggersSub}</Text>
      {updatedAt && (
        <Text style={[s.sub, { fontSize: 12 }]}>
          {t.updated} {new Date(updatedAt).toLocaleTimeString()}
        </Text>
      )}
      {loading && <Text style={s.sub}>{t.loading}</Text>}
      {errors.map((sym) => (
        <Text key={sym} style={s.error}>
          {t.errorPrefix} {sym}: {market[sym].error}
        </Text>
      ))}

      {rows.map(({ st, hits }) => (
        <Card key={st.id}>
          <View style={s.between}>
            <Text style={s.h2}>{st.name}</Text>
            <Text style={[s.sub, { fontSize: 12 }]}>
              {st.level} · {st.side === 'long' ? t.long : t.short}
            </Text>
          </View>
          {hits.length === 0 ? (
            <Text style={s.sub}>{t.noTriggers}</Text>
          ) : (
            <>
              <View style={[s.row, { paddingTop: 4 }]}>
                <Text style={[s.label, { flex: 1.1 }]}>{t.ticker}</Text>
                <Text style={[s.label, { flex: 1.2, textAlign: 'right' }]}>{t.ret3y}</Text>
                <Text style={[s.label, { flex: 0.8, textAlign: 'right' }]}>{t.wl}</Text>
                <Text style={[s.label, { flex: 1.3, textAlign: 'right' }]}>&nbsp;</Text>
              </View>
              {hits.map((h) => (
                <Pressable
                  key={h.sym}
                  onPress={() => onOpenBacktest(h.sym, st.id)}
                  style={({ pressed }) => [s.row, { paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border }, pressed && { opacity: 0.6 }]}
                >
                  <View style={{ flex: 1.1 }}>
                    <Text style={[s.mono, { color: C.accent, fontWeight: '700' }]}>{h.sym}</Text>
                    {h.ok && <Text style={s.badge}>✓ {t.qualifies}</Text>}
                  </View>
                  <Text style={[s.mono, { flex: 1.2, textAlign: 'right', color: signColor(h.bt3.totalReturn) }]}>
                    {pct(h.bt3.totalReturn)}
                  </Text>
                  <Text style={[s.mono, { flex: 0.8, textAlign: 'right' }]}>
                    {h.bt3.wins}/{h.bt3.losses}
                  </Text>
                  <Text style={[s.sub, { flex: 1.3, textAlign: 'right', fontSize: 13 }]}>
                    {h.ago === 0 ? t.today : t.daysAgo(h.ago)}
                  </Text>
                </Pressable>
              ))}
            </>
          )}
        </Card>
      ))}
    </ScrollView>
  );
}
