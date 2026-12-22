import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, Text, ScrollView, Modal, TextInput, TouchableOpacity, Alert, Platform, Animated } from 'react-native';
import { Tab, DEFAULT_URL } from './src/types';
import AddressBar from './src/components/AddressBar';
import TabBar from './src/components/TabBar';
import BrowserView from './src/components/BrowserView';
import { colors, spacing, radius, shadow } from './src/theme';
import { TELEGRAM_WEB_URL, TELEGRAM_INJECT_JS } from './src/telegram';
import { loadCredentials, saveCredential, deleteCredential, Credential } from './src/credentials';
import { parseArb, ArbAlert, bookmakerUrl } from './src/arbs';
import { calcArb, CalcResult, oddsClose } from './src/calculator';
import { SCRAPE_ODDS_JS } from './src/scrape';
import { buildAutoFillJS } from './src/autofill';
import * as Notifications from 'expo-notifications';

let tabCounter = 0;
function newTab(url = DEFAULT_URL): Tab {
  tabCounter += 1;
  return { id: `tab-${tabCounter}`, url, title: 'New Tab', refreshInterval: 0, isLoading: false };
}

type TgMessage = { id: string; text: string; ts: number };
type PanelTab = 'telegram' | 'arbs' | 'calc' | 'verify' | 'creds';

