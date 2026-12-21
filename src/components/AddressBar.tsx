import React from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';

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
      <TouchableOpacity onPress={onBack} disabled={!canGoBack} style={[styles.btn, !canGoBack && styles.disabled]}>
        <Text style={styles.btnText}>‹</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onForward} disabled={!canGoForward} style={[styles.btn, !canGoForward && styles.disabled]}>
        <Text style={styles.btnText}>›</Text>
      </TouchableOpacity>
      <TextInput
        style={styles.input}
        value={url}
        onChangeText={onChangeUrl}
        onSubmitEditing={onSubmit}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="Enter URL"
        returnKeyType="go"
      />
      <TouchableOpacity onPress={onRefresh} style={styles.btn}>
        <Text style={styles.btnText}>↻</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: '#f1f3f4', borderBottomWidth: 1, borderBottomColor: '#dadce0' },
  btn: { padding: 6, marginHorizontal: 2 },
  btnText: { fontSize: 20, color: '#202124' },
  disabled: { opacity: 0.3 },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, fontSize: 14, marginHorizontal: 4 },
});
