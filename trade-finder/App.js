import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppProvider, useAppStore } from './src/store';
import { C } from './src/ui';
import Dashboard from './src/screens/Dashboard';
import Backtest from './src/screens/Backtest';
import Watchlist from './src/screens/Watchlist';
import Learn from './src/screens/Learn';

const TABS = [
  { id: 'dashboard', icon: '◎', label: 'tabDashboard' },
  { id: 'backtest', icon: '↺', label: 'tabBacktest' },
  { id: 'watchlist', icon: '★', label: 'tabWatchlist' },
  { id: 'learn', icon: '✎', label: 'tabLearn' },
];

export default function App() {
  const store = useAppStore();
  const [tab, setTab] = useState('dashboard');

  const openBacktest = (symbol, strategyId) => {
    store.setBacktestPreset({ symbol, strategyId });
    setTab('backtest');
  };

  return (
    <SafeAreaProvider>
      <AppProvider value={store}>
        <StatusBar style="light" />
        <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
          <View style={styles.body}>
            {/* Screens stay mounted so their state survives tab switches. */}
            <Screen active={tab === 'dashboard'}>
              <Dashboard onOpenBacktest={openBacktest} />
            </Screen>
            <Screen active={tab === 'backtest'}>
              <Backtest />
            </Screen>
            <Screen active={tab === 'watchlist'}>
              <Watchlist />
            </Screen>
            <Screen active={tab === 'learn'}>
              <Learn />
            </Screen>
          </View>
        </SafeAreaView>
        <SafeAreaView edges={['bottom']} style={styles.tabBar}>
          {TABS.map((x) => (
            <Pressable key={x.id} style={styles.tab} onPress={() => setTab(x.id)}>
              <Text style={[styles.tabIcon, tab === x.id && styles.active]}>{x.icon}</Text>
              <Text style={[styles.tabLabel, tab === x.id && styles.active]}>{store.t[x.label]}</Text>
            </Pressable>
          ))}
        </SafeAreaView>
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Screen({ active, children }) {
  return <View style={[StyleSheet.absoluteFill, !active && styles.hidden]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1 },
  hidden: { display: 'none' },
  tabBar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.border },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 6, gap: 2 },
  tabIcon: { fontSize: 20, color: C.muted },
  tabLabel: { fontSize: 11, color: C.muted, fontWeight: '600' },
  active: { color: C.accent },
});
