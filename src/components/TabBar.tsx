import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, ScrollView } from 'react-native';
import { Tab, REFRESH_OPTIONS } from '../types';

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
  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, t.id === activeTabId && styles.activeTab]}
            onPress={() => onSelect(t.id)}
          >
            <Text numberOfLines={1} style={styles.tabTitle}>{t.title || 'New Tab'}</Text>
            <TouchableOpacity onPress={() => onClose(t.id)} style={styles.closeBtn}>
              <Text style={styles.closeText}>×</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TouchableOpacity onPress={onNew} style={styles.newBtn}>
        <Text style={styles.newText}>+</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onOpenTelegram} style={styles.tgBtn}>
        <Text style={styles.tgText}>TG</Text>
      </TouchableOpacity>
      <View style={styles.refreshRow}>
        {tabs.find((t) => t.id === activeTabId) && (
          <View style={styles.refreshOpts}>
            <Text style={styles.refreshLabel}>Auto-refresh:</Text>
            {REFRESH_OPTIONS.map((o) => {
              const active = tabs.find((t) => t.id === activeTabId)?.refreshInterval === o.value;
              return (
                <TouchableOpacity
                  key={o.value}
                  onPress={() => onChangeRefresh(activeTabId, o.value)}
                  style={[styles.refreshChip, active && styles.refreshChipActive]}
                >
                  <Text style={[styles.refreshChipText, active && styles.refreshChipTextActive]}>{o.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#e8eaed', borderBottomWidth: 1, borderBottomColor: '#dadce0' },
  scroll: { flexGrow: 0 },
  tab: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10, margin: 4, borderRadius: 8, backgroundColor: '#fff', maxWidth: 160 },
  activeTab: { backgroundColor: '#fff', borderBottomWidth: 2, borderBottomColor: '#1a73e8' },
  tabTitle: { flex: 1, fontSize: 12, color: '#202124' },
  closeBtn: { marginLeft: 6, padding: 2 },
  closeText: { fontSize: 14, color: '#5f6368' },
  newBtn: { alignSelf: 'center', padding: 8, margin: 4 },
  newText: { fontSize: 20, color: '#1a73e8', fontWeight: 'bold' },
  tgBtn: { alignSelf: 'center', padding: 8, margin: 4, backgroundColor: '#229ED9', borderRadius: 6 },
  tgText: { fontSize: 12, color: '#fff', fontWeight: 'bold' },
  refreshRow: { paddingHorizontal: 8, paddingBottom: 6 },
  refreshOpts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  refreshLabel: { fontSize: 11, color: '#5f6368', marginRight: 6 },
  refreshChip: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 12, backgroundColor: '#fff', margin: 2 },
  refreshChipActive: { backgroundColor: '#1a73e8' },
  refreshChipText: { fontSize: 11, color: '#5f6368' },
  refreshChipTextActive: { color: '#fff' },
});
