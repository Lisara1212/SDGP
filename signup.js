/* AuraBlend sign-up page. */
/* Sign up page logic (self-contained).
   BACKEND: this demo keeps accounts in localStorage (password stored as a salted PBKDF2 hash).
   When Spring Boot is ready, replace the save in createAccount() with POST /api/auth/register. */
(function () {
  'use strict';
  if (window.AuraAuth && AuraAuth.user()) { location.replace('profile.html'); return; }
  var USERS = 'aurablend_users_v1', SESSION = 'aurablend_session_v1';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('signup-form'), msg = $('form-msg'), submit = $('submit-btn'), label = $('submit-label'), toastEl = $('toast'), toastTimer;
  var f = {
    name: { input: $('name'), err: $('name-err') },
    email: { input: $('email'), err: $('email-err') },
    password: { input: $('password'), err: $('password-err') },
    confirm: { input: $('confirm'), err: $('confirm-err') },
    terms: { input: $('terms'), err: $('terms-err') }
  };

  function toast(t) {
    toastEl.textContent = t; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function readUsers() { try { var v = JSON.parse(localStorage.getItem(USERS)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function writeUsers(list) { try { localStorage.setItem(USERS, JSON.stringify(list)); return true; } catch (e) { return false; } }
  function makeSalt() {
    var a = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }
  function setErr(key, text) {
    var x = f[key];
    if (text) { x.err.textContent = text; x.err.hidden = false; x.input.setAttribute('aria-invalid', 'true'); }
    else { x.err.textContent = ''; x.err.hidden = true; x.input.removeAttribute('aria-invalid'); }
    return !text;
  }
  function showMsg(text) { msg.textContent = text; msg.hidden = false; }
  function hideMsg() { msg.hidden = true; msg.textContent = ''; }
  function busy(b) { submit.disabled = b; label.textContent = b ? 'Creating account...' : 'Create account'; }

  var rules = {
    name: function () {
      var v = f.name.input.value.trim();
      if (!v) return 'Enter your full name.';
      return v.length < 2 ? 'Your name must be at least 2 characters.' : '';
    },
    email: function () {
      var v = f.email.input.value.trim();
      if (!v) return 'Enter your email address.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email address, like name@example.com.';
    },
    password: function () {
      var v = f.password.input.value;
      if (!v) return 'Create a password.';
      if (v.length < 8) return 'Use at least 8 characters.';
      return (/[A-Za-z]/.test(v) && /\d/.test(v)) ? '' : 'Include at least one letter and one number.';
    },
    confirm: function () {
      var v = f.confirm.input.value;
      if (!v) return 'Confirm your password.';
      return v === f.password.input.value ? '' : 'The passwords do not match.';
    },
    terms: function () { return f.terms.input.checked ? '' : 'Please tick this box to continue.'; }
  };
  function check(key) { return setErr(key, rules[key]()); }

  Object.keys(f).forEach(function (key) {
    var input = f[key].input, evt = key === 'terms' ? 'change' : 'input';
    input.addEventListener(evt, function () {
      if (input.hasAttribute('aria-invalid')) check(key);
      if (key === 'password' && f.confirm.input.value) check('confirm');
      hideMsg();
    });
    if (key !== 'terms') input.addEventListener('blur', function () { if (input.value) check(key); });
  });

  /* password strength meter */
  var meter = $('strength'), hint = $('pw-hint');
  var LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  f.password.input.addEventListener('input', function () {
    var v = f.password.input.value, s = 0;
    if (v.length >= 8) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v)) s++;
    if (v.length && v.length < 8) s = Math.min(s, 1);
    if (!v) s = 0;
    meter.setAttribute('data-level', String(s));
    hint.textContent = v ? 'Password strength: ' + LABELS[s] + '. Use 8 or more characters with at least one letter and one number.'
                         : 'Use 8 or more characters with at least one letter and one number.';
  });

  Array.prototype.forEach.call(document.querySelectorAll('.pw-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var input = $(btn.getAttribute('data-for')), show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.querySelector('.i-show').toggleAttribute('hidden', show);
      btn.querySelector('.i-hide').toggleAttribute('hidden', !show);
    });
  });

  function createAccount(name, email, pw) {
    var users = readUsers();
    if (users.some(function (u) { return u.email === email; })) {
      busy(false);
      setErr('email', 'An account with this email already exists. Try logging in instead.');
      f.email.input.focus();
      return;
    }
    var salt = makeSalt();
    AuraAuth.hash(salt, pw, 'p1').then(function (hash) {
      var rec = { id: String(Date.now()), name: name, email: email, salt: salt, hash: hash, kdf: 'p1', ts: Date.now() };
      if (new URLSearchParams(location.search).get('interest') === 'machine') rec.machine = { requested: true, ts: Date.now() };
      users.push(rec);
      if (!writeUsers(users)) { busy(false); showMsg('Could not create the account: browser storage is blocked.'); return; }
      try { localStorage.setItem(SESSION, JSON.stringify({ name: name, email: email, ts: Date.now() })); sessionStorage.removeItem(SESSION); } catch (e) {}
      toast('Account created. Welcome, ' + name.split(' ')[0]);
      setTimeout(function () { window.location.href = 'create.html'; }, 1000);
    }, function () { busy(false); showMsg('Something went wrong. Please try again.'); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); hideMsg();
    var ok = true;
    ['name', 'email', 'password', 'confirm', 'terms'].forEach(function (k) { ok = check(k) && ok; });
    if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    busy(true);
    createAccount(f.name.input.value.trim().replace(/\s+/g, ' '), f.email.input.value.trim().toLowerCase(), f.password.input.value);
  });
})();
