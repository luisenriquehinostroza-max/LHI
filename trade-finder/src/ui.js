import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

export const C = {
  bg: '#0B1220',
  card: '#131C2E',
  cardAlt: '#1A2540',
  border: '#24304A',
  text: '#E8EDF7',
  muted: '#8A97B0',
  accent: '#3B82F6',
  up: '#22C55E',
  down: '#EF4444',
  warn: '#F59E0B',
};

export const pct = (x, digits = 1) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(digits)}%`;
export const money = (x) => `$${x.toFixed(2)}`;
export const date = (t) => new Date(t).toISOString().slice(0, 10);
export const signColor = (x) => (x > 0 ? C.up : x < 0 ? C.down : C.muted);

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Stat({ label, value, color }) {
  return (
    <View style={s.stat}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, color && { color }]}>{value}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]}>
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, disabled, kind = 'primary' }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        kind === 'ghost' && s.btnGhost,
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      <Text style={[s.btnText, kind === 'ghost' && { color: C.accent }]}>{label}</Text>
    </Pressable>
  );
}

// Minimal line chart. `baseline` draws a dashed reference line (e.g. 1.0 equity).
export function Sparkline({ values, width, height = 48, color, baseline }) {
  if (!values || values.length < 2 || !width) return <View style={{ height }} />;
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (baseline != null) {
    min = Math.min(min, baseline);
    max = Math.max(max, baseline);
  }
  const span = max - min || 1;
  const y = (v) => height - 2 - ((v - min) / span) * (height - 4);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${y(v)}`).join(' ');
  const stroke = color || (values[values.length - 1] >= values[0] ? C.up : C.down);
  return (
    <Svg width={width} height={height}>
      {baseline != null && (
        <Line x1={0} x2={width} y1={y(baseline)} y2={y(baseline)} stroke={C.border} strokeDasharray="4 4" />
      )}
      <Polyline points={pts} fill="none" stroke={stroke} strokeWidth={2} />
    </Svg>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  h1: { color: C.text, fontSize: 26, fontWeight: '700' },
  h2: { color: C.text, fontSize: 18, fontWeight: '700' },
  sub: { color: C.muted, fontSize: 14, lineHeight: 20 },
  body: { color: C.text, fontSize: 15, lineHeight: 21 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { minWidth: '30%', flexGrow: 1, paddingVertical: 4 },
  statLabel: { color: C.muted, fontSize: 12 },
  statValue: { color: C.text, fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: C.cardAlt, borderWidth: 1, borderColor: C.border },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.muted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  btn: { backgroundColor: C.accent, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.accent, paddingVertical: 8 },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  input: { backgroundColor: C.cardAlt, color: C.text, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  label: { color: C.muted, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  badge: { color: C.up, fontSize: 11, fontWeight: '700' },
  mono: { color: C.text, fontVariant: ['tabular-nums'], fontSize: 14 },
  error: { color: C.down, fontSize: 13 },
});
