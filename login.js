/* AuraBlend sign-in page. After signing in, ?next=page.html sends you back where you came from. */
/* Log in page logic (self-contained).
   BACKEND: this demo keeps accounts in localStorage. When Spring Boot is ready,
   replace the lookup in attemptLogin() with POST /api/auth/login and store the returned token. */
(function () {
  'use strict';
  function nextPage(def) { var n = new URLSearchParams(location.search).get('next'); return n && /^[a-z0-9-]+\.html$/.test(n) ? n : def; }
  if (window.AuraAuth && AuraAuth.user()) { location.replace(nextPage('profile.html')); return; }
  var USERS = 'aurablend_users_v1', SESSION = 'aurablend_session_v1';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('login-form'), emailI = $('email'), pwI = $('password'), emailErr = $('email-err'), pwErr = $('password-err');
  var msg = $('form-msg'), submit = $('submit-btn'), label = $('submit-label'), remember = $('remember'), toastEl = $('toast'), toastTimer;

  function toast(t) {
    toastEl.textContent = t; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function readUsers() { try { var v = JSON.parse(localStorage.getItem(USERS)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function emailMsg(v) {
    if (!v) return 'Enter your email address.';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email address, like name@example.com.';
  }
  function setErr(input, errEl, text) {
    if (text) { errEl.textContent = text; errEl.hidden = false; input.setAttribute('aria-invalid', 'true'); }
    else { errEl.textContent = ''; errEl.hidden = true; input.removeAttribute('aria-invalid'); }
    return !text;
  }
  function showMsg(text, isErr) { msg.textContent = text; msg.className = 'notice' + (isErr ? ' notice--err' : ''); msg.hidden = false; }
  function hideMsg() { msg.hidden = true; msg.textContent = ''; }
  function busy(b) { submit.disabled = b; label.textContent = b ? 'Signing in...' : 'Sign in'; }
  function startSession(user, persist) {
    var s = JSON.stringify({ name: user.name, email: user.email, ts: Date.now() });
    try {
      (persist ? localStorage : sessionStorage).setItem(SESSION, s);
      (persist ? sessionStorage : localStorage).removeItem(SESSION);
      return true;
    } catch (e) { return false; }
  }

  function checkEmail() { return setErr(emailI, emailErr, emailMsg(emailI.value.trim())); }
  function checkPw() { return setErr(pwI, pwErr, pwI.value ? '' : 'Enter your password.'); }
  emailI.addEventListener('blur', function () { if (emailI.value) checkEmail(); });
  emailI.addEventListener('input', function () { if (emailI.hasAttribute('aria-invalid')) checkEmail(); hideMsg(); });
  pwI.addEventListener('input', function () { if (pwI.hasAttribute('aria-invalid')) checkPw(); hideMsg(); });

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

  $('forgot-btn').addEventListener('click', function () {
    showMsg('Password reset will be available once the AuraBlend back end is connected.', false);
  });

  function fail() {
    busy(false);
    showMsg('That email and password do not match an account. Check them and try again, or create an account.', true);
    pwI.focus();
  }
  function attemptLogin(email, pw) {
    var user = readUsers().filter(function (u) { return u.email === email; })[0];
    if (!user) { fail(); return; }
    AuraAuth.hash(user.salt, pw, user.kdf).then(function (h) {
      if (h !== user.hash) { fail(); return; }
      if (!startSession(user, remember.checked)) { busy(false); showMsg('Could not log in: browser storage is blocked.', true); return; }
      toast('Welcome back, ' + String(user.name).split(' ')[0]);
      setTimeout(function () { window.location.href = nextPage('create.html'); }, 900);
    }, function () { busy(false); showMsg('Something went wrong. Please try again.', true); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); hideMsg();
    var okEmail = checkEmail(), okPw = checkPw();
    if (!okEmail || !okPw) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    busy(true);
    attemptLogin(emailI.value.trim().toLowerCase(), pwI.value);
  });
})();
