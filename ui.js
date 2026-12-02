/* AuraBlend shared interface: mobile menu, header shadow, back-to-top button, and a toast that
   can carry one action (for example "Undo"). Used by every page. */
(function () {
  'use strict';
  var d = document;

  /* ---------- toast ---------- */
  var timer;
  function toast(msg, action) {
    var t = d.getElementById('toast'); if (!t) return;
    t.innerHTML = '';
    t.appendChild(d.createTextNode(msg));
    if (action && action.label) {
      var b = d.createElement('button'); b.type = 'button'; b.textContent = action.label;
      b.addEventListener('click', function () { t.classList.remove('show'); action.run(); });
      t.appendChild(b);
    }
    t.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { t.classList.remove('show'); }, action ? 6000 : 2800);
  }
  window.AuraToast = toast;

  /* ---------- copy helper ---------- */
  window.AuraCopy = function (text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = d.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      try { d.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); } finally { ta.remove(); }
    });
  };

  /* ---------- mobile menu ---------- */
  var nav = d.getElementById('site-nav'), tog = d.querySelector('.nav-toggle');
  function setMenu(open) {
    if (!nav || !tog) return;
    nav.classList.toggle('is-open', open);
    tog.setAttribute('aria-expanded', String(open));
    tog.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    var use = tog.querySelector('use'); if (use) use.setAttribute('href', '#i-' + (open ? 'close' : 'menu'));
  }
  if (tog) {
    tog.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!nav.classList.contains('is-open')); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); tog.focus(); } });
    d.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target) && !tog.contains(e.target)) setMenu(false); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });
  }

  /* ---------- header shadow + back to top ---------- */
  var header = d.querySelector('.site-header'), top = d.querySelector('.to-top'), ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (top) top.classList.toggle('show', y > 900);
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (top) top.addEventListener('click', function () {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    var m = d.getElementById('main'); if (m) m.focus({ preventScroll: true });
  });

  /* keep the email address in one place (site-config.js) */
  var cfg = window.AURABLEND || {};
  if (cfg.contactEmail) [].forEach.call(d.querySelectorAll('[data-contact-email]'), function (n) {
    if (n.tagName === 'A') n.href = 'mailto:' + cfg.contactEmail;
  });
})();
