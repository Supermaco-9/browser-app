import React from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme';

type Props = {
  url: string;
  onChangeUrl: (u: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
};

export default function AddressBar({ url, onChangeUrl, onSubmit, onBack, onForward, onRefresh, canGoBack, canGoForward }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.navGroup}>
        <TouchableOpacity onPress={onBack} disabled={!canGoBack} style={[styles.navBtn, !canGoBack && styles.disabled]} activeOpacity={0.7}>
          <Text style={styles.navIcon}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onForward} disabled={!canGoForward} style={[styles.navBtn, !canGoForward && styles.disabled]} activeOpacity={0.7}>
          <Text style={styles.navIcon}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.inputWrap}>
        <Text style={styles.lockIcon}>🔒</Text>
        <TextInput
          style={styles.input}
          value={url}
          onChangeText={onChangeUrl}
          onSubmitEditing={onSubmit}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="Buscar o ingresar URL"
          placeholderTextColor={colors.textMuted}
          returnKeyType="go"
        />
      </View>
      <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn} activeOpacity={0.7}>
        <Text style={styles.refreshIcon}>↻</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  navGroup: { flexDirection: 'row', alignItems: 'center' },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tabBg,
    marginHorizontal: 2,
  },
  navIcon: { fontSize: 20, color: colors.text, lineHeight: 22 },
  disabled: { opacity: 0.35 },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tabBg,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    height: 36,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lockIcon: { fontSize: 11, marginRight: 6 },
  input: { flex: 1, fontSize: 13, color: colors.text, paddingVertical: 0 },
  refreshBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  refreshIcon: { fontSize: 18, color: colors.primary, fontWeight: '700' },
});
