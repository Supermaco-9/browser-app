// Injected JS to scrape odds-like numbers from a bookmaker page.
// Posts { type: 'scraped_odds', odds: number[] } to React Native.
export const SCRAPE_ODDS_JS = `
(function() {
  try {
    const odds = new Set();
    // find all text nodes
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walker.nextNode()) {
      const t = (node.nodeValue || '').trim();
      if (/^\\d+[.,]\\d{1,3}$/.test(t)) {
        const v = parseFloat(t.replace(',', '.'));
        if (v >= 1.01 && v <= 200) odds.add(v);
      }
    }
    // also check elements with data-odds or common classes
    document.querySelectorAll('[class*="odd"], [data-odds], [class*="cuota"]').forEach(function(el) {
      const t = (el.innerText || '').trim();
      if (/^\\d+[.,]\\d{1,3}$/.test(t)) {
        const v = parseFloat(t.replace(',', '.'));
        if (v >= 1.01 && v <= 200) odds.add(v);
      }
    });
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scraped_odds', odds: Array.from(odds) }));
    }
  } catch (e) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scrape_error', error: String(e) }));
    }
  }
})();
true;
`;
