/* =====================================================
   AuraBlend - app.js
   Shared logic for every page (vanilla JS, no libraries).
   Pages are chosen with <body data-page="...">.
   The back end (Spring Boot + MySQL, ESP32 over MQTT) comes later:
   places to swap in real calls are marked  // BACKEND:
   ===================================================== */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function hex2(n) { return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0'); }
  function toHex(rgb) { return ('#' + hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2])).toUpperCase(); }
  function esc(n) { return Math.round(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var FINISHES = ['satin', 'matte', 'gloss'];
  var FINISH_LABEL = { satin: 'Satin glow', matte: 'Matte velvet', gloss: 'High gloss' };

  /* ---------- Colour engine ----------
     Three pigments are blended by their share of the total, then the result is
     moved toward a nude base when the total pigment is low (a weaker mix). */
  var PIG = { pink: [228, 96, 140], red: [176, 21, 48], brown: [106, 53, 36] };
  var BASE = [235, 200, 190];

  function mix(p, r, b) {
    var total = p + r + b;
    if (total <= 0) return { hex: toHex(BASE), rgb: BASE, pct: { pink: 0, red: 0, brown: 0 }, total: 0 };
    var avg = [0, 1, 2].map(function (i) { return (PIG.pink[i] * p + PIG.red[i] * r + PIG.brown[i] * b) / total; });
    var strength = clamp(0.35 + total / 160, 0.35, 1);
    var rgb = avg.map(function (v, i) { return BASE[i] + (v - BASE[i]) * strength; });
    return {
      hex: toHex(rgb), rgb: rgb, total: total,
      pct: { pink: esc(p / total * 100), red: esc(r / total * 100), brown: esc(b / total * 100) }
    };
  }
  function lum(hex) { var n = parseInt(String(hex).slice(1), 16); return ((n >> 16 & 255) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114); }

  var NAMES = {
    red: ['Imperial Scarlet', 'Royal Crimson', 'Velvet Ruby', 'Bespoke Garnet'],
    pink: ['Satin Rose', 'Blush Petal', 'Peony Dream', 'Sunset Mauve'],
    brown: ['Warm Cocoa', 'Terracotta Nude', 'Spiced Mocha', 'Caramel Silk'],
    mix: ['Harmony Rosewood', 'Aura Custom Blend', 'Cashmere Berry', 'Velvet Mauve']
  };
  function shadeName(p, r, b) {
    var top = Math.max(p, r, b), total = p + r + b;
    var key = 'mix';
    if (total > 0 && top / total > 0.46) key = top === r ? 'red' : (top === p ? 'pink' : 'brown');
    var list = NAMES[key];
    return list[(p + r * 2 + b * 3) % list.length];
  }

  /* ---------- Lip drawing ---------- */
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
    c = c.map(function (v) { return amt >= 0 ? v + (255 - v) * amt : v * (1 + amt); });
    return toHex(c);
  }
  function drawLips(canvas, hex, finish) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var W = 360, H = 240, k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2 + 6);
    ctx.scale(1.85, 1.85);
    var glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 100);
    glow.addColorStop(0, hex + '44'); glow.addColorStop(1, hex + '00');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fill();
    function upper() {
      ctx.beginPath(); ctx.moveTo(-60, 0);
      ctx.bezierCurveTo(-35, -45, -15, -40, 0, -20); ctx.bezierCurveTo(15, -40, 35, -45, 60, 0);
      ctx.bezierCurveTo(35, -5, 15, -2, 0, -8); ctx.bezierCurveTo(-15, -2, -35, -5, -60, 0); ctx.closePath();
    }
    function lower() {
      ctx.beginPath(); ctx.moveTo(-60, 0);
      ctx.bezierCurveTo(-35, 45, 35, 45, 60, 0); ctx.bezierCurveTo(35, 5, 15, 8, 0, -2);
      ctx.bezierCurveTo(-15, 8, -35, 5, -60, 0); ctx.closePath();
    }
    var g1 = ctx.createLinearGradient(0, -42, 0, 0);
    g1.addColorStop(0, shade(hex, -0.18)); g1.addColorStop(1, shade(hex, 0.04));
    var g2 = ctx.createLinearGradient(0, -4, 0, 40);
    g2.addColorStop(0, shade(hex, -0.06)); g2.addColorStop(0.55, shade(hex, 0.1)); g2.addColorStop(1, shade(hex, -0.12));
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = g1; upper(); ctx.fill();
    ctx.fillStyle = g2; lower(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = shade(hex, -0.45); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-60, 0);
    ctx.bezierCurveTo(-35, -5, -15, -2, 0, -8); ctx.bezierCurveTo(15, -2, 35, -5, 60, 0); ctx.stroke();
    var alpha = finish === 'gloss' ? 0.6 : (finish === 'satin' ? 0.22 : 0);
    if (alpha) {
      ctx.fillStyle = 'rgba(255,255,255,' + alpha + ')';
      ctx.beginPath(); ctx.ellipse(-12, 17, 22, 5.5, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(26, 12, 8, 2.6, -0.25, 0, Math.PI * 2); ctx.fill();
      if (finish === 'gloss') { ctx.beginPath(); ctx.ellipse(-24, -22, 10, 2.8, -0.35, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = 'rgba(20,10,15,.1)'; upper(); ctx.fill(); lower(); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 3D lipstick bridge (lipstick3d.js may load after this file) ---------- */
  function lip3d(node, d) {
    if (!node) return;
    if (d.hex) node.dataset.hex = d.hex;
    if (d.finish) node.dataset.finish = d.finish;
    if (typeof d.extend === 'number') node.dataset.extend = d.extend;
    node.dispatchEvent(new CustomEvent('lip:set', { detail: d }));
  }

  /* ---------- Storage (browser only for now) ---------- */
  // BACKEND: replace with GET/POST /api/shades once Spring Boot + MySQL exist.
  // each logged-in account gets its own keys (see auth.js); guests share the plain ones
  var K = function (b) { return window.AuraAuth ? window.AuraAuth.key(b) : b; };
  var SAVED = K('aurablend_saved_v2'), LEVELS = K('aurablend_levels_v2'), JOBS = K('aurablend_jobs_v2');
  function read(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function savedList() { var v = read(SAVED, []); return Array.isArray(v) ? v.filter(validShade) : []; }
  function validShade(s) { return s && typeof s === 'object' && isFinite(s.p) && isFinite(s.r) && isFinite(s.b); }
  function newId() { return String(Date.now()) + Math.random().toString(36).slice(2, 6); }

  function toast(msg, action) { if (window.AuraToast) window.AuraToast(msg, action); }
  function signedIn() { return !!(window.AuraAuth && window.AuraAuth.user()); }

  /* save one shade; returns false when the same formula is already first in the list */
  function saveShade(s) {
    var list = savedList();
    var dup = list.filter(function (x) { return x.p === s.p && x.r === s.r && x.b === s.b && (x.f || 'satin') === (s.f || 'satin') && x.name === s.name; })[0];
    if (dup) { toast('"' + s.name + '" is already in My Shades', { label: 'View', run: function () { location.href = 'saved.html'; } }); return false; }
    var rec = { id: newId(), name: s.name, hex: mix(s.p, s.r, s.b).hex, p: s.p, r: s.r, b: s.b, f: s.f || 'satin', ts: Date.now() };
    list.unshift(rec);
    if (!write(SAVED, list)) { toast('Could not save: browser storage is blocked'); return false; }
    toast('Saved "' + rec.name + '"' + (signedIn() ? ' to your account' : ' on this device'), { label: 'View', run: function () { location.href = 'saved.html'; } });
    return true;
  }

  var SIGNATURE = [
    { name: 'Royal Crimson', p: 0, r: 70, b: 30, f: 'satin' },
    { name: 'Satin Rose', p: 60, r: 40, b: 0, f: 'satin' },
    { name: 'Warm Cocoa', p: 0, r: 35, b: 65, f: 'matte' },
    { name: 'Blush Mauve', p: 50, r: 50, b: 0, f: 'satin' },
    { name: 'Berry Wine', p: 20, r: 55, b: 25, f: 'gloss' },
    { name: 'Dusty Rose', p: 55, r: 15, b: 30, f: 'matte' },
    { name: 'Spiced Plum', p: 15, r: 45, b: 40, f: 'satin' },
    { name: 'Petal Pink', p: 90, r: 10, b: 0, f: 'gloss' }
  ].map(function (s) { s.hex = mix(s.p, s.r, s.b).hex; return s; });
  window.AB_SIGNATURE = SIGNATURE;

  function query(s) { return 'p=' + s.p + '&r=' + s.r + '&b=' + s.b + '&name=' + encodeURIComponent(s.name) + (s.f ? '&f=' + s.f : ''); }
  function studioUrl(s) { return 'create.html?' + query(s); }
  function machineUrl(s) { return 'machine.html?' + query(s); }
  window.AB_studioUrl = studioUrl;
  function ratioText(s) {
    var m = mix(s.p, s.r, s.b).pct, out = [];
    if (m.pink) out.push('Pink ' + m.pink + '%');
    if (m.red) out.push('Red ' + m.red + '%');
    if (m.brown) out.push('Brown ' + m.brown + '%');
    return out.join(', ') || 'No pigment';
  }
  function mixBar(host, p, r, b) {
    var m = mix(p, r, b).pct;
    host.innerHTML = '';
    [['pink', '#e4608c'], ['red', '#b01530'], ['brown', '#8a4a30']].forEach(function (x) {
      if (!m[x[0]]) return;
      var s = el('span'); s.style.width = m[x[0]] + '%'; s.style.background = x[1]; host.appendChild(s);
    });
  }
  function shareShade(s) {
    var url = new URL(studioUrl(s), location.href).href;
    var text = s.name + ' (' + s.hex + '), a custom lipstick shade I mixed on AuraBlend';
    if (navigator.share) { navigator.share({ title: s.name + ' | AuraBlend', text: text, url: url }).catch(function () {}); return; }
    window.AuraCopy(url).then(function () { toast('Link copied. Anyone with it can open this shade'); }, function () { window.prompt('Copy this link:', url); });
  }
  function param(name) { return new URLSearchParams(window.location.search).get(name); }
  function num(v, d) { var n = parseInt(v, 10); return isNaN(n) ? d : clamp(n, 0, 100); }
  function hasFormula() { return param('p') !== null || param('r') !== null || param('b') !== null; }
  function dot(s, pressed) {
    var b = el('button', 'shade-dot'); b.type = 'button'; b.style.setProperty('--c', s.hex);
    b.setAttribute('aria-label', s.name); b.title = s.name;
    if (pressed != null) b.setAttribute('aria-pressed', String(!!pressed));
    return b;
  }

  /* ---------- Home: hero lipstick with signature shades ---------- */
  function initHome() {
    var stage = $('#hero-stage'), lip = $('#hero-lip'), picker = $('#shade-picker'), go = $('#kh-custom');
    if (!stage || !picker) return;
    var cur = 0, timer = null, dots = [];
    function show(i, fromUser) {
      cur = (i + SIGNATURE.length) % SIGNATURE.length;
      var s = SIGNATURE[cur];
      stage.style.setProperty('--shade', s.hex);
      $('#stage-name').textContent = s.name;
      $('#stage-hex').textContent = s.hex + ', ' + FINISH_LABEL[s.f].toLowerCase();
      if (go) go.href = studioUrl(s);
      var sm = $('#stage-mix'); if (sm) mixBar(sm, s.p, s.r, s.b);
      dots.forEach(function (d, k) { d.setAttribute('aria-pressed', String(k === cur)); });
      lip3d(lip, { hex: s.hex, finish: s.f });
      if (fromUser && timer) { clearInterval(timer); timer = null; }
    }
    SIGNATURE.forEach(function (s, i) {
      var b = dot(s, i === 0);
      b.addEventListener('click', function () { show(i, true); });
      picker.insertBefore(b, go); dots.push(b);
    });
    picker.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      if (!e.target.classList.contains('shade-dot')) return;
      e.preventDefault(); show(cur + (e.key === 'ArrowRight' ? 1 : -1), true); dots[cur].focus();
    });
    show(0);
    if (!reduceMotion) timer = setInterval(function () { if (!document.hidden) show(cur + 1); }, 4200);

    /* moving ribbon of signature shades */
    var mq = $('#marquee');
    if (mq) {
      var html = SIGNATURE.map(function (s) { return '<span class="marquee__item"><i style="--c:' + s.hex + '"></i>' + s.name + '</span>'; }).join('');
      mq.innerHTML = html + html;
    }

    /* "Try it right here" mixer */
    var mx = { p: $('#mx-p'), r: $('#mx-r'), b: $('#mx-b') }, mxLip = $('#mixer-lip');
    if (mx.p) {
      var paintMx = function () {
        var p = +mx.p.value, r = +mx.r.value, b = +mx.b.value, m = mix(p, r, b), name = shadeName(p, r, b);
        $('#mx-pv').textContent = p; $('#mx-rv').textContent = r; $('#mx-bv').textContent = b;
        $('#mx-name').textContent = name; $('#mx-hex').textContent = m.hex + ', ' + ratioText({ p: p, r: r, b: b });
        $('#mx-stage').style.setProperty('--shade', m.hex);
        $('#mx-go').href = studioUrl({ p: p, r: r, b: b, name: name, f: 'satin' });
        lip3d(mxLip, { hex: m.hex, finish: 'satin' });
      };
      [mx.p, mx.r, mx.b].forEach(function (x) { x.addEventListener('input', paintMx); });
      paintMx();
    }
    if (lip) lip.addEventListener('pointerdown', function () { if (timer) { clearInterval(timer); timer = null; } });
  }

  /* ---------- Create (analysis + studio) ---------- */
  function initCreate() {
    var sl = { p: $('#slider-pink'), r: $('#slider-red'), b: $('#slider-brown') };
    var nameInput = $('#shade-name'), canvas = $('#lipCanvas'), lip = $('#studio-lip');
    var finish = 'satin', nameTouched = false;
    var DEFAULT = { p: 30, r: 70, b: 40 };

    function current() { return { p: +sl.p.value, r: +sl.r.value, b: +sl.b.value, f: finish, name: nameInput.value.trim() }; }
    function setFinish(f) {
      if (FINISHES.indexOf(f) === -1) return;
      finish = f;
      $$('#finish-seg [data-finish]').forEach(function (b) { var on = b.getAttribute('data-finish') === f; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    }
    var raf = 0;
    function update() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; paint(); }); }
    function paint() {
      var c = current(), m = mix(c.p, c.r, c.b);
      $('#val-pink').textContent = c.p; $('#val-red').textContent = c.r; $('#val-brown').textContent = c.b;
      $('#shade-hex').textContent = m.hex;
      document.documentElement.style.setProperty('--shade', m.hex);
      var auto = shadeName(c.p, c.r, c.b);
      $('#shade-title').textContent = nameInput.value.trim() || auto;
      if (!nameTouched) nameInput.placeholder = auto;
      mixBar($('#mix-bar'), c.p, c.r, c.b);
      var pc = m.pct, legend = $('#mix-legend');
      legend.innerHTML = '';
      [['Pink', pc.pink, '#e4608c'], ['Red', pc.red, '#b01530'], ['Brown', pc.brown, '#8a4a30']].forEach(function (x) {
        var s = el('span'); var d = el('i'); d.style.background = x[2]; s.appendChild(d); s.appendChild(document.createTextNode(x[0] + ' ' + x[1] + '%')); legend.appendChild(s);
      });
      drawLips(canvas, m.hex, finish);
      lip3d(lip, { hex: m.hex, finish: finish });
      $$('#quick .shade-dot').forEach(function (d, i) { var s = SIGNATURE[i]; d.setAttribute('aria-pressed', String(s.p === c.p && s.r === c.r && s.b === c.b)); });
    }
    function setValues(p, r, b) { sl.p.value = p; sl.r.value = r; sl.b.value = b; update(); }
    function setName(n) { nameInput.value = n || ''; nameTouched = !!n; }

    [sl.p, sl.r, sl.b].forEach(function (s) { s.addEventListener('input', update); });
    $$('#finish-seg [data-finish]').forEach(function (b) {
      b.addEventListener('click', function () { setFinish(b.getAttribute('data-finish')); update(); });
    });
    $('#finish-seg').addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].indexOf(e.key) === -1) return;
      e.preventDefault();
      var i = FINISHES.indexOf(finish) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
      setFinish(FINISHES[(i + 3) % 3]); update(); $('#finish-seg [data-finish="' + finish + '"]').focus();
    });
    nameInput.addEventListener('input', function () { nameTouched = !!nameInput.value.trim(); update(); });
    $('#reset-btn').addEventListener('click', function () { setName(''); setFinish('satin'); setValues(DEFAULT.p, DEFAULT.r, DEFAULT.b); toast('Mix reset'); });

    /* signature quick picks + surprise */
    var quick = $('#quick');
    SIGNATURE.forEach(function (s) {
      var b = dot(s, false);
      b.addEventListener('click', function () { setName(s.name); setFinish(s.f); setValues(s.p, s.r, s.b); });
      quick.appendChild(b);
    });
    $('#surprise-btn').addEventListener('click', function () {
      var p = Math.floor(Math.random() * 80), r = 20 + Math.floor(Math.random() * 80), b = Math.floor(Math.random() * 70);
      setName(''); setFinish(FINISHES[Math.floor(Math.random() * 3)]); setValues(p, r, b);
    });

    function snapshot() {
      var c = current(), m = mix(c.p, c.r, c.b);
      return { name: c.name || shadeName(c.p, c.r, c.b), hex: m.hex, p: c.p, r: c.r, b: c.b, f: c.f };
    }
    $('#save-btn').addEventListener('click', function () { saveShade(snapshot()); });
    $('#dispense-btn').addEventListener('click', function () { window.location.href = machineUrl(snapshot()); });
    $('#share-btn').addEventListener('click', function () { shareShade(snapshot()); });
    $('#hex-btn').addEventListener('click', function () {
      var h = $('#shade-hex').textContent;
      window.AuraCopy(h).then(function () { toast('Copied ' + h); }, function () { toast('Could not copy. The colour code is ' + h); });
    });

    // prefill from URL (Home, Ideas, Saved, shared links)
    if (hasFormula()) {
      sl.p.value = num(param('p'), 0); sl.r.value = num(param('r'), 0); sl.b.value = num(param('b'), 0);
      if (param('name')) setName(String(param('name')).slice(0, 40));
      if (FINISHES.indexOf(param('f')) !== -1) setFinish(param('f'));
    }
    paint();

    /* ----- Image analysis (two fixed boxes: skin and outfit) ----- */
    var video = $('#webcam'), img = $('#upload-preview'), empty = $('#viewer-empty'), viewer = $('#viewer');
    var notice = $('#scan-notice'), emptyText = $('#viewer-empty-text'), chooseBtn = $('#choose-btn');
    var stream = null, mode = 'upload', hasImage = false, objUrl = null;
    var facing = 'user', camMirror = true;                      // 'user' = front camera, 'environment' = back camera
    var barEl = $('#viewer-bar'), changeBtn = $('#change-btn'), flipBtn = $('#flip-btn'), flipLabel = $('#flip-label');
    var zoomCtl = $('#zoom-ctl'), zoomReset = $('#zoom-reset'), pickRow = $('#pickrow'), zoomHint = $('#zoom-hint');
    var skinZone = $('.zone--skin'), outfitZone = $('.zone--outfit');
    var ZONE_DEFAULT = { skin: { x: 0.43, y: 0.34, w: 0.14, h: 0.16 }, outfit: { x: 0.41, y: 0.76, w: 0.18, h: 0.16 } };
    var zones = { skin: Object.assign({}, ZONE_DEFAULT.skin), outfit: Object.assign({}, ZONE_DEFAULT.outfit) };
    var pickTarget = 'skin', view = { z: 1, x: 0, y: 0 }, MAX_ZOOM = 6;
    function say(msg, kind) { notice.textContent = msg; notice.hidden = !msg; notice.className = 'notice' + (kind === 'err' ? ' notice--err' : kind === 'ok' ? ' notice--ok' : ''); }
    function stopCam() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
    function freeUrl() { if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = null; } }
    function photoActive() { return mode === 'upload' && hasImage && !img.hidden; }
    function viewActive() { return photoActive() || (mode === 'cam' && hasImage); }
    // show only the controls that make sense for the current source
    function syncUI() {
      var photo = photoActive(), cam = mode === 'cam' && hasImage;
      barEl.hidden = !(photo || cam);
      changeBtn.hidden = !photo; flipBtn.hidden = !cam; zoomCtl.hidden = !(photo || cam);
      pickRow.hidden = !(photo || cam); zoomHint.hidden = !(photo || cam);
      viewer.classList.toggle('has-photo', photo || cam);
      if (typeof chips !== 'undefined') ['skin', 'outfit'].forEach(function (k) { chips[k].hidden = !(photo || cam) || !chips[k].lastChild.textContent; });   // colour tags belong to the photo only
    }
    function applyZones() {
      [['skin', skinZone], ['outfit', outfitZone]].forEach(function (p) {
        var z = zones[p[0]], el = p[1];
        el.style.left = (z.x * 100) + '%'; el.style.top = (z.y * 100) + '%'; el.style.width = (z.w * 100) + '%'; el.style.height = (z.h * 100) + '%';
      });
    }
    function startCam() {
      stopCam(); video.hidden = true; empty.hidden = false; hasImage = false; resetView(); unlock(); syncUI();
      emptyText.textContent = 'Starting the camera...';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { emptyText.textContent = 'Camera not available'; say('This browser cannot open the camera. Use Upload instead.', 'err'); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }).then(function (s) {
        if (mode !== 'cam') { s.getTracks().forEach(function (t) { t.stop(); }); return; }   // person switched away while waiting
        var st = (s.getVideoTracks()[0] && s.getVideoTracks()[0].getSettings && s.getVideoTracks()[0].getSettings()) || {};
        camMirror = st.facingMode ? st.facingMode === 'user' : facing === 'user';             // only the front camera is shown mirrored
        video.classList.toggle('is-back', !camMirror);
        stream = s; video.srcObject = s; video.hidden = false; empty.hidden = true; hasImage = true; syncUI(); video.play().catch(function () {}); loadDetector();
      }).catch(function () { emptyText.textContent = 'Camera blocked'; say('Camera is blocked or not found. Allow camera access in your browser (it needs a secure https page), or use Upload.', 'err'); });
    }
    function setMode(m) {
      mode = m; hasImage = false; say('');
      $$('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === m)); });
      video.hidden = true; img.hidden = true; empty.hidden = false;
      $('#cam-hint').hidden = m !== 'cam';
      chooseBtn.hidden = m !== 'upload';
      emptyText.textContent = m === 'cam' ? 'Starting the camera...' : 'Upload a photo, or switch to the camera';
      stopCam(); resetView(); syncUI();
      if (m === 'cam') { startCam(); }
      else if (img.getAttribute('src') && objUrl) {
        img.hidden = false; empty.hidden = true; hasImage = true; syncUI(); scheduleRefresh();   // keep the last uploaded photo when switching back
      }
    }
    flipBtn.addEventListener('click', function () {
      facing = facing === 'user' ? 'environment' : 'user';
      flipLabel.textContent = facing === 'user' ? 'Back camera' : 'Front camera';
      flipBtn.setAttribute('aria-label', facing === 'user' ? 'Switch to the back camera' : 'Switch to the front camera');
      startCam();
    });
    changeBtn.addEventListener('click', function () { $('#file-input').click(); });
    $$('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
    $('#file-input').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (!/^image\//.test(f.type)) { say('Please choose an image file (JPG or PNG).', 'err'); return; }
      if (mode !== 'upload') setMode('upload');
      freeUrl(); hasImage = false;
      img.onload = function () {
        resetView(); zones = { skin: Object.assign({}, ZONE_DEFAULT.skin), outfit: Object.assign({}, ZONE_DEFAULT.outfit) }; applyZones();
        img.hidden = false; empty.hidden = true; hasImage = true; syncUI(); scheduleRefresh();
        say('Photo loaded. Pinch to zoom, then tap the photo to move the SKIN or OUTFIT box onto the colour you want. Then scan.');
      };
      img.onerror = function () { img.hidden = true; empty.hidden = false; hasImage = false; syncUI(); say('Could not open that photo. Try a JPG or PNG.', 'err'); };
      objUrl = URL.createObjectURL(f); img.src = objUrl;
    });
    chooseBtn.addEventListener('click', function () { $('#file-input').click(); });
    /* drag a photo onto the viewer */
    viewer.addEventListener('dragover', function (e) { e.preventDefault(); });
    viewer.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
      var dt = new DataTransfer(); dt.items.add(f); var fi = $('#file-input'); fi.files = dt.files; fi.dispatchEvent(new Event('change'));
    });

    /* ----- zoom, pan and tap-to-pick on the uploaded photo ----- */
    function clampView() {
      var vw = viewer.clientWidth, vh = viewer.clientHeight;
      view.z = Math.min(MAX_ZOOM, Math.max(1, view.z));
      view.x = Math.min(0, Math.max(vw - vw * view.z, view.x));
      view.y = Math.min(0, Math.max(vh - vh * view.z, view.y));
    }
    var shown = { z: 1, x: 0, y: 0 };
    function applyView() {
      clampView();
      var vw = viewer.clientWidth, vh = viewer.clientHeight, move = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')';
      img.style.transform = move;
      video.style.transformOrigin = '0 0';
      video.style.transform = move + (camMirror ? ' translate(' + vw + 'px,0) scale(-1,1)' : '');
      if (vw && vh && viewActive()) ['skin', 'outfit'].forEach(function (k) {
        var z = zones[k], cx = ((z.x + z.w / 2) * vw - shown.x) / shown.z * view.z + view.x, cy = ((z.y + z.h / 2) * vh - shown.y) / shown.z * view.z + view.y;
        z.x = clamp(cx / vw - z.w / 2, 0, 1 - z.w); z.y = clamp(cy / vh - z.h / 2, 0, 1 - z.h);
      });
      shown = { z: view.z, x: view.x, y: view.y };
      applyZones();
      zoomReset.textContent = (Math.round(view.z * 10) / 10) + '\u00d7';
      scheduleRefresh();
    }
    function resetView() { view = { z: 1, x: 0, y: 0 }; applyView(); }
    function zoomAt(clientX, clientY, factor) {
      var r = viewer.getBoundingClientRect(), px = clientX - r.left, py = clientY - r.top;
      var nz = Math.min(MAX_ZOOM, Math.max(1, view.z * factor)), k = nz / view.z;
      view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k; view.z = nz; applyView();
    }
    function zoomCentre(factor) { var r = viewer.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, factor); }
    $('#zoom-in').addEventListener('click', function () { zoomCentre(1.4); });
    $('#zoom-out').addEventListener('click', function () { zoomCentre(1 / 1.4); });
    zoomReset.addEventListener('click', resetView);
    viewer.addEventListener('wheel', function (e) {                 // trackpad pinch (or Ctrl + wheel) zooms; plain scrolling still scrolls the page
      if (!viewActive() || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1 / 1.15);
    }, { passive: false });

    var ptrs = {}, gesture = null;
    function ptrList() { return Object.keys(ptrs).map(function (k) { return ptrs[k]; }); }
    function startGesture() {
      var l = ptrList(), r = viewer.getBoundingClientRect();
      if (l.length === 1) gesture = { type: 'pan', sx: l[0].x, sy: l[0].y, ox: view.x, oy: view.y, t: Date.now(), moved: false };
      else if (l.length >= 2) {
        var mx = (l[0].x + l[1].x) / 2 - r.left, my = (l[0].y + l[1].y) / 2 - r.top;
        gesture = { type: 'pinch', d0: Math.max(1, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)), z0: view.z, mx: mx, my: my, ox: view.x, oy: view.y, moved: true };
      } else gesture = null;
    }
    viewer.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('button, .zone')) return;
      if (!viewActive()) return;
      try { viewer.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      startGesture();
    });
    viewer.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId] || !gesture) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var l = ptrList(), r = viewer.getBoundingClientRect();
      if (gesture.type === 'pan' && l.length === 1) {
        var dx = l[0].x - gesture.sx, dy = l[0].y - gesture.sy;
        if (!gesture.moved && Math.hypot(dx, dy) > 6) { gesture.moved = true; viewer.classList.add('is-panning'); }
        if (gesture.moved) { view.x = gesture.ox + dx; view.y = gesture.oy + dy; applyView(); }
      } else if (gesture.type === 'pinch' && l.length >= 2) {
        var d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), nz = Math.min(MAX_ZOOM, Math.max(1, gesture.z0 * d / gesture.d0)), k = nz / gesture.z0;
        var mx = (l[0].x + l[1].x) / 2 - r.left, my = (l[0].y + l[1].y) / 2 - r.top;
        view.z = nz; view.x = mx - (gesture.mx - gesture.ox) * k; view.y = my - (gesture.my - gesture.oy) * k; applyView();
      }
    });
    function endPointer(e) {
      if (!ptrs[e.pointerId]) return;
      var wasTap = gesture && gesture.type === 'pan' && !gesture.moved && e.type === 'pointerup' && Date.now() - gesture.t < 600;
      delete ptrs[e.pointerId];
      viewer.classList.remove('is-panning');
      if (wasTap) { gesture = null; pickAt(e.clientX, e.clientY); return; }
      startGesture();
      if (gesture && gesture.type === 'pan') gesture.moved = true;    // lifting one finger after a pinch must not count as a tap
    }
    viewer.addEventListener('pointerup', endPointer);
    viewer.addEventListener('pointercancel', endPointer);

    // move the chosen dashed box onto the tapped spot, then read the colour under it
    function pickAt(clientX, clientY) {
      var r = viewer.getBoundingClientRect(), fx = (clientX - r.left) / r.width, fy = (clientY - r.top) / r.height, z = zones[pickTarget];
      z.x = Math.min(1 - z.w, Math.max(0, fx - z.w / 2)); z.y = Math.min(1 - z.h, Math.max(0, fy - z.h / 2));
      locked[pickTarget] = true; autoBtn.hidden = mode !== 'cam'; applyZones(); refreshColours();
      say('Picked the ' + pickTarget + ' colour. Tap again to move it, or scan when you are happy.', 'ok');
    }
    $$('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        pickTarget = b.getAttribute('data-pick');
        $$('[data-pick]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      });
    });

    // a small colour tag inside each box shows exactly which colour is being read
    var chips = {};
    [['skin', skinZone], ['outfit', outfitZone]].forEach(function (p) {
      var c = document.createElement('span'); c.className = 'zone__chip'; c.hidden = true; c.innerHTML = '<i></i><b></b>'; p[1].appendChild(c); chips[p[0]] = c;
    });
    function readBoxes(ctx) {
      var cw = ctx.canvas.width, ch = ctx.canvas.height;
      return {
        skin: avg(ctx, cw, ch, zones.skin.x, zones.skin.y, zones.skin.w, zones.skin.h),
        outfit: avg(ctx, cw, ch, zones.outfit.x, zones.outfit.y, zones.outfit.w, zones.outfit.h)
      };
    }
    function showColours(c) {
      ['skin', 'outfit'].forEach(function (k) {
        var hex = toHex(c[k]);
        chips[k].hidden = false; chips[k].style.setProperty('--c', hex); chips[k].lastChild.textContent = hex;
        $('#' + k + '-swatch').style.setProperty('--c', hex); $('#' + k + '-hex').textContent = hex;
      });
    }
    var refreshTimer = 0, held = null;
    function steady(next) {
      if (mode !== 'cam' || !held) return (held = next);
      ['skin', 'outfit'].forEach(function (k) {
        var diff = Math.max.apply(null, next[k].map(function (v, i) { return Math.abs(v - held[k][i]); }));
        if (diff > 24) held[k] = next[k];
        else if (diff > 6) held[k] = held[k].map(function (v, i) { return v + (next[k][i] - v) * 0.3; });
      });
      return held;
    }
    function refreshColours() {
      refreshTimer = 0;
      var cam = mode === 'cam' && hasImage && video.videoWidth;
      if (!cam && (!photoActive() || !img.naturalWidth)) return;
      try { showColours(steady(readBoxes(cam ? capture(video, camMirror) : captureImage()))); } catch (err) { /* ignore a failed read, the scan button reports it */ }
    }
    function scheduleRefresh() { if (!refreshTimer) refreshTimer = window.requestAnimationFrame ? requestAnimationFrame(refreshColours) : setTimeout(refreshColours, 30); }
    window.addEventListener('resize', function () { if (viewActive()) applyView(); });

    // Draw the photo exactly as the viewer shows it (cover crop + the zoom and move the person chose),
    // so the dashed boxes and the sampled pixels are the same place.
    function captureImage() {
      var vw = viewer.clientWidth || 400, vh = viewer.clientHeight || 300, w = img.naturalWidth, h = img.naturalHeight;
      var k = Math.max(vw / w, vh / h), ox = (vw - w * k) / 2, oy = (vh - h * k) / 2;
      var c = $('#processCanvas'), ctx = c.getContext('2d', { willReadFrequently: true });
      c.width = 480; c.height = Math.max(2, Math.round(480 * vh / vw));
      ctx.setTransform(c.width / vw, 0, 0, c.height / vh, 0, 0);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
      ctx.translate(view.x, view.y); ctx.scale(view.z, view.z); ctx.translate(ox, oy); ctx.scale(k, k);
      ctx.drawImage(img, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return ctx;
    }
    // The camera frame exactly as shown: cover crop, zoom, move and mirror. No filters.
    function capture(src, mirrored) {
      var vw = viewer.clientWidth || 400, vh = viewer.clientHeight || 300, w = src.videoWidth, h = src.videoHeight;
      var k = Math.max(vw / w, vh / h), c = $('#processCanvas'), ctx = c.getContext('2d', { willReadFrequently: true });
      c.width = 480; c.height = Math.max(2, Math.round(480 * vh / vw));
      ctx.setTransform(c.width / vw, 0, 0, c.height / vh, 0, 0);
      ctx.translate(view.x, view.y); ctx.scale(view.z, view.z);
      if (mirrored) { ctx.translate(vw, 0); ctx.scale(-1, 1); }
      ctx.drawImage(src, (vw - w * k) / 2, (vh - h * k) / 2, w * k, h * k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return ctx;
    }
    // Average colour of a box, ignoring the darkest 20% and brightest 15% of pixels (shadow, hair, shine).
    function avg(ctx, cw, ch, cx, cy, w, h) {
      var d = ctx.getImageData(Math.round(cw * cx), Math.round(ch * cy), Math.max(2, Math.round(cw * w)), Math.max(2, Math.round(ch * h))).data, px = [];
      for (var i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2], d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114]);
      px.sort(function (a, b) { return a[3] - b[3]; });
      var keep = px.slice(Math.floor(px.length * 0.1), Math.ceil(px.length * 0.9)), t = [0, 0, 0];
      if (!keep.length) keep = px;
      keep.forEach(function (p) { t[0] += p[0]; t[1] += p[1]; t[2] += p[2]; });
      return t.map(function (v) { return v / keep.length; });
    }

    /* colour maths: sRGB -> Lab, then skin depth (ITA) and undertone (hue angle) */
    function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    function lf(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
    function toLab(c) {
      var R = lin(c[0]), G = lin(c[1]), B = lin(c[2]);
      var X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047, Y = R * 0.2126729 + G * 0.7151522 + B * 0.0721750, Z = (R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883;
      return { L: 116 * lf(Y) - 16, a: 500 * (lf(X) - lf(Y)), b: 200 * (lf(Y) - lf(Z)) };
    }
    var DEPTHS = ['very fair', 'fair', 'medium', 'tan', 'brown', 'deep'];
    function depthOf(lab) { var ita = Math.atan2(lab.L - 50, lab.b) * 180 / Math.PI; return ita > 55 ? 0 : ita > 41 ? 1 : ita > 28 ? 2 : ita > 10 ? 3 : ita > -30 ? 4 : 5; }
    function toneOf(lab) { var h = Math.atan2(lab.b, lab.a) * 180 / Math.PI; return h < 52 ? 'cool' : h < 60 ? 'neutral' : 'warm'; }
    var BASE_MIX = { cool: [55, 40, 10], neutral: [35, 50, 20], warm: [15, 60, 40] };
    function suggest(depth, tone, outfit) {
      var base = BASE_MIX[tone].slice(), total = 110 * [0.85, 0.95, 1.05, 1.1, 1.15, 1.2][depth];
      base[0] += (2 - depth) * 4; base[2] += (depth - 2) * 4;
      var chroma = Math.sqrt(outfit.a * outfit.a + outfit.b * outfit.b), hue = (Math.atan2(outfit.b, outfit.a) * 180 / Math.PI + 360) % 360;
      if (outfit.L < 35) total *= 1.1; else if (outfit.L > 75 && chroma < 20) total *= 0.9;
      if (chroma >= 25) { if (hue >= 170 && hue < 300) base[1] += 8; else if (hue >= 345 || hue < 70) base[0] += 8; }
      var s = (base[0] + base[1] + base[2]) || 1;
      return { p: clamp(Math.round(base[0] / s * total), 0, 100), r: clamp(Math.round(base[1] / s * total), 0, 100), b: clamp(Math.round(base[2] / s * total), 0, 100) };
    }

    /* ----- drag the SKIN and OUTFIT boxes (camera or photo) ----- */
    var locked = { skin: false, outfit: false }, autoBtn = $('#auto-btn'), detector = null, detectorAsked = false;
    function moveZone(k, x, y) {
      var z = zones[k];
      z.x = clamp(x, 0, 1 - z.w); z.y = clamp(y, 0, 1 - z.h);
      applyZones(); scheduleRefresh();
    }
    function hold(k) { locked[k] = true; autoBtn.hidden = mode !== 'cam'; }
    [['skin', skinZone], ['outfit', outfitZone]].forEach(function (p) {
      var k = p[0], node = p[1], drag = null;
      node.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        node.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, zx: zones[k].x, zy: zones[k].y };
        hold(k);
      });
      node.addEventListener('pointermove', function (e) {
        if (drag) moveZone(k, drag.zx + (e.clientX - drag.x) / viewer.clientWidth, drag.zy + (e.clientY - drag.y) / viewer.clientHeight);
      });
      ['pointerup', 'pointercancel'].forEach(function (n) { node.addEventListener(n, function () { drag = null; }); });
      node.addEventListener('keydown', function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault(); hold(k); moveZone(k, zones[k].x + d[0] * 0.02, zones[k].y + d[1] * 0.02);
      });
    });
    var last = null, still = 0;
    function unlock() { if (!locked) return; locked.skin = locked.outfit = false; still = 0; last = null; held = null; autoBtn.hidden = true; }
    autoBtn.addEventListener('click', unlock);

    /* ----- face detection: puts SKIN on a cheek and OUTFIT below the chin ----- */
    function loadDetector() {
      if (detectorAsked) return;
      detectorAsked = true;
      var base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      import(base + '/vision_bundle.mjs').then(function (v) {
        return v.FilesetResolver.forVisionTasks(base + '/wasm').then(function (files) {
          return v.FaceDetector.createFromOptions(files, { runningMode: 'VIDEO', baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' } });
        });
      }).then(function (d) { detector = d; }).catch(function () { say('Automatic face finding is not available. Drag the boxes onto your skin and outfit.'); });
    }
    function autoPlace() {
      if (!detector || !video.videoWidth || (locked.skin && locked.outfit)) return;
      var found;
      try { found = detector.detectForVideo(video, performance.now()).detections[0]; } catch (e) { return; }
      if (!found) { still = 0; return; }
      var f = found.boundingBox;
      still = last && Math.hypot(f.originX - last.originX, f.originY - last.originY) < f.width * 0.08 ? still + 1 : 0;
      last = f;
      if (still < 3) return;   // wait until the face holds still
      var vw = viewer.clientWidth, vh = viewer.clientHeight;
      var s = Math.max(vw / video.videoWidth, vh / video.videoHeight);
      var ox = (vw - video.videoWidth * s) / 2, oy = (vh - video.videoHeight * s) / 2;
      function put(k, px, py) {
        if (locked[k]) return;
        var x = (ox + px * s) / vw;
        if (camMirror) x = 1 - x;
        x = (x * vw * view.z + view.x) / vw;
        var y = ((oy + py * s) * view.z + view.y) / vh;
        moveZone(k, x - zones[k].w / 2, y - zones[k].h / 2);
      }
      put('skin', f.originX + f.width * 0.27, f.originY + f.height * 0.62);
      put('outfit', f.originX + f.width * 0.5, f.originY + f.height * 1.75);
      hold('skin'); hold('outfit');
    }

    var scanBtn = $('#scan-btn');
    scanBtn.addEventListener('click', function () {
      var src = mode === 'cam' ? video : img;
      if (!hasImage || (mode === 'cam' && !video.videoWidth)) { say('No picture yet. Turn on the camera or upload a photo first.', 'err'); return; }
      var skin, outfit, ctx;
      try {
        ctx = mode === 'cam' ? capture(src, camMirror) : captureImage();
        var boxes = mode === 'cam' && held ? held : readBoxes(ctx);
        skin = boxes.skin; outfit = boxes.outfit;
      } catch (err) { say('Could not read that image. Try another photo.', 'err'); return; }
      scanBtn.disabled = true;
      viewer.classList.remove('scanning'); void viewer.offsetWidth; viewer.classList.add('scanning');
      setTimeout(function () {
        scanBtn.disabled = false;
        $('#skin-swatch').style.setProperty('--c', toHex(skin)); $('#skin-hex').textContent = toHex(skin);
        $('#outfit-swatch').style.setProperty('--c', toHex(outfit)); $('#outfit-hex').textContent = toHex(outfit);
        var sl2 = toLab(skin), chroma = Math.sqrt(sl2.a * sl2.a + sl2.b * sl2.b);
        if (sl2.L < 25 || sl2.L > 93 || chroma < 8) { say('The SKIN box does not look like skin (too dark, too bright or grey). Move so your forehead or cheek sits inside the SKIN box, then scan again.', 'err'); return; }
        var depth = depthOf(sl2), tone = toneOf(sl2), m = suggest(depth, tone, toLab(outfit));
        setName(''); setValues(m.p, m.r, m.b);
        say('Skin looks ' + DEPTHS[depth] + ' with a ' + tone + ' undertone. Sliders set to ' + m.p + ' pink, ' + m.r + ' red, ' + m.b + ' brown. Fine-tune below.', 'ok');
        if (window.innerWidth <= 960) $('.studio__preview').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        else $('#studio').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }, 600);
    });
    window.addEventListener('pagehide', stopCam);
    window.addEventListener('pageshow', function (e) { if (e.persisted && mode === 'cam') startCam(); });
    applyZones();
    setMode('cam');   // the camera opens as soon as the page loads
    setInterval(function () { if (mode === 'cam' && !document.hidden) { autoPlace(); refreshColours(); } }, 250);
  }

  /* ---------- Ideas ---------- */
  var MOODS = {
    everyday: { label: 'Everyday', p: [25, 55], r: [20, 45], b: [10, 25], f: 'satin', why: 'Soft and easy to wear with most outfits.' },
    office: { label: 'Office', p: [10, 30], r: [25, 45], b: [30, 55], f: 'matte', why: 'Muted, professional, rich without being loud.' },
    date: { label: 'Date night', p: [0, 20], r: [60, 90], b: [10, 35], f: 'gloss', why: 'Deep and confident, made to be noticed.' },
    festive: { label: 'Festive', p: [30, 60], r: [50, 80], b: [0, 15], f: 'gloss', why: 'Bright, warm and photo-ready for celebrations.' },
    nude: { label: 'Soft nude', p: [20, 40], r: [5, 20], b: [30, 50], f: 'satin', why: 'A natural, skin-close finish.' }
  };
  function rnd(a) { return a[0] + Math.floor(Math.random() * (a[1] - a[0] + 1)); }
  function initIdeas() {
    /* shade finder */
    var quiz = $('#quiz'), result = $('#quiz-result'), last = null;
    function val(n) { var c = quiz.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : null; }
    function solve() {
      var tone = val('tone'), mood = MOODS[val('mood')] || MOODS.everyday, level = val('level');
      var mid = function (a) { return (a[0] + a[1]) / 2; };
      var p = mid(mood.p), r = mid(mood.r), b = mid(mood.b);
      if (tone === 'cool') { p += 10; b -= 8; } else if (tone === 'warm') { b += 10; p -= 8; }
      var k = level === 'soft' ? 0.7 : level === 'bold' ? 1.3 : 1;
      r *= k; p *= level === 'bold' ? 0.9 : 1;
      var s = { p: clamp(Math.round(p), 0, 100), r: clamp(Math.round(r), 0, 100), b: clamp(Math.round(b), 0, 100), f: mood.f };
      s.hex = mix(s.p, s.r, s.b).hex; s.name = shadeName(s.p, s.r, s.b);
      var toneTxt = { cool: 'A touch more pink flatters cool undertones.', warm: 'Extra brown warms it up for warm undertones.', neutral: 'Balanced for a neutral undertone.' }[tone];
      result.style.setProperty('--c', s.hex); $('#quiz-swatch').style.setProperty('--c', s.hex);
      $('#quiz-name').textContent = s.name;
      $('#quiz-meta').textContent = s.hex + ', ' + FINISH_LABEL[s.f].toLowerCase() + '. ' + ratioText(s) + '.';
      $('#quiz-why').textContent = mood.why + ' ' + toneTxt;
      $('#quiz-open').href = studioUrl(s);
      last = s;
    }
    quiz.addEventListener('change', solve);
    quiz.addEventListener('submit', function (e) { e.preventDefault(); });
    $('#quiz-save').addEventListener('click', function () { if (last) saveShade(last); });
    solve();

    /* ideas by occasion */
    var grid = $('#idea-grid'), mood = 'everyday', status = $('#idea-status');
    function render() {
      grid.innerHTML = ''; var m = MOODS[mood], used = {};
      for (var i = 0; i < 6; i++) {
        (function (i) {
          var s = { p: rnd(m.p), r: rnd(m.r), b: rnd(m.b), f: FINISHES[i % 3] };
          s.hex = mix(s.p, s.r, s.b).hex; s.name = shadeName(s.p, s.r, s.b);
          used[s.name] = (used[s.name] || 0) + 1; if (used[s.name] > 1) s.name += ' No. ' + used[s.name];
          var card = el('article', 'idea'); card.style.setProperty('--i', i); card.style.setProperty('--c', s.hex);
          card.appendChild(el('div', 'idea__swatch'));
          var body = el('div', 'idea__body');
          body.appendChild(el('h3', '', s.name));
          body.appendChild(el('p', 'small muted', s.hex + ', ' + FINISH_LABEL[s.f].toLowerCase()));
          body.appendChild(el('p', 'idea__why', m.why + ' ' + ratioText(s) + '.'));
          card.appendChild(body);
          var btns = el('div', 'idea__btns');
          var open = el('a', 'btn btn--sm', 'Open in studio'); open.href = studioUrl(s);
          var save = el('button', 'btn btn--sm btn--ghost'); save.type = 'button'; save.innerHTML = icon('heart') + ' Save';
          save.setAttribute('aria-label', 'Save ' + s.name);
          save.addEventListener('click', function () { saveShade(s); });
          btns.appendChild(open); btns.appendChild(save); card.appendChild(btns); grid.appendChild(card);
        })(i);
      }
      status.textContent = 'Showing 6 ' + m.label.toLowerCase() + ' ideas.';
    }
    $$('[data-mood]').forEach(function (b) {
      b.addEventListener('click', function () {
        mood = b.getAttribute('data-mood');
        $$('[data-mood]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        render();
      });
    });
    $('#shuffle-btn').addEventListener('click', render);
    render();
  }

  /* ---------- Saved ---------- */
  function initSaved() {
    var grid = $('#saved-grid'), count = $('#saved-count'), search = $('#saved-search'), sort = $('#saved-sort');
    function tile(s, signature) {
      var t = el('article', 'tile'); t.style.setProperty('--c', s.hex);
      var color = el('div', 'tile__color');
      if (signature) color.appendChild(el('span', 'badge', 'Signature'));
      t.appendChild(color);
      var body = el('div', 'tile__body');
      var name = el('h3', 'tile__name', s.name); body.appendChild(name);
      body.appendChild(el('div', 'tile__meta', ratioText(s)));
      body.appendChild(el('span', 'tile__hex', s.hex + ', ' + (FINISH_LABEL[s.f || 'satin'] || 'Satin glow').toLowerCase()));
      t.appendChild(body);
      var acts = el('div', 'tile__actions');
      var open = el('a', 'btn btn--sm btn--ghost', signature ? 'Customise' : 'Edit'); open.href = studioUrl(s);
      open.setAttribute('aria-label', (signature ? 'Customise ' : 'Edit ') + s.name);
      var go = el('a', 'btn btn--sm', 'Dispense'); go.href = machineUrl(s); go.setAttribute('aria-label', 'Dispense ' + s.name);
      acts.appendChild(open); acts.appendChild(go);
      var share = el('button', 'icon-btn'); share.type = 'button'; share.setAttribute('aria-label', 'Share ' + s.name); share.title = 'Share';
      share.innerHTML = icon('share'); share.addEventListener('click', function () { shareShade(s); });
      acts.appendChild(share);
      if (!signature) {
        var ren = el('button', 'icon-btn'); ren.type = 'button'; ren.setAttribute('aria-label', 'Rename ' + s.name); ren.title = 'Rename';
        ren.innerHTML = icon('edit'); ren.addEventListener('click', function () { rename(s, name); });
        var del = el('button', 'icon-btn'); del.type = 'button'; del.setAttribute('aria-label', 'Delete ' + s.name); del.title = 'Delete';
        del.innerHTML = icon('trash');
        del.addEventListener('click', function () {
          var list = savedList(), idx = -1;
          list.forEach(function (x, i) { if (x.id === s.id) idx = i; });
          if (idx === -1) return;
          var removed = list.splice(idx, 1)[0];
          write(SAVED, list); render();
          toast('Deleted "' + s.name + '"', { label: 'Undo', run: function () { var l = savedList(); l.splice(Math.min(idx, l.length), 0, removed); write(SAVED, l); render(); toast('Restored "' + s.name + '"'); } });
        });
        acts.appendChild(ren); acts.appendChild(del);
      }
      t.appendChild(acts); return t;
    }
    function rename(s, nameEl) {
      var input = el('input'); input.type = 'text'; input.maxLength = 40; input.value = s.name; input.setAttribute('aria-label', 'New name for ' + s.name);
      nameEl.textContent = ''; nameEl.appendChild(input); input.focus(); input.select();
      var done = false;
      function finish(save) {
        if (done) return; done = true;
        var v = input.value.trim().replace(/\s+/g, ' ');
        if (save && v && v !== s.name) {
          var list = savedList(); list.forEach(function (x) { if (x.id === s.id) x.name = v; });
          write(SAVED, list); toast('Renamed to "' + v + '"');
        }
        render();
      }
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); });
      input.addEventListener('blur', function () { finish(true); });
    }
    function render() {
      var all = savedList(), q = search.value.trim().toLowerCase(), by = sort.value;
      var list = all.filter(function (s) { return !q || String(s.name).toLowerCase().indexOf(q) !== -1 || String(s.hex).toLowerCase().indexOf(q.replace(/^#?/, '#')) !== -1; });
      list.sort(function (a, b) {
        if (by === 'old') return (a.ts || 0) - (b.ts || 0);
        if (by === 'name') return String(a.name).localeCompare(String(b.name));
        if (by === 'light') return lum(b.hex) - lum(a.hex);
        if (by === 'dark') return lum(a.hex) - lum(b.hex);
        return (b.ts || 0) - (a.ts || 0);
      });
      grid.innerHTML = '';
      count.textContent = all.length + (all.length === 1 ? ' saved shade.' : ' saved shades.');
      $('#clear-btn').hidden = !all.length; $('#export-btn').hidden = !all.length;
      $('#saved-toolbar .search').hidden = all.length < 2; sort.hidden = all.length < 2;
      if (!all.length) {
        var e = el('div', 'empty'); e.style.gridColumn = '1 / -1';
        e.innerHTML = '<svg class="icon empty__art" aria-hidden="true"><use href="#i-heart"/></svg>';
        e.appendChild(el('h3', '', 'No saved shades yet'));
        e.appendChild(el('p', '', 'Create a shade in the studio and press Save shade. It will appear here.'));
        var a = el('a', 'btn'); a.href = 'create.html'; a.innerHTML = icon('create') + ' Create a shade'; e.appendChild(a); grid.appendChild(e);
      } else if (!list.length) {
        var n = el('div', 'empty'); n.style.gridColumn = '1 / -1';
        n.appendChild(el('h3', '', 'No shades match "' + search.value.trim() + '"'));
        n.appendChild(el('p', '', 'Try another name or colour code.'));
        grid.appendChild(n);
      } else list.forEach(function (s) { grid.appendChild(tile(s, false)); });
    }
    search.addEventListener('input', render); sort.addEventListener('change', render);
    var sig = $('#sig-grid');
    SIGNATURE.forEach(function (s) { sig.appendChild(tile(s, true)); });
    $('#clear-btn').addEventListener('click', function () {
      if (window.confirm('Remove all of your saved shades? This cannot be undone.')) { write(SAVED, []); render(); toast('Collection cleared'); }
    });
    $('#export-btn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify({ app: 'AuraBlend', exportedAt: new Date().toISOString(), savedShades: savedList() }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'aurablend-shades.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      toast('Exported ' + savedList().length + ' shades');
    });
    $('#import-btn').addEventListener('click', function () { $('#import-file').click(); });
    $('#import-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result), items = Array.isArray(data) ? data : (data && data.savedShades) || [];
          var list = savedList(), ids = {}, added = 0;
          list.forEach(function (x) { ids[x.id] = 1; });
          items.filter(validShade).slice(0, 500).forEach(function (x) {
            var s = { id: x.id && !ids[x.id] ? String(x.id) : newId(), name: String(x.name || shadeName(+x.p, +x.r, +x.b)).slice(0, 40),
              p: clamp(Math.round(+x.p), 0, 100), r: clamp(Math.round(+x.r), 0, 100), b: clamp(Math.round(+x.b), 0, 100),
              f: FINISHES.indexOf(x.f) !== -1 ? x.f : 'satin', ts: +x.ts || Date.now() };
            s.hex = mix(s.p, s.r, s.b).hex; ids[s.id] = 1; list.push(s); added++;
          });
          if (!added) { toast('No shades found in that file'); return; }
          write(SAVED, list); render(); toast('Imported ' + added + (added === 1 ? ' shade' : ' shades'));
        } catch (err) { toast('That file is not an AuraBlend export'); }
      };
      rd.readAsText(f);
    });
    render();
  }

  /* ---------- Machine ---------- */
  function initMachine() {
    // BACKEND: levels, status and jobs will come from the ESP32 over MQTT via Spring Boot.
    var levels = read(LEVELS, { pink: 85, red: 62, brown: 90 });
    var running = false, target = null, lip = $('#machine-lip');
    var term = $('#terminal'), bar = $('#progress-bar'), startBtn = $('#start-btn'), status = $('#device-status');
    var stageEls = $$('#stages li'), prog = $('.progress');

    function log(msg, ok) { var p = el('p', ok ? 'ok' : '', msg); term.appendChild(p); term.scrollTop = term.scrollHeight; }
    function renderLevels() {
      ['pink', 'red', 'brown'].forEach(function (k) {
        var c = $('#cart-' + k), v = Math.round(levels[k]);
        c.style.setProperty('--lvl', v + '%'); $('#lvl-' + k).textContent = v < 15 ? 'Low, ' + v + '%' : v + '%';
        c.classList.toggle('cart--low', v < 15);
      });
    }
    function setTarget(s) {
      target = s;
      $('#target-name').textContent = s.name; $('#target-hex').textContent = s.hex + '. ' + ratioText(s) + '.';
      $('#target-color').style.setProperty('--c', s.hex);
      $('#job-stage').style.setProperty('--c', s.hex);
      lip3d(lip, { hex: s.hex, finish: s.f || 'satin', extend: 1 });
    }
    function jobsList() {
      var ul = $('#jobs'), jobs = read(JOBS, []);
      ul.innerHTML = '';
      if (!Array.isArray(jobs) || !jobs.length) { ul.appendChild(el('li', 'muted', 'No jobs yet. Run the simulation to see one here.')); return; }
      jobs.slice(0, 6).forEach(function (j) {
        var li = el('li'); var d = el('i'); d.style.setProperty('--c', j.hex); li.appendChild(d);
        li.appendChild(el('span', '', j.name));
        var t = new Date(j.ts), tm = el('time', '', t.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        tm.dateTime = t.toISOString(); li.appendChild(tm);
        if (isFinite(j.p)) {
          var again = el('button', 'btn btn--sm btn--ghost', 'Again'); again.type = 'button'; again.setAttribute('aria-label', 'Dispense ' + j.name + ' again');
          again.addEventListener('click', function () { if (running) return; setTarget({ name: j.name, hex: j.hex, p: j.p, r: j.r, b: j.b, f: j.f }); run(); });
          li.appendChild(again);
        }
        ul.appendChild(li);
      });
    }
    function setStage(n) { stageEls.forEach(function (li, i) { li.classList.toggle('on', i <= n); }); }

    function run() {
      if (running || !target) return;
      var m = mix(target.p, target.r, target.b).pct;
      var cost = { pink: m.pink * 0.12, red: m.red * 0.12, brown: m.brown * 0.12 };
      var short = ['pink', 'red', 'brown'].filter(function (k) { return cost[k] > 0 && levels[k] - cost[k] < 5; });
      if (short.length) { log('Cannot start: ' + short.join(', ') + ' cartridge too low. Press Refill.'); toast('A cartridge is too low. Refill first.', { label: 'Refill', run: refill }); return; }
      running = true; startBtn.disabled = true; status.textContent = 'Mixing'; $('#status-dot').classList.add('dot--warn');
      bar.style.width = '0%'; prog.setAttribute('aria-valuenow', '0'); setStage(0);
      lip3d(lip, { extend: 0 });
      var steps = [
        [0, 'Formula received: ' + target.name + ' (' + ratioText(target) + ')'],
        [1, 'Pumping micro-doses from the pink, red and brown cartridges...'],
        [2, 'Stirring and warming the mix until smooth...'],
        [3, 'Moulding the lipstick bullet...'],
        [4, 'Done. Lipstick bullet ready (demo colour only).']
      ];
      steps.forEach(function (s, i) {
        setTimeout(function () {
          var pct = Math.round((i + 1) / steps.length * 100);
          setStage(s[0]); bar.style.width = pct + '%'; prog.setAttribute('aria-valuenow', String(pct)); log(s[1], i === steps.length - 1);
          if (i === 1) { ['pink', 'red', 'brown'].forEach(function (k) { levels[k] = Math.max(0, levels[k] - cost[k]); }); write(LEVELS, levels); renderLevels(); }
          if (i === 3) lip3d(lip, { extend: 1 });
          if (i === steps.length - 1) {
            var jobs = read(JOBS, []); if (!Array.isArray(jobs)) jobs = [];
            jobs.unshift({ name: target.name, hex: target.hex, p: target.p, r: target.r, b: target.b, f: target.f || 'satin', ts: Date.now() }); write(JOBS, jobs.slice(0, 20));
            jobsList(); running = false; startBtn.disabled = false; status.textContent = 'Ready'; $('#status-dot').classList.remove('dot--warn'); toast('Dispense finished');
          }
        }, 700 + i * 900);
      });
    }
    function refill() { levels = { pink: 100, red: 100, brown: 100 }; write(LEVELS, levels); renderLevels(); log('Cartridges refilled to 100%.'); toast('Cartridges refilled'); }
    startBtn.addEventListener('click', run);
    $('#refill-btn').addEventListener('click', refill);

    var d = { p: 30, r: 70, b: 0 };
    if (hasFormula()) d = { p: num(param('p'), 0), r: num(param('r'), 0), b: num(param('b'), 0) };
    d.hex = mix(d.p, d.r, d.b).hex; d.name = (param('name') || shadeName(d.p, d.r, d.b)).slice(0, 40);
    d.f = FINISHES.indexOf(param('f')) !== -1 ? param('f') : 'satin';
    setTarget(d); renderLevels(); jobsList();
    log('Controller started in simulation mode. No hardware connected.');
    if (hasFormula()) {
      log('Formula received from the studio.'); setTimeout(run, 900);
      // run once only: drop the formula from the address so a refresh or Back does not dispense again
      try { history.replaceState(null, '', 'machine.html'); } catch (e) {}
    }
  }

  /* ---------- Boot ---------- */
  var page = document.body.getAttribute('data-page');
  var inits = { home: initHome, create: initCreate, ideas: initIdeas, saved: initSaved, machine: initMachine };
  if (inits[page]) inits[page]();
})();
