/* AuraBlend motion: reveals sections as you scroll, splits headings into rising words, draws the
   step line, counts numbers up, adds a gentle parallax to photos and fills the scroll bar at the top.
   Everything is skipped when the device asks for reduced motion (theme.js never adds .js-motion then). */
(function () {
  'use strict';
  var root = document.documentElement;
  var bar = document.querySelector('.scroll-progress span');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll progress (also shown with reduced motion, it does not move content) ---------- */
  var ticking = false, parallax = [];
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    for (var i = 0; i < parallax.length; i++) {
      var p = parallax[i], r = p.box.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) continue;
      var mid = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;          // -1 .. 1 around the centre
      p.img.style.translate = '0 ' + (mid * -p.amt).toFixed(1) + 'px';
    }
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);

  if (reduce || !root.classList.contains('js-motion') || !('IntersectionObserver' in window)) {
    root.classList.remove('js-motion'); onScroll(); return;
  }
  root.classList.add('motion-live');

  /* ---------- split headings into words that rise into place ---------- */
  function split(h) {
    if (h.dataset.splitDone) return;
    h.dataset.splitDone = '1';
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.textContent = '';
    words.forEach(function (w, i) {
      var o = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true');
      var inner = document.createElement('span'); inner.textContent = w; inner.style.transitionDelay = (i * 55) + 'ms'; inner.style.animationDelay = (150 + i * 70) + 'ms';
      o.appendChild(inner); h.appendChild(o);
      if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
  }
  [].forEach.call(document.querySelectorAll('[data-split], .section-head h2, .page-head h1, .about-hero h1, .mixer__copy h2, .split h2, .band h2, .notfound h1'), split);

  /* ---------- reveal on scroll ---------- */
  var SEL = '.reveal, .section-head, .page-head, .split > *, .pain li, .steps li, .feature, .trust article, .values article, .member, .stat, .faq details, .band, .cmp-wrap, .mixer__copy, .mixer__stage, .mosaic > *, .proof, .legal, .quiz, .studio .card, .machine > .card, .grid-2 .card, .auth > *, .hero__copy > *, .hero__visual, .about-hero > *, .notfound > *, .toc, .marquee';
  var els = [].slice.call(document.querySelectorAll(SEL));
  var firstBatch = true;
  var io = new IntersectionObserver(function (entries) {
    var shown = entries.filter(function (e) { return e.isIntersecting; });
    shown.forEach(function (e, i) {
      var el = e.target;
      // stagger items that sit side by side, and the elements visible on first load
      var sibs = el.parentElement ? [].filter.call(el.parentElement.children, function (c) { return els.indexOf(c) !== -1; }) : [];
      var idx = sibs.length > 1 ? sibs.indexOf(el) : (firstBatch ? i : 0);
      el.style.transitionDelay = Math.min(idx, 8) * 90 + 'ms';
      el.classList.add('in');
      io.unobserve(el);
      el.addEventListener('transitionend', function clear() { el.style.transitionDelay = ''; el.removeEventListener('transitionend', clear); });
      count(el);
    });
    firstBatch = false;
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { el.classList.add('rv'); io.observe(el); });

  /* ---------- numbers that count up ---------- */
  function count(scope) {
    [].forEach.call(scope.matches('[data-count]') ? [scope] : scope.querySelectorAll('[data-count]'), function (n) {
      if (n.dataset.counted) return; n.dataset.counted = '1';
      var end = +n.dataset.count, t0 = null, dur = 1400;
      function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        n.textContent = Math.round(end * e);
        if (k < 1) requestAnimationFrame(step);
      }
      n.textContent = '0'; requestAnimationFrame(step);
    });
  }

  /* ---------- gentle parallax on large photos ---------- */
  [].forEach.call(document.querySelectorAll('.split .photo, .mosaic .photo, .about-hero .photo'), function (f) {
    var img = f.querySelector('img'); if (img) { f.classList.add('has-parallax'); parallax.push({ box: f, img: img, amt: f.closest('.mosaic') ? 22 : 34 }); }
  });
  onScroll();
})();
