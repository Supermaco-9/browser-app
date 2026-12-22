import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, ScrollView } from 'react-native';
import { Tab, REFRESH_OPTIONS } from '../types';
import { colors, radius, spacing } from '../theme';

type Props = {
  tabs: Tab[];
  activeTabId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
  onOpenTelegram: () => void;
  onChangeRefresh: (id: string, value: number) => void;
};

export default function TabBar({ tabs, activeTabId, onSelect, onClose, onNew, onOpenTelegram, onChangeRefresh }: Props) {
  const activeTab = tabs.find((t) => t.id === activeTabId);
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {tabs.map((t) => {
            const isActive = t.id === activeTabId;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.tab, isActive && styles.activeTab]}
                onPress={() => onSelect(t.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.tabDot, { backgroundColor: t.isLoading ? colors.warning : (isActive ? colors.primary : colors.textMuted) }]} />
                <Text numberOfLines={1} style={[styles.tabTitle, isActive && styles.activeTabTitle]}>
                  {t.title || 'Nueva pestaña'}
                </Text>
                <TouchableOpacity onPress={() => onClose(t.id)} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.closeText}>×</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity onPress={onNew} style={styles.newBtn} activeOpacity={0.7}>
          <Text style={styles.newText}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onOpenTelegram} style={styles.tgBtn} activeOpacity={0.7}>
          <Text style={styles.tgText}>TG</Text>
        </TouchableOpacity>
      </View>
      {activeTab && (
        <View style={styles.refreshRow}>
          <Text style={styles.refreshLabel}>Auto-refresh</Text>
          <View style={styles.refreshOpts}>
            {REFRESH_OPTIONS.map((o) => {
              const active = activeTab.refreshInterval === o.value;
              return (
                <TouchableOpacity
                  key={o.value}
                  onPress={() => onChangeRefresh(activeTabId, o.value)}
                  style={[styles.refreshChip, active && styles.refreshChipActive]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.refreshChipText, active && styles.refreshChipTextActive]}>{o.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  topRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xs, paddingTop: spacing.xs },
  scroll: { flex: 1 },
  scrollContent: { alignItems: 'center', paddingRight: spacing.xs },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginHorizontal: 3,
    marginVertical: 4,
    borderRadius: radius.md,
    backgroundColor: colors.tabBg,
    maxWidth: 170,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeTab: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  tabTitle: { flex: 1, fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  activeTabTitle: { color: colors.text, fontWeight: '600' },
  closeBtn: { marginLeft: 6, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 14, color: colors.textMuted, lineHeight: 14 },
  newBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
    marginHorizontal: 2,
  },
  newText: { fontSize: 18, color: colors.primary, fontWeight: '700', lineHeight: 20 },
  tgBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    marginHorizontal: 2,
  },
  tgText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  refreshRow: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xs, paddingTop: 2 },
  refreshOpts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  refreshLabel: { fontSize: 10, color: colors.textMuted, marginRight: spacing.sm, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  refreshChip: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: colors.tabBg, margin: 2 },
  refreshChipActive: { backgroundColor: colors.primary },
  refreshChipText: { fontSize: 11, color: colors.textSecondary, fontWeight: '500' },
  refreshChipTextActive: { color: '#fff' },
});
