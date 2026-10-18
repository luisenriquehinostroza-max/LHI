import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useApp } from '../store';
import { Button, C, Card, money, pct, s, signColor, Sparkline } from '../ui';

export default function Watchlist() {
  const { t, watchlist, addSymbol, market, refresh, refreshing, notifGranted } = useApp();
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(null);
  const [width, setWidth] = useState(0);

  const add = () => {
    addSymbol(input);
    setInput('');
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refresh(true)} tintColor={C.muted} />}
    >
      <Text style={s.h1}>{t.tabWatchlist}</Text>
      <View style={s.row}>
        <TextInput
          style={[s.input, { flex: 1 }]}
          value={input}
          onChangeText={setInput}
          placeholder={t.addTicker}
          placeholderTextColor={C.muted}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={add}
        />
        <Button label={t.add} onPress={add} />
      </View>
      {!notifGranted && <Text style={[s.sub, { color: C.warn }]}>{t.notifOff}</Text>}
      <Text style={[s.sub, { fontSize: 12 }]}>{t.alertsNote}</Text>

      {watchlist.map((sym) => {
        const m = market[sym];
        const d = m?.data;
        const chg = d ? d.price / d.prevClose - 1 : 0;
        return (
          <Card key={sym}>
            <Pressable onPress={() => setOpen(open === sym ? null : sym)} style={s.between}>
              <View style={{ flex: 1 }}>
                <Text style={[s.h2, { color: C.accent }]}>{sym}</Text>
                <Text style={[s.sub, { fontSize: 12 }]} numberOfLines={1}>
                  {d?.name || m?.error || '…'}
                </Text>
              </View>
              {d && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[s.mono, { fontSize: 17, fontWeight: '700' }]}>{money(d.price)}</Text>
                  <Text style={[s.mono, { color: signColor(chg) }]}>{pct(chg, 2)}</Text>
                </View>
              )}
            </Pressable>
            {d && (
              <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
                <Sparkline values={d.bars.slice(-90).map((b) => b.close)} width={width} height={40} />
              </View>
            )}
            {open === sym && <AlertEditor sym={sym} price={d?.price} />}
          </Card>
        );
      })}
    </ScrollView>
  );
}

function AlertEditor({ sym, price }) {
  const { t, alerts, setAlert, removeSymbol, requestNotifications } = useApp();
  const cur = alerts[sym] || {};
  const [above, setAbove] = useState(cur.above != null ? String(cur.above) : '');
  const [below, setBelow] = useState(cur.below != null ? String(cur.below) : '');
  const [onTrigger, setOnTrigger] = useState(!!cur.onTrigger);
  const [saved, setSaved] = useState(false);

  const num = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const save = async () => {
    const rule = { above: num(above), below: num(below), onTrigger };
    setAlert(sym, rule);
    if (rule.above != null || rule.below != null || rule.onTrigger) await requestNotifications();
    setSaved(true);
  };

  return (
    <View style={{ gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border }}>
      <Text style={s.label}>{t.alerts}</Text>
      <View style={s.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[s.sub, { fontSize: 12 }]}>{t.above}</Text>
          <TextInput style={s.input} value={above} onChangeText={setAbove} keyboardType="decimal-pad" placeholder={price ? (price * 1.05).toFixed(2) : ''} placeholderTextColor="#55627E" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[s.sub, { fontSize: 12 }]}>{t.below}</Text>
          <TextInput style={s.input} value={below} onChangeText={setBelow} keyboardType="decimal-pad" placeholder={price ? (price * 0.95).toFixed(2) : ''} placeholderTextColor="#55627E" />
        </View>
      </View>
      <View style={s.between}>
        <Text style={[s.body, { flex: 1 }]}>{t.onTrigger}</Text>
        <Switch value={onTrigger} onValueChange={setOnTrigger} />
      </View>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Button label={saved ? '✓' : t.save} onPress={save} />
        </View>
        <Button label={t.remove} kind="ghost" onPress={() => removeSymbol(sym)} />
      </View>
    </View>
  );
}
