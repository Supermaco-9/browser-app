// Injected into the Telegram Web WebView to read incoming group messages.
// Posts messages to React Native via window.ReactNativeWebView.postMessage.
export const TELEGRAM_WEB_URL = 'https://web.telegram.org/k/';

export const TELEGRAM_INJECT_JS = `
(function() {
  if (window.__tgReaderInstalled) return;
  window.__tgReaderInstalled = true;

  function extractText(node) {
    try {
      // common selectors for message text in Telegram Web (K & Z)
      const selectors = ['.text-content', '.message-text', '.js-message-text', '[class*="text"]'];
      for (const s of selectors) {
        const el = node.querySelector ? node.querySelector(s) : null;
        if (el && el.innerText && el.innerText.trim()) return el.innerText.trim();
      }
      if (node.innerText && node.innerText.trim()) return node.innerText.trim();
    } catch (e) {}
    return '';
  }

  function post(msg) {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      }
    } catch (e) {}
  }

  // observe new messages
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(m) {
      m.addedNodes.forEach(function(node) {
        if (!node || node.nodeType !== 1) return;
        const txt = extractText(node);
        if (txt && txt.length > 0) {
          // only treat as message if it looks like a chat message container
          const isMsg = (node.getAttribute && (node.getAttribute('data-message-id') || node.className && /message/i.test(node.className)));
          if (isMsg || /message/i.test(node.className || '')) {
            post({ type: 'tg_message', text: txt, ts: Date.now() });
          }
        }
      });
    });
  });

  function start() {
    const root = document.body;
    if (!root) { setTimeout(start, 500); return; }
    observer.observe(root, { childList: true, subtree: true });
    post({ type: 'tg_ready', text: 'Telegram Web reader ready', ts: Date.now() });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
true;
`;
