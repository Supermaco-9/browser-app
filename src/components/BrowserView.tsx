import React, { forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { StyleSheet, Platform, View } from 'react-native';

let WebView: any;
if (Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  WebView = require('react-native-webview').WebView;
}

export type BrowserViewHandle = {
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  injectJavaScript: (js: string) => void;
};

type Props = {
  url: string;
  onNavigationStateChange: (navState: { url: string; title: string; canGoBack: boolean; canGoForward: boolean }) => void;
  reloadKey: number;
  onLoadEnd: () => void;
  onLoadStart: () => void;
  injectedJavaScript?: string;
  onMessage?: (data: string) => void;
  isTelegram?: boolean;
};

const BrowserView = forwardRef<BrowserViewHandle, Props>(function BrowserView({ url, onNavigationStateChange, reloadKey, onLoadEnd, onLoadStart, injectedJavaScript, onMessage, isTelegram }, ref) {
  const wvRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    goBack: () => {
      if (Platform.OS === 'web') { try { iframeRef.current?.contentWindow?.history.back(); } catch (e) {} }
      else wvRef.current?.goBack();
    },
    goForward: () => {
      if (Platform.OS === 'web') { try { iframeRef.current?.contentWindow?.history.forward(); } catch (e) {} }
      else wvRef.current?.goForward();
    },
    reload: () => {
      if (Platform.OS === 'web') {
        if (iframeRef.current) iframeRef.current.src = url;
      } else {
        wvRef.current?.reload();
      }
    },
    injectJavaScript: (js: string) => {
      if (Platform.OS === 'web') {
        try { (0, eval)(js); } catch (e) {}
      } else {
        wvRef.current?.injectJavaScript(js);
      }
    },
  }));

  useEffect(() => {
    if (reloadKey > 0) {
      if (Platform.OS === 'web') {
        if (iframeRef.current) iframeRef.current.src = url + (url.includes('?') ? '&' : '?') + '_r=' + reloadKey;
      } else if (wvRef.current) {
        wvRef.current.reload();
      }
    }
  }, [reloadKey, url]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      onLoadStart();
      const t = setTimeout(() => onLoadEnd(), 500);
      return () => clearTimeout(t);
    }
  }, [url, reloadKey]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webview}>
        {/* @ts-ignore */}
        <iframe
          ref={iframeRef}
          src={url}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="browser"
          onLoad={() => {
            onLoadEnd();
            try {
              const w = iframeRef.current?.contentWindow;
              onNavigationStateChange({ url, title: w?.document?.title || url, canGoBack: true, canGoForward: true });
            } catch (e) {
              onNavigationStateChange({ url, title: url, canGoBack: false, canGoForward: false });
            }
          }}
        />
      </View>
    );
  }

  return (
    <WebView
      ref={wvRef}
      source={{ uri: url }}
      style={styles.webview}
      onNavigationStateChange={onNavigationStateChange}
      onLoadStart={onLoadStart}
      onLoadEnd={onLoadEnd}
      onMessage={(e: any) => onMessage && onMessage(e.nativeEvent.data)}
      injectedJavaScript={injectedJavaScript}
      javaScriptEnabled
      domStorageEnabled
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      startInLoadingState
    />
  );
});

export default BrowserView;

const styles = StyleSheet.create({
  webview: { flex: 1 },
});