export default function App() {
  const [tabs, setTabs] = useState<Tab[]>([newTab()]);
  const [activeTabId, setActiveTabId] = useState<string>(tabs[0].id);
  const [reloadKeys, setReloadKeys] = useState<Record<string, number>>({});
  const [inputUrl, setInputUrl] = useState<string>(DEFAULT_URL);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [tgMessages, setTgMessages] = useState<TgMessage[]>([]);
  const [arbs, setArbs] = useState<ArbAlert[]>([]);
  const [scrapedOdds, setScrapedOdds] = useState<Record<string, number[]>>({});
  const [lastCalc, setLastCalc] = useState<CalcResult | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<string>('');
  const [showPanel, setShowPanel] = useState(false);
  const [panelTab, setPanelTab] = useState<PanelTab>('telegram');
  const [creds, setCreds] = useState<Credential[]>([]);
  const [showCredModal, setShowCredModal] = useState(false);
  const [credUrl, setCredUrl] = useState('');
  const [credUser, setCredUser] = useState('');
  const [credPass, setCredPass] = useState('');
  const [telegramTabIds, setTelegramTabIds] = useState<Set<string>>(new Set());

  const viewRefs = useRef<Record<string, any>>({});
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setInputUrl(activeTab.url);
    setCanGoBack(false);
    setCanGoForward(false);
  }, [activeTabId]);

  useEffect(() => {
    loadCredentials().then(setCreds);
    Notifications.requestPermissionsAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab.isLoading) {
      progressAnim.setValue(0);
      Animated.timing(progressAnim, { toValue: 1, duration: 1200, useNativeDriver: false }).start();
    } else {
      progressAnim.setValue(0);
    }
  }, [activeTab.isLoading]);

  const updateTab = useCallback((id: string, patch: Partial<Tab>) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const handleNavigationStateChange = useCallback((navState: { url: string; title: string; canGoBack: boolean; canGoForward: boolean }) => {
    if (!activeTabId) return;
    updateTab(activeTabId, { url: navState.url, title: navState.title || 'New Tab' });
    setInputUrl(navState.url);
    setCanGoBack(navState.canGoBack);
    setCanGoForward(navState.canGoForward);
  }, [activeTabId, updateTab]);

  const triggerReload = useCallback((id: string) => {
    setReloadKeys((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  }, []);

  const handleNewTab = useCallback(() => {
    const t = newTab();
    setTabs((prev) => [...prev, t]);
    setActiveTabId(t.id);
  }, []);

  const handleOpenTelegram = useCallback(() => {
    const t = newTab(TELEGRAM_WEB_URL);
    setTabs((prev) => [...prev, t]);
    setTelegramTabIds((prev) => new Set(prev).add(t.id));
    setActiveTabId(t.id);
  }, []);

  const handleCloseTab = useCallback((id: string) => {
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const t = newTab();
        setActiveTabId(t.id);
        return [t];
      }
      if (activeTabId === id) {
        setActiveTabId(remaining[remaining.length - 1].id);
      }
      return remaining;
    });
    setTelegramTabIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
  }, [activeTabId]);

  const handleChangeRefresh = useCallback((id: string, value: number) => {
    updateTab(id, { refreshInterval: value });
  }, [updateTab]);

  const handleSubmitUrl = useCallback(() => {
    let url = inputUrl.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }
    updateTab(activeTabId, { url });
    setInputUrl(url);
  }, [inputUrl, activeTabId, updateTab]);

  const handleRefresh = useCallback(() => {
    triggerReload(activeTabId);
  }, [activeTabId, triggerReload]);

  const openPanel = useCallback((tab: PanelTab) => {
    setPanelTab(tab);
    setShowPanel(true);
  }, []);

  const verifyOdds = useCallback(() => {
    setVerifyStatus('Verificando...');
    openPanel('verify');
    let injected = 0;
    tabs.forEach((t) => {
      if (telegramTabIds.has(t.id)) return;
      const ref = viewRefs.current[t.id];
      if (ref && typeof ref.injectJavaScript === 'function') {
        ref.injectJavaScript(SCRAPE_ODDS_JS);
        injected++;
      }
    });
    if (injected === 0) setVerifyStatus('No hay pestañas de casas abiertas');
  }, [tabs, telegramTabIds, openPanel]);

  const handleTelegramMessage = useCallback((data: string) => {
    let msg: any;
    try { msg = JSON.parse(data); } catch { msg = { type: 'raw', text: data }; }
    if (msg.type === 'tg_ready') return;
    if (msg.type !== 'tg_message') return;
    const text = String(msg.text || '').trim();
    if (!text) return;
    const entry: TgMessage = { id: `m-${Date.now()}-${Math.random()}`, text, ts: Date.now() };
    setTgMessages((prev) => [entry, ...prev].slice(0, 100));

    const arb = parseArb(text);
    if (arb) {
      setArbs((prev) => [arb, ...prev].slice(0, 50));
      if (arb.bets.length >= 2) {
        const o1 = parseFloat(arb.bets[0].odds);
        const o2 = parseFloat(arb.bets[1].odds);
        if (!isNaN(o1) && !isNaN(o2)) {
          const res = calcArb(o1, o2, 100000);
          setLastCalc(res);
          if (res.return1 > 100000 || res.return2 > 100000) {
            Notifications.scheduleNotificationAsync({
              content: { title: 'Arbitraje detectado', body: `${arb.event} — Profit ${res.profitPct}% (ganancia ${res.profit})` },
              trigger: null,
            }).catch(() => {});
            Alert.alert('Arbitraje', `${arb.event}\nProfit: ${res.profitPct}%\nGanancia: ${res.profit}`);
          }
        }
      }
      arb.bets.forEach((b) => {
        const url = bookmakerUrl(b.bookmaker);
        if (url) {
          const t = newTab(url);
          t.refreshInterval = 60;
          setTabs((prev) => [...prev, t]);
        }
      });
      setTimeout(() => { verifyOdds(); }, 8000);
    }

    const lower = text.toLowerCase();
    const urlMatch = text.match(/https?:\/\/[^\s]+/);
    if (urlMatch && !arb) {
      const t = newTab(urlMatch[0]);
      setTabs((prev) => [...prev, t]);
    }
    if (lower.includes('refresh') || lower.includes('actualizar') || lower.includes('recargar')) {
      tabs.forEach((t) => triggerReload(t.id));
    }
  }, [tabs, triggerReload, verifyOdds]);

  const handleBrowserMessage = useCallback((tabId: string, data: string) => {
    let msg: any;
    try { msg = JSON.parse(data); } catch { msg = { type: 'raw', text: data }; }
    if (msg.type === 'tg_ready') return;
    if (msg.type === 'tg_message') {
      handleTelegramMessage(data);
      return;
    }
    if (msg.type === 'scraped_odds') {
      const odds = Array.isArray(msg.odds) ? msg.odds.map((x: any) => Number(x)).filter((n: number) => !isNaN(n)) : [];
      setScrapedOdds((prev) => ({ ...prev, [tabId]: odds }));
      if (arbs.length > 0 && odds.length > 0) {
        const arb = arbs[0];
        const alertOdds = arb.bets.map((b) => parseFloat(b.odds));
        const matches = odds.filter((o: number) => alertOdds.some((ao: number) => oddsClose(o, ao, 0.1)));
        if (matches.length > 0) {
          setVerifyStatus(`Tab ${tabId}: cuotas verificadas (${matches.join(', ')})`);
        } else {
          setVerifyStatus(`Tab ${tabId}: cuotas NO coinciden. Encontradas: ${odds.slice(0,8).join(', ')}`);
        }
      }
      return;
    }
    if (msg.type === 'scrape_error') {
      setVerifyStatus(`Error scraping: ${msg.error}`);
    }
  }, [arbs, handleTelegramMessage]);

  const findCredsForUrl = useCallback((url: string) => {
    try {
      const host = new URL(url).hostname;
      return creds.find((c) => {
        try { return new URL(c.url).hostname === host; } catch { return c.url.includes(host); }
      });
    } catch {
      return creds.find((c) => url.includes(c.url));
    }
  }, [creds]);

  const tryAutoFill = useCallback((tabId: string, url: string) => {
    if (telegramTabIds.has(tabId)) return;
    const c = findCredsForUrl(url);
    if (!c) return;
    const ref = viewRefs.current[tabId];
    if (ref && typeof ref.injectJavaScript === 'function') {
      setTimeout(() => {
        ref.injectJavaScript(buildAutoFillJS(c.username, c.password));
      }, 1500);
    }
  }, [findCredsForUrl, telegramTabIds]);

  const handleSaveCred = useCallback(async () => {
    if (!credUrl || !credUser) {
      Alert.alert('Faltan datos', 'URL y usuario son obligatorios');
      return;
    }
    const c = await saveCredential({ url: credUrl, username: credUser, password: credPass });
    setCreds((prev) => [...prev, c]);
    setShowCredModal(false);
    setCredUrl(''); setCredUser(''); setCredPass('');
  }, [credUrl, credUser, credPass]);

  const intervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  useEffect(() => {
    Object.values(intervalsRef.current).forEach(clearInterval);
    intervalsRef.current = {};
    tabs.forEach((t) => {
      if (t.refreshInterval > 0) {
        intervalsRef.current[t.id] = setInterval(() => {
          triggerReload(t.id);
        }, t.refreshInterval * 1000);
      }
    });
    return () => {
      Object.values(intervalsRef.current).forEach(clearInterval);
      intervalsRef.current = {};
    };
  }, [tabs, triggerReload]);

  const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Browser</Text>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>{tabs.length} pestañas</Text>
        </View>
      </View>
      <TabBar
        tabs={tabs}
        activeTabId={activeTabId}
        onSelect={setActiveTabId}
        onClose={handleCloseTab}
        onNew={handleNewTab}
        onOpenTelegram={handleOpenTelegram}
        onChangeRefresh={handleChangeRefresh}
      />
      <AddressBar
        url={inputUrl}
        onChangeUrl={setInputUrl}
        onSubmit={handleSubmitUrl}
        onBack={() => viewRefs.current[activeTabId]?.goBack()}
        onForward={() => viewRefs.current[activeTabId]?.goForward()}
        onRefresh={handleRefresh}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
      />
      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolbarContent}>
          <TouchableOpacity onPress={() => openPanel('telegram')} style={styles.toolBtn} activeOpacity={0.7}>
            <Text style={styles.toolIcon}>💬</Text>
            <Text style={styles.toolBtnText}>Telegram ({tgMessages.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setCredUrl(activeTab.url); setShowCredModal(true); }} style={styles.toolBtn} activeOpacity={0.7}>
            <Text style={styles.toolIcon}>🔑</Text>
            <Text style={styles.toolBtnText}>Guardar credencial</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openPanel('creds')} style={styles.toolBtn} activeOpacity={0.7}>
            <Text style={styles.toolIcon}>👤</Text>
            <Text style={styles.toolBtnText}>Creds ({creds.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openPanel('arbs')} style={styles.toolBtn} activeOpacity={0.7}>
            <Text style={styles.toolIcon}>📊</Text>
            <Text style={styles.toolBtnText}>Arbs ({arbs.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openPanel('calc')} style={styles.toolBtn} activeOpacity={0.7}>
            <Text style={styles.toolIcon}>🧮</Text>
            <Text style={styles.toolBtnText}>Calculadora</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={verifyOdds} style={[styles.toolBtn, styles.toolBtnPrimary]} activeOpacity={0.7}>
            <Text style={styles.toolIcon}>✅</Text>
            <Text style={[styles.toolBtnText, { color: '#fff' }]}>Verificar cuotas</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
      <View style={styles.webviewContainer}>
        {tabs.map((t) => (
          <View key={t.id} style={[styles.webviewWrapper, t.id !== activeTabId && styles.hidden]}>
            <BrowserView
              ref={(r: any) => { if (r) viewRefs.current[t.id] = r; }}
              url={t.url}
              onNavigationStateChange={t.id === activeTabId ? handleNavigationStateChange : () => {}}
              reloadKey={reloadKeys[t.id] || 0}
              onLoadStart={() => updateTab(t.id, { isLoading: true })}
              onLoadEnd={() => { updateTab(t.id, { isLoading: false }); tryAutoFill(t.id, t.url); }}
              injectedJavaScript={telegramTabIds.has(t.id) ? TELEGRAM_INJECT_JS : undefined}
              onMessage={(data: string) => handleBrowserMessage(t.id, data)}
            />
          </View>
        ))}
      </View>
      {activeTab.isLoading && (
        <View style={styles.loadingTrack}>
          <Animated.View style={[styles.loadingBar, { width: progressWidth }]} />
        </View>
      )}

      <Modal visible={showPanel} animationType="slide" transparent onRequestClose={() => setShowPanel(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Panel de control</Text>
              <TouchableOpacity onPress={() => setShowPanel(false)} style={styles.closeX}>
                <Text style={styles.closeXText}>×</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.segmentScroll} contentContainerStyle={styles.segmentContent}>
              {([
                { key: 'telegram', label: 'Telegram', icon: '💬', count: tgMessages.length },
                { key: 'arbs', label: 'Arbs', icon: '📊', count: arbs.length },
                { key: 'calc', label: 'Calc', icon: '🧮', count: 0 },
                { key: 'verify', label: 'Cuotas', icon: '✅', count: 0 },
                { key: 'creds', label: 'Creds', icon: '👤', count: creds.length },
              ] as { key: PanelTab; label: string; icon: string; count: number }[]).map((s) => (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => setPanelTab(s.key)}
                  style={[styles.segment, panelTab === s.key && styles.segmentActive]}
                  activeOpacity={0.7}
                >
                  <Text style={styles.segmentIcon}>{s.icon}</Text>
                  <Text style={[styles.segmentLabel, panelTab === s.key && styles.segmentLabelActive]}>{s.label}</Text>
                  {s.count > 0 && (
                    <View style={styles.segmentBadge}>
                      <Text style={styles.segmentBadgeText}>{s.count}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView style={styles.panelBody} showsVerticalScrollIndicator={false}>
              {panelTab === 'telegram' && (
                <View>
                  <Text style={styles.sectionTitle}>Mensajes de Telegram</Text>
                  {tgMessages.length === 0 && <Text style={styles.empty}>Sin mensajes aún</Text>}
                  {tgMessages.map((m) => (
                    <View key={m.id} style={styles.msgRow}>
                      <Text style={styles.msgText}>{m.text}</Text>
                      <Text style={styles.msgTs}>{new Date(m.ts).toLocaleTimeString()}</Text>
                    </View>
                  ))}
                </View>
              )}
              {panelTab === 'arbs' && (
                <View>
                  <Text style={styles.sectionTitle}>Arbitrajes detectados</Text>
                  {arbs.length === 0 && <Text style={styles.empty}>Ninguno</Text>}
                  {arbs.map((a, i) => (
                    <View key={i} style={styles.arbCard}>
                      <Text style={styles.arbTitle}>{a.event}</Text>
                      <Text style={styles.arbMeta}>{a.sport} · {a.league} · {a.start}</Text>
                      <Text style={styles.arbProfit}>Profit: {a.profit}</Text>
                      {a.bets.map((b, j) => (
                        <Text key={j} style={styles.arbBet}>
                          {b.bookmaker}: {b.selection} @ {b.odds} — Stake {b.stake}
                        </Text>
                      ))}
                    </View>
                  ))}
                </View>
              )}
              {panelTab === 'calc' && (
                <View>
                  <Text style={styles.sectionTitle}>Calculadora (base 100.000)</Text>
                  {lastCalc ? (
                    <View style={styles.arbCard}>
                      <Text style={styles.arbBet}>Odds: {lastCalc.odds1} / {lastCalc.odds2}</Text>
                      <Text style={styles.arbBet}>Stake 1: {lastCalc.stake1}  →  Retorno: {lastCalc.return1}</Text>
                      <Text style={styles.arbBet}>Stake 2: {lastCalc.stake2}  →  Retorno: {lastCalc.return2}</Text>
                      <Text style={styles.arbProfit}>Profit: {lastCalc.profit} ({lastCalc.profitPct}%)</Text>
                      <Text style={styles.arbMeta}>Arb válido: {lastCalc.isArb ? 'Sí' : 'No'}</Text>
                    </View>
                  ) : <Text style={styles.empty}>Sin cálculo</Text>}
                </View>
              )}
              {panelTab === 'verify' && (
                <View>
                  <Text style={styles.sectionTitle}>Verificación de cuotas</Text>
                  {verifyStatus ? <Text style={styles.arbBet}>{verifyStatus}</Text> : <Text style={styles.empty}>Sin verificar</Text>}
                  {Object.keys(scrapedOdds).map((tid) => (
                    <Text key={tid} style={styles.arbMeta}>{tid}: {scrapedOdds[tid].slice(0,10).join(', ')}</Text>
                  ))}
                </View>
              )}
              {panelTab === 'creds' && (
                <View>
                  <Text style={styles.sectionTitle}>Credenciales guardadas</Text>
                  {creds.length === 0 && <Text style={styles.empty}>Ninguna</Text>}
                  {creds.map((c) => (
                    <View key={c.id} style={styles.msgRow}>
                      <Text style={styles.msgText}>{c.url} — {c.username}</Text>
                      <TouchableOpacity onPress={async () => { await deleteCredential(c.id); setCreds((p) => p.filter((x) => x.id !== c.id)); }}>
                        <Text style={{ color: colors.danger, fontWeight: '600' }}>borrar</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
            <TouchableOpacity onPress={() => setShowPanel(false)} style={styles.closeModal}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showCredModal} animationType="slide" transparent onRequestClose={() => setShowCredModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Guardar credencial</Text>
              <TouchableOpacity onPress={() => setShowCredModal(false)} style={styles.closeX}>
                <Text style={styles.closeXText}>×</Text>
              </TouchableOpacity>
            </View>
            <TextInput placeholder="URL" value={credUrl} onChangeText={setCredUrl} style={styles.input} autoCapitalize="none" placeholderTextColor={colors.textMuted} />
            <TextInput placeholder="Usuario" value={credUser} onChangeText={setCredUser} style={styles.input} autoCapitalize="none" placeholderTextColor={colors.textMuted} />
            <TextInput placeholder="Contraseña" value={credPass} onChangeText={setCredPass} style={styles.input} secureTextEntry placeholderTextColor={colors.textMuted} />
            <TouchableOpacity onPress={handleSaveCred} style={styles.saveBtn}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Guardar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowCredModal(false)} style={styles.closeModal}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700', letterSpacing: 0.3 },
  headerBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  headerBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  toolbar: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  toolbarContent: { paddingHorizontal: spacing.xs, paddingVertical: spacing.xs, gap: spacing.xs, alignItems: 'center' },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.tabBg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  toolBtnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  toolIcon: { fontSize: 13 },
  toolBtnText: { fontSize: 12, color: colors.text, fontWeight: '600' },
  webviewContainer: { flex: 1, backgroundColor: colors.surface },
  webviewWrapper: { flex: 1, position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  hidden: { opacity: 0, pointerEvents: 'none' },
  loadingTrack: { position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: colors.primaryLight },
  loadingBar: { height: 3, backgroundColor: colors.primary },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    maxHeight: '85%',
    ...shadow.card,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  closeX: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.tabBg, alignItems: 'center', justifyContent: 'center' },
  closeXText: { fontSize: 18, color: colors.textSecondary, lineHeight: 20 },
  segmentScroll: { flexGrow: 0, marginBottom: spacing.sm },
  segmentContent: { gap: spacing.xs, paddingVertical: 2 },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.tabBg,
    gap: 6,
  },
  segmentActive: { backgroundColor: colors.primary },
  segmentIcon: { fontSize: 13 },
  segmentLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  segmentLabelActive: { color: '#fff' },
  segmentBadge: { backgroundColor: colors.danger, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 1 },
  segmentBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  panelBody: { maxHeight: 360 },
  sectionTitle: { fontSize: 12, fontWeight: '700', marginTop: spacing.sm, marginBottom: 4, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  msgRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  msgText: { flex: 1, fontSize: 13, color: colors.text },
  msgTs: { fontSize: 10, color: colors.textMuted, marginLeft: 8 },
  empty: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic', paddingVertical: 8 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 10, marginBottom: 8, fontSize: 14, color: colors.text, backgroundColor: colors.tabBg },
  saveBtn: { backgroundColor: colors.primary, padding: 12, borderRadius: radius.md, alignItems: 'center', marginBottom: 8 },
  closeModal: { backgroundColor: colors.textSecondary, padding: 12, borderRadius: radius.md, alignItems: 'center' },
  arbCard: { backgroundColor: colors.bg, borderRadius: radius.md, padding: spacing.sm, marginBottom: 8, borderLeftWidth: 3, borderLeftColor: colors.primary, ...shadow.soft },
  arbTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  arbMeta: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  arbProfit: { fontSize: 12, fontWeight: '700', color: colors.success, marginTop: 4 },
  arbBet: { fontSize: 11, color: colors.text, marginTop: 2 },
});
