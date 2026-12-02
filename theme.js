/* AuraBlend theme: follows the device setting (light or dark) until the person picks one with the
   sun/moon button. The choice is remembered in this browser. Loaded in <head> so there is no flash. */
(function () {
  var root = document.documentElement, KEY = 'aurablend-theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function stored() { try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; } }
  function current() { return stored() || (mq && mq.matches ? 'dark' : 'light'); }
  function set(t) { if (t === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme'); }
  set(current());
  /* scroll animations: hide reveal targets before first paint; motion.js shows them. If motion.js
     never runs (blocked or failed), everything is shown again after 2.5 seconds. */
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) {
    root.classList.add('js-motion');
    setTimeout(function () { if (!root.classList.contains('motion-live')) root.classList.remove('js-motion'); }, 2500);
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (!stored()) { set(current()); sync(); } });

  var btn = null;
  function sync() {
    if (!btn) return;
    var d = root.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-pressed', String(d));
    btn.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = d ? 'Light mode' : 'Dark mode';
  }
  document.addEventListener('DOMContentLoaded', function () {
    btn = document.querySelector('.theme-toggle'); if (!btn) return;
    sync();
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      set(next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      sync();
      document.dispatchEvent(new CustomEvent('aura:theme', { detail: next }));
    });
  });
})();
