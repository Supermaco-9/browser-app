// Build injected JS to auto-fill login form with given credentials.
export function buildAutoFillJS(username: string, password: string): string {
  const u = JSON.stringify(username);
  const p = JSON.stringify(password);
  return `
(function() {
  try {
    function setVal(el, val) {
      if (!el) return false;
      el.focus();
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    // username field
    const userSelectors = ['input[type="text"]', 'input[type="email"]', 'input[type="tel"]', 'input[name*="user" i]', 'input[name*="login" i]', 'input[id*="user" i]', 'input[placeholder*="usuario" i]', 'input[placeholder*="correo" i]'];
    let userField = null;
    for (const s of userSelectors) {
      const el = document.querySelector(s);
      if (el) { userField = el; break; }
    }
    // password field
    const passField = document.querySelector('input[type="password"]');
    let filled = false;
    if (userField) { setVal(userField, ${u}); filled = true; }
    if (passField) { setVal(passField, ${p}); filled = true; }
    // try submit
    if (filled) {
      setTimeout(function() {
        const btn = document.querySelector('button[type="submit"], input[type="submit"], button[class*="login" i], button[class*="ingresar" i]');
        if (btn) btn.click();
      }, 500);
    }
  } catch (e) {}
})();
true;
`;
}
