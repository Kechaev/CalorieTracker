'use strict';
/*
  Accounts live on this device only (GitHub Pages is static, there is no server).
  Passwords are never stored. Only PBKDF2-SHA256(password, random 16-byte salt, 600k iterations) is kept.
  This keeps casual users out of each other's data; it is not protection against someone with full access to the device.
*/
const USERS_KEY = 'calorie.users';
const SESSION_KEY = 'calorie.session';
const LEGACY_KEY = 'calorie-tracker.v1';        // data written by version 1 (before accounts); never modified or deleted
const CLAIMED_KEY = 'calorie.legacyClaimed';
const PBKDF2_ITER = 600000;
const USER_RE = /^[a-z0-9_-]{2,20}$/;
const dataKey = u => `calorie.data.${u}`;

const b64 = bytes => btoa(String.fromCharCode(...bytes));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const cryptoOk = () => !!(window.crypto && crypto.subtle);

function getUsers() { try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; } catch (e) { return {}; } }
function putUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

async function hashPw(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
function sameBytes(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }

async function setPassword(name, pw) {            // creates the account if it does not exist
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPw(pw, salt, PBKDF2_ITER);
  const users = getUsers();
  users[name] = { created: Date.now(), ...(users[name] || {}), salt: b64(salt), hash: b64(hash), iter: PBKDF2_ITER };
  putUsers(users);
}
async function checkPassword(name, pw) {
  const u = getUsers()[name];
  if (!u) { await hashPw(pw, new Uint8Array(16), PBKDF2_ITER); return false; }   // similar timing for unknown names
  return sameBytes(await hashPw(pw, unb64(u.salt), u.iter), unb64(u.hash));
}
function removeUser(name) {
  const users = getUsers(); delete users[name]; putUsers(users);
  localStorage.removeItem(dataKey(name));
  if (localStorage.getItem(SESSION_KEY) === name) localStorage.removeItem(SESSION_KEY);
}

/* ----- data saved by version 1 ----- */
function readLegacy() { try { const s = JSON.parse(localStorage.getItem(LEGACY_KEY)); return s && typeof s === 'object' ? s : null; } catch (e) { return null; } }
function hasUnclaimedLegacy() { try { return !localStorage.getItem(CLAIMED_KEY) && !!readLegacy(); } catch (e) { return false; } }

/* ----- login / register screen ----- */
let authActive = false, authMode = 'login', authUser = '', authForgot = false;
const langToggleHtml = () => `<div class="seg langseg">${['en', 'ru'].map(l => `<button type="button" data-lang="${l}" class="${LANG === l ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div>`;

function showAuth(mode = 'login') { authActive = true; authMode = mode; authForgot = false; document.body.classList.add('no-tabs'); renderAuth(); }

function renderAuth() {
  const reg = authMode === 'register', legacy = reg && hasUnclaimedLegacy();
  view.innerHTML = `
    <div class="authwrap">
      <div class="langtog">${langToggleHtml()}</div>
      <h1 class="center">${t('app.title')}</h1>
      <section class="card">
        <div class="seg" id="amode">
          <button type="button" data-m="login" class="${reg ? '' : 'on'}">${t('auth.login')}</button>
          <button type="button" data-m="register" class="${reg ? 'on' : ''}">${t('auth.register')}</button>
        </div>
        <form id="aform" novalidate>
          <label class="f">${t('auth.username')}
            <input id="a-user" value="${esc(authUser)}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20"></label>
          ${reg ? `<small class="help">${t('auth.userHelp')}</small>` : ''}
          <label class="f">${t('auth.password')}
            <input id="a-pw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}"></label>
          ${reg ? `<label class="f">${t('auth.confirm')}<input id="a-pw2" type="password" autocomplete="new-password"></label>
            <small class="help">${t('auth.pwHelp')}</small>
            ${legacy ? `<label class="chk"><input type="checkbox" id="a-legacy" checked><span>${t('auth.importLegacy')}</span></label>` : ''}` : ''}
          <div class="err" id="a-err"></div>
          <button class="btn primary wide" id="a-go" type="submit">${reg ? t('auth.register') : t('auth.login')}</button>
        </form>
        ${reg ? '' : `<button type="button" class="linkbtn" id="a-forgot">${t('auth.forgot')}</button>`}
        ${!reg && authForgot ? `<div class="forgot"><p>${t('auth.forgotText')}</p>
          <input id="f-user" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="${t('auth.username')}">
          <button type="button" class="btn danger wide" id="f-go" style="margin-top:8px">${t('auth.forgotBtn')}</button></div>` : ''}
      </section>
    </div>`;

  $('#a-user').addEventListener('input', e => { authUser = e.target.value; });
  $('#amode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { authMode = b.dataset.m; authForgot = false; renderAuth(); } };
  $('#aform').addEventListener('submit', e => { e.preventDefault(); submitAuth(); });
  const fg = $('#a-forgot'); if (fg) fg.onclick = () => { authForgot = !authForgot; renderAuth(); };
  const fgo = $('#f-go'); if (fgo) fgo.onclick = forgotRemove;
}

async function submitAuth() {
  const reg = authMode === 'register', err = $('#a-err'), go = $('#a-go');
  const name = $('#a-user').value.trim().toLowerCase(), pw = $('#a-pw').value;
  const fail = key => { err.textContent = t(key); };
  err.textContent = '';
  if (!USER_RE.test(name)) return fail('auth.errUser');
  if (!cryptoOk()) return fail('auth.errCrypto');
  if (reg) {
    if (pw.length < 6) return fail('auth.errPwShort');
    if (pw !== $('#a-pw2').value) return fail('auth.errMatch');
    if (getUsers()[name]) return fail('auth.errTaken');
  }
  const label = go.textContent; go.disabled = true; go.textContent = t('auth.working');
  try {
    if (reg) {
      const importLegacy = !!($('#a-legacy') && $('#a-legacy').checked);
      await setPassword(name, pw);
      await registerData(name, importLegacy);
      enterApp(name);
    } else if (await checkPassword(name, pw)) {
      enterApp(name);
    } else fail('auth.errBad');
  } catch (e) {
    fail('err.save');
  } finally { go.disabled = false; go.textContent = label; }
}

function forgotRemove() {
  const name = $('#f-user').value.trim().toLowerCase();
  if (!getUsers()[name]) return toast(t('auth.noSuch'));
  if (!confirm(t('auth.forgotConfirm', { name }))) return;
  removeUser(name); authForgot = false; authUser = name; toast(t('auth.removed')); renderAuth();
}

function logout() {
  try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  currentUser = null; state = defaultState(); authUser = '';
  showAuth('login');
}
