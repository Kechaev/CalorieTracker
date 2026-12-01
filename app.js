'use strict';
const VERSION = '2.0.0';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => dkey(new Date());
const r1 = n => Math.round(n * 10) / 10;
const num = v => { v = String(v ?? '').trim().replace(',', '.'); if (v === '') return null; const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
const show = v => (v === null || v === undefined ? '–' : r1(v));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const loc = () => (LANG === 'ru' ? 'ru-RU' : 'en-GB');
const fmtLong = d => cap(d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }));
const monthName = i => cap(new Date(2000, i, 1).toLocaleDateString(loc(), { month: 'long' }));
const monShort = d => d.toLocaleDateString(loc(), { month: 'short' }).replace('.', '');
const wdName = i => cap(new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }));   // 1 Jan 2024 is a Monday

/* ---------- state (localStorage, one key per user) ---------- */
const defaultState = () => ({
  meals: [],   // {name, calories, protein, carbs|null, fats|null, ingredients:[{name,g}], instructions}
  log: {},     // 'YYYY-MM-DD': {entries:[{name,kcal,p,c,f,s}], target:{kcal,protein}}
  body: { height: 175, weight: 75, age: 25, sex: 'male', activity: 1.375, goal: 'maintain' }
});
let state = defaultState(), currentUser = null;

function mergeState(s) {   // accepts v1 data, v2 data and backups (all have the same shape)
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  return { meals: Array.isArray(s.meals) ? s.meals : d.meals, log: s.log && typeof s.log === 'object' ? s.log : d.log, body: { ...d.body, ...(s.body || {}) } };
}
function load() {
  state = defaultState();
  try { const s = JSON.parse(localStorage.getItem(dataKey(currentUser))); if (s) state = mergeState(s); } catch (e) { /* ignore */ }
}
function save() { try { localStorage.setItem(dataKey(currentUser), JSON.stringify(state)); } catch (e) { toast(t('err.save')); } }

/* ---------- targets & colour logic ---------- */
// Buffers (tweak here)
const BUF = { calUnder: 200, calOver: 200, protein: 10 };
const GOALS = {
  bulk:     { kcal: +300, protPerKg: 1.8 },
  maintain: { kcal: 0,    protPerKg: 1.6 },
  cut:      { kcal: -500, protPerKg: 2.2 }
};
function targets(b = state.body) {
  // Mifflin-St Jeor BMR x activity = maintenance; goal adds/subtracts calories
  const bmr = 10 * b.weight + 6.25 * b.height - 5 * b.age + (b.sex === 'male' ? 5 : -161);
  const maint = bmr * b.activity;
  const g = GOALS[b.goal] || GOALS.maintain;
  return { bmr: Math.round(bmr), maint: Math.round(maint), kcal: Math.round((maint + g.kcal) / 10) * 10, protein: Math.round(b.weight * g.protPerKg) };
}
function totals(entries) {
  const t0 = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const e of entries) {
    t0.kcal += (e.kcal || 0) * e.s; t0.p += (e.p || 0) * e.s; t0.c += (e.c || 0) * e.s; t0.f += (e.f || 0) * e.s;
  }
  return t0;
}
const grade = (a, b) => (a && b ? 'green' : a || b ? 'yellow' : 'red');

// Finished day: calories within [-under, +over] AND protein >= goal - 10 (going over on protein is fine)
function dayStatus(tt, tg) {
  const calOk = tt.kcal >= tg.kcal - BUF.calUnder && tt.kcal <= tg.kcal + BUF.calOver;
  return grade(calOk, tt.p >= tg.protein - BUF.protein);
}
// Day in progress: calories OK as long as not over the limit; protein judged against what has been eaten so far
function paceInfo(tt, tg) {
  const frac = Math.min(tt.kcal / tg.kcal, 1);
  return { frac, short: frac * tg.protein - BUF.protein * frac - tt.p };   // short > 0 means behind pace
}
function liveStatus(tt, tg) {
  if (tt.kcal <= 0) return 'none';
  return grade(tt.kcal <= tg.kcal + BUF.calOver, paceInfo(tt, tg).short <= 0);
}
function liveMessage(tt, tg) {
  if (tt.kcal <= 0) return t('msg.start', { kcal: tg.kcal, p: tg.protein });
  const parts = [];
  if (tt.kcal > tg.kcal + BUF.calOver) parts.push(t('msg.over', { n: Math.round(tt.kcal - tg.kcal) }));
  else if (tt.kcal >= tg.kcal - BUF.calUnder) parts.push(t('msg.reached'));
  else parts.push(t('msg.left', { n: Math.round(tg.kcal - tt.kcal) }));
  const { short } = paceInfo(tt, tg);
  parts.push(short > 0 ? t('msg.behind', { n: Math.ceil(short) }) : t('msg.onpace'));
  const s = parts.join(' · ') + '.';
  return cap(s);
}
const entriesOf = k => (state.log[k] && state.log[k].entries) || [];
function touchDay(k) {  // keep a target snapshot so old days keep the goals they were judged against
  const r = state.log[k];
  if (!r) return;
  if (!r.entries.length) delete state.log[k]; else r.target = targets();
}
function statusOf(k) {
  const es = entriesOf(k);
  if (!es.length) return { st: 'none' };
  const tt = totals(es), isToday = k === today();
  const tg = isToday ? targets() : (state.log[k].target || targets());
  return { st: isToday ? liveStatus(tt, tg) : dayStatus(tt, tg), t: tt, tg };
}

/* ---------- CSV ---------- */
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}
const toCSV = rows => rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n') + '\n';
function mealsToCSV() {
  const head = ['name', 'calories', 'protein', 'carbs', 'fats', 'ingredients', 'instructions'];
  const clean = s => String(s).replace(/[;:]/g, ' ').trim();
  return toCSV([head, ...state.meals.map(m => [m.name, m.calories, m.protein, m.carbs ?? '', m.fats ?? '',
    m.ingredients.map(i => `${clean(i.name)}:${i.g ?? ''}`).join(';'), m.instructions || ''])]);
}
function mealsFromCSV(text) {
  const rows = parseCSV(text.replace(/^﻿/, ''));
  if (!rows.length) throw new Error(t('im.badCsvEmpty'));
  const h = rows[0].map(x => x.trim().toLowerCase());
  const col = n => h.indexOf(n);
  if (col('name') < 0 || col('calories') < 0 || col('protein') < 0) throw new Error(t('im.badCsvCols'));
  const out = [];
  for (const r of rows.slice(1)) {
    const name = (r[col('name')] || '').trim();
    const calories = num(r[col('calories')]), protein = num(r[col('protein')]);
    if (!name || calories === null || protein === null) continue;
    const ingredients = (col('ingredients') >= 0 ? r[col('ingredients')] || '' : '').split(';').map(s => s.trim()).filter(Boolean).map(s => {
      const i = s.lastIndexOf(':');
      return i < 0 ? { name: s, g: null } : { name: s.slice(0, i).trim(), g: num(s.slice(i + 1)) };
    });
    out.push({ name, calories, protein, carbs: col('carbs') >= 0 ? num(r[col('carbs')]) : null, fats: col('fats') >= 0 ? num(r[col('fats')]) : null,
      ingredients, instructions: col('instructions') >= 0 ? (r[col('instructions')] || '').trim() : '' });
  }
  return out;
}

/* ---------- repo CSV: data/meals/<username>.csv, falling back to the starter data/meals.csv ---------- */
const userCsvPath = () => `data/meals/${currentUser}.csv`;
async function fetchRepoMeals() {
  const get = async p => { const r = await fetch(p + '?v=' + Date.now()); return r.ok ? r.text() : null; };
  try { const txt = await get(userCsvPath()); if (txt !== null) return { meals: mealsFromCSV(txt), fallback: false }; } catch (e) { /* fall through to starter */ }
  const txt = await get('data/meals.csv');
  if (txt === null) throw new Error(t('data.loadFail'));
  return { meals: mealsFromCSV(txt), fallback: true };
}
async function registerData(name, importLegacy) {   // called by auth.js right after the account is created
  currentUser = name;
  if (importLegacy) {
    state = mergeState(readLegacy());
    try { localStorage.setItem(CLAIMED_KEY, name); } catch (e) { /* ignore */ }
  } else {
    state = defaultState();
    try { state.meals = (await fetchRepoMeals()).meals; } catch (e) { toast(t('data.loadFail')); }
  }
  save();
}

/* ---------- UI plumbing ---------- */
const view = $('#view');
let tab = 'today', lastDay = today();

function enterApp(name) {
  currentUser = name; authActive = false;
  try { localStorage.setItem(SESSION_KEY, name); } catch (e) { /* ignore */ }
  load();
  document.body.classList.remove('no-tabs');
  setTab('today');
}
function setTab(tb) {
  tab = tb;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tb));
  render(); window.scrollTo(0, 0);
}
function render() { ({ today: renderToday, recipes: renderRecipes, calendar: renderCalendar, body: renderBody })[tab](); }
function openModal(html) { const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; m.onclick = e => { if (e.target === m) closeModal(); }; return m; }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
let toastTimer;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 2600); }
const bar = (v, tt) => `<div class="bar"><i style="width:${Math.min(100, tt > 0 ? (v / tt) * 100 : 0)}%"></i></div>`;
const stLabel = st => t('st.' + st);

/* ---------- TODAY ---------- */
function renderToday() {
  const k = today(), es = entriesOf(k), tt = totals(es), tg = targets(), st = liveStatus(tt, tg);
  view.innerHTML = `
    <h1>${t('today.title')}<small>${fmtLong(new Date())}</small></h1>
    <section class="card statuscard st-${st}">
      <span class="chip">${stLabel(st)}</span>
      <div class="big">${Math.round(tt.kcal)} <span>${t('today.kcalOf', { n: tg.kcal })}</span></div>${bar(tt.kcal, tg.kcal)}
      <div class="big">${r1(tt.p)} <span>${t('today.protOf', { n: tg.protein })}</span></div>${bar(tt.p, tg.protein)}
      <div class="macros">${t('today.macros', { c: r1(tt.c), f: r1(tt.f) })}</div>
      <p class="msg">${esc(liveMessage(tt, tg))}</p>
    </section>
    <section class="card">
      <h2>${t('today.addTitle')}</h2>
      <div class="ac">
        <input id="q" type="text" placeholder="${t('today.placeholder')}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
        <div id="sugg" class="sugg" hidden></div>
      </div>
      <div class="row">
        <label>${t('today.servings')}<input id="srv" type="number" inputmode="decimal" step="0.25" min="0.25" value="1"></label>
        <button id="add" class="btn primary">${t('today.add')}</button>
      </div>
      <div id="pick" class="hint"></div>
    </section>
    <section class="card">
      <h2>${t('today.eaten')}</h2>
      ${es.length ? `<ul class="entries">${es.map((e, i) => `<li><span class="nm">${esc(e.name)}${e.s !== 1 ? ` <small>×${r1(e.s)}</small>` : ''}
        <br><small>${t('line.kcalProt', { kcal: Math.round(e.kcal * e.s), p: r1(e.p * e.s) })}</small></span><button class="x" data-del="${i}" aria-label="${t('remove')}">×</button></li>`).join('')}</ul>`
      : `<p class="muted">${t('today.none')}</p>`}
    </section>`;

  const q = $('#q'), box = $('#sugg'), pick = $('#pick');
  const byName = n => state.meals.find(m => m.name.toLowerCase() === n.trim().toLowerCase());
  const describe = () => {
    const m = byName(q.value);
    pick.textContent = m ? t('today.perServing', { kcal: m.calories, p: m.protein }) : '';
  };
  const suggest = () => {
    const v = q.value.trim().toLowerCase();
    describe();
    if (!v) { box.hidden = true; return; }
    const hits = state.meals.map((m, i) => ({ m, i })).filter(x => x.m.name.toLowerCase().includes(v))
      .sort((a, b) => (b.m.name.toLowerCase().startsWith(v) - a.m.name.toLowerCase().startsWith(v)) || a.m.name.localeCompare(b.m.name)).slice(0, 8);
    box.innerHTML = hits.length
      ? hits.map(x => `<button type="button" data-i="${x.i}"><span>${esc(x.m.name)}</span><small>${t('line.kcalP', { kcal: x.m.calories, p: x.m.protein })}</small></button>`).join('')
      : `<div class="none">${t('today.noMatch')}</div>`;
    box.hidden = false;
  };
  q.addEventListener('input', suggest);
  q.addEventListener('focus', suggest);
  box.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    q.value = state.meals[+b.dataset.i].name; box.hidden = true; describe();
  });
  $('#add').addEventListener('click', () => {
    const m = byName(q.value), s = num($('#srv').value);
    if (!m) return toast(t('today.pickMeal'));
    if (!s || s <= 0) return toast(t('today.badServ'));
    const rec = state.log[k] || (state.log[k] = { entries: [] });
    rec.entries.push({ name: m.name, kcal: m.calories, p: m.protein, c: m.carbs, f: m.fats, s });
    touchDay(k); save(); renderToday();
  });
  view.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    state.log[k].entries.splice(+b.dataset.del, 1); touchDay(k); save(); renderToday();
  }));
}

/* ---------- RECIPES ---------- */
function recipeList(filter = '') {
  const f = filter.trim().toLowerCase();
  const items = state.meals.map((m, i) => ({ m, i })).filter(x => x.m.name.toLowerCase().includes(f)).sort((a, b) => a.m.name.localeCompare(b.m.name));
  if (!items.length) return `<p class="muted">${t('rec.none')}</p>`;
  return items.map(({ m, i }) => `
    <details class="meal"><summary><b>${esc(m.name)}</b>
      <small>${t('rec.summary', { kcal: m.calories, p: m.protein, c: show(m.carbs), f: show(m.fats) })}</small></summary>
      <h3>${t('rec.ingredients')}</h3>
      ${m.ingredients.length ? `<ul>${m.ingredients.map(g => `<li>${esc(g.name)}${g.g !== null ? ` – ${r1(g.g)} ${t('g')}` : ''}</li>`).join('')}</ul>` : `<p class="muted">${t('rec.noIngs')}</p>`}
      ${m.instructions ? `<h3>${t('rec.instructions')}</h3><div class="instr">${esc(m.instructions)}</div>` : ''}
      <div class="btns"><button class="btn sm" data-edit="${i}">${t('rec.edit')}</button><button class="btn sm danger" data-rm="${i}">${t('rec.delete')}</button></div>
    </details>`).join('');
}
function renderRecipes() {
  view.innerHTML = `
    <h1>${t('rec.title')}</h1>
    <div class="row" style="margin:0 0 12px"><input id="rq" type="search" placeholder="${t('rec.search')}" autocomplete="off"><button id="new" class="btn primary">${t('rec.new')}</button></div>
    <section class="card" id="rlist">${recipeList()}</section>`;
  $('#rq').addEventListener('input', e => { $('#rlist').innerHTML = recipeList(e.target.value); });
  $('#new').addEventListener('click', () => mealForm(-1));
  $('#rlist').addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]'), rm = e.target.closest('[data-rm]');
    if (ed) mealForm(+ed.dataset.edit);
    if (rm && confirm(t('rec.confirmDel', { name: state.meals[+rm.dataset.rm].name }))) {
      state.meals.splice(+rm.dataset.rm, 1); save(); renderRecipes();
    }
  });
}
function mealForm(idx) {
  const m = idx >= 0 ? state.meals[idx] : { name: '', calories: '', protein: '', carbs: null, fats: null, ingredients: [], instructions: '' };
  const row = (n = '', g = '') => `<div class="ing-row"><input placeholder="${t('form.ing')}" value="${esc(n)}"><input type="number" inputmode="decimal" placeholder="${t('form.grams')}" value="${g}"><button type="button" class="x" aria-label="${t('remove')}">×</button></div>`;
  const sheet = openModal(`
    <h2>${idx >= 0 ? t('form.editTitle') : t('form.newTitle')}<button class="btn sm" id="mc">${t('cancel')}</button></h2>
    <label class="f">${t('form.name')}<input id="m-name" value="${esc(m.name)}"></label>
    <div class="grid2">
      <label class="f">${t('form.cal')}<input id="m-cal" type="number" inputmode="decimal" value="${m.calories}"></label>
      <label class="f">${t('form.pro')}<input id="m-pro" type="number" inputmode="decimal" value="${m.protein}"></label>
      <label class="f">${t('form.carb')}<input id="m-carb" type="number" inputmode="decimal" value="${m.carbs ?? ''}"></label>
      <label class="f">${t('form.fat')}<input id="m-fat" type="number" inputmode="decimal" value="${m.fats ?? ''}"></label>
    </div>
    <h3>${t('form.ings')}</h3><div id="ings">${m.ingredients.map(i => row(i.name, i.g ?? '')).join('') || row()}</div>
    <button type="button" class="btn sm" id="addIng">${t('form.addIng')}</button>
    <label class="f" style="margin-top:12px">${t('form.instr')}<textarea id="m-ins">${esc(m.instructions)}</textarea></label>
    <button class="btn primary wide" id="ms">${t('form.save')}</button>`);
  $('#mc').onclick = closeModal;
  $('#addIng').onclick = () => $('#ings').insertAdjacentHTML('beforeend', row());
  $('#ings').addEventListener('click', e => { if (e.target.classList.contains('x')) e.target.parentElement.remove(); });
  $('#ms').onclick = () => {
    const name = $('#m-name').value.trim(), calories = num($('#m-cal').value), protein = num($('#m-pro').value);
    if (!name) return toast(t('form.errName'));
    if (calories === null || calories < 0 || protein === null || protein < 0) return toast(t('form.errNum'));
    if (state.meals.some((x, i) => i !== idx && x.name.toLowerCase() === name.toLowerCase())) return toast(t('form.errDup'));
    const ingredients = [...sheet.querySelectorAll('.ing-row')].map(r => ({ name: r.children[0].value.trim(), g: num(r.children[1].value) })).filter(i => i.name);
    const meal = { name, calories, protein, carbs: num($('#m-carb').value), fats: num($('#m-fat').value), ingredients, instructions: $('#m-ins').value.trim() };
    if (idx >= 0) state.meals[idx] = meal; else state.meals.push(meal);
    save(); closeModal(); renderRecipes();
  };
}

/* ---------- CALENDAR ---------- */
const cal = { view: 'month', anchor: new Date(), sel: null };
const mondayOffset = d => (d.getDay() + 6) % 7;

function renderCalendar() {
  const a = cal.anchor, y = a.getFullYear(), m = a.getMonth(), tk = today();
  let title = '', body = '';
  const cls = k => `st-${statusOf(k).st}${k === tk ? ' today' : ''}${k === cal.sel ? ' sel' : ''}`;
  const kcalOf = k => { const s = statusOf(k); return s.t ? Math.round(s.t.kcal) : ''; };
  const wdHead = Array.from({ length: 7 }, (_, i) => wdName(i));

  if (cal.view === 'month') {
    title = `${monthName(m)} ${y}`;
    const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate();
    body = `<div class="cgrid">${wdHead.map(d => `<div class="wd">${d}</div>`).join('')}${'<div class="cell blank"></div>'.repeat(mondayOffset(first))}` +
      Array.from({ length: n }, (_, i) => { const k = dkey(new Date(y, m, i + 1));
        return `<button class="cell ${cls(k)}" data-day="${k}"><span class="d">${i + 1}</span><span class="k">${kcalOf(k)}</span></button>`; }).join('') + '</div>';
  } else if (cal.view === 'week') {
    const start = new Date(y, m, a.getDate() - mondayOffset(a)), end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    title = `${start.getDate()} ${monShort(start)} – ${end.getDate()} ${monShort(end)} ${end.getFullYear()}`;
    body = Array.from({ length: 7 }, (_, i) => { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = dkey(d), s = statusOf(k);
      return `<button class="wrow ${cls(k)}" data-day="${k}"><b>${wdHead[i]} ${d.getDate()} ${monShort(d)}</b><span>${s.t ? t('line.kcalP', { kcal: Math.round(s.t.kcal), p: r1(s.t.p) }) : '–'}</span></button>`; }).join('');
  } else {
    title = String(y);
    body = '<div class="year">' + Array.from({ length: 12 }, (_, mi) => {
      const first = new Date(y, mi, 1), n = new Date(y, mi + 1, 0).getDate();
      return `<button class="mini" data-month="${mi}"><b>${monthName(mi).slice(0, 3)}</b><div>${'<i class="e"></i>'.repeat(mondayOffset(first))}` +
        Array.from({ length: n }, (_, i) => `<i class="st-${statusOf(dkey(new Date(y, mi, i + 1))).st}"></i>`).join('') + '</div></button>';
    }).join('') + '</div>';
  }

  view.innerHTML = `
    <h1>${t('cal.title')}</h1>
    <div class="seg" id="cv">${['week', 'month', 'year'].map(v => `<button data-v="${v}" class="${cal.view === v ? 'on' : ''}">${t('cal.' + v)}</button>`).join('')}</div>
    <div class="nav"><button id="prev" aria-label="${t('cal.prev')}">‹</button><strong>${title}</strong><button id="next" aria-label="${t('cal.next')}">›</button></div>
    ${body}
    <div class="legend"><span class="st-green"><i></i>${t('cal.l1')}</span><span class="st-yellow"><i></i>${t('cal.l2')}</span><span class="st-red"><i></i>${t('cal.l3')}</span></div>
    <div id="detail">${cal.sel ? dayDetail(cal.sel) : ''}</div>`;

  const step = dir => {
    if (cal.view === 'week') cal.anchor = new Date(y, m, a.getDate() + 7 * dir);
    else if (cal.view === 'month') cal.anchor = new Date(y, m + dir, 1);
    else cal.anchor = new Date(y + dir, 0, 1);
    renderCalendar();
  };
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  $('#cv').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { cal.view = b.dataset.v; renderCalendar(); } };
  view.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
    cal.sel = b.dataset.day; renderCalendar(); $('#detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }));
  view.querySelectorAll('[data-month]').forEach(b => b.addEventListener('click', () => { cal.anchor = new Date(y, +b.dataset.month, 1); cal.view = 'month'; renderCalendar(); }));
}
function dayDetail(k) {
  const s = statusOf(k), head = fmtLong(parseKey(k));
  if (s.st === 'none') return `<section class="card"><h2>${head}</h2><p class="muted">${t('cal.none')}</p></section>`;
  const { t: tt, tg } = s;
  return `<section class="card statuscard st-${s.st}">
    <span class="chip">${stLabel(s.st)}${k === today() ? t('sofar') : ''}</span><h2>${head}</h2>
    <div class="grid4">
      <div><b>${Math.round(tt.kcal)}</b><small>${t('cal.dKcal', { n: tg.kcal })}</small></div>
      <div><b>${r1(tt.p)}</b><small>${t('cal.dProt', { n: tg.protein })}</small></div>
      <div><b>${r1(tt.c)}</b><small>${t('cal.dCarb')}</small></div>
      <div><b>${r1(tt.f)}</b><small>${t('cal.dFat')}</small></div>
    </div>
    <h3>${t('cal.meals')}</h3>
    <ul class="entries">${entriesOf(k).map(e => `<li><span class="nm">${esc(e.name)}${e.s !== 1 ? ` <small>×${r1(e.s)}</small>` : ''}</span><small>${t('line.kcalP', { kcal: Math.round(e.kcal * e.s), p: r1(e.p * e.s) })}</small></li>`).join('')}</ul>
  </section>`;
}

/* ---------- BODY ---------- */
function renderBody() {
  const b = state.body;
  const opt = (v, label, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${label}</option>`;
  view.innerHTML = `
    <h1>${t('body.title')}</h1>
    <section class="card">
      <div class="seg" id="goal">${Object.keys(GOALS).map(k => `<button data-g="${k}" class="${b.goal === k ? 'on' : ''}">${t('goal.' + k)}</button>`).join('')}</div>
      <div class="grid2">
        <label class="f">${t('body.height')}<input id="b-height" type="number" inputmode="decimal" step="0.5" value="${b.height}"></label>
        <label class="f">${t('body.weight')}<input id="b-weight" type="number" inputmode="decimal" step="0.1" value="${b.weight}"></label>
        <label class="f">${t('body.age')}<input id="b-age" type="number" inputmode="numeric" value="${b.age}"></label>
        <label class="f">${t('body.sex')}<select id="b-sex">${opt('male', t('sex.male'), b.sex)}${opt('female', t('sex.female'), b.sex)}</select></label>
      </div>
      <label class="f">${t('body.activity')}<select id="b-activity">
        ${opt(1.2, t('act.1'), b.activity)}${opt(1.375, t('act.2'), b.activity)}${opt(1.55, t('act.3'), b.activity)}${opt(1.725, t('act.4'), b.activity)}</select></label>
    </section>
    <section class="card" id="tgbox"></section>
    <section class="card">
      <h2>${t('acct.title')}</h2>
      <p style="margin-top:0">${t('acct.signedIn', { name: `<b>${esc(currentUser)}</b>` })}</p>
      <div class="btns"><button class="btn" id="chpw">${t('acct.changePw')}</button><button class="btn" id="logout">${t('acct.logout')}</button></div>
    </section>
    <section class="card"><h2>${t('lang.title')}</h2>${langToggleHtml()}</section>
    <section class="card">
      <h2>${t('data.title')}</h2>
      <p class="muted" style="margin-top:0">${t('data.help')}</p>
      <div class="btns">
        <button class="btn" id="exMeals">${t('data.exMeals')}</button><button class="btn" id="imMeals">${t('data.imMeals')}</button>
        <button class="btn" id="exAll">${t('data.exAll')}</button><button class="btn" id="imAll">${t('data.imAll')}</button>
        <button class="btn danger" id="reseed">${t('data.reseed')}</button>
      </div>
    </section>
    <p class="center"><small>${t('body.version', { v: VERSION })}</small></p>`;

  const showTargets = () => {
    const tg = targets(), g = GOALS[state.body.goal];
    $('#tgbox').innerHTML = `<h2>${t('body.targets')}</h2>
      <div class="grid4" style="grid-template-columns:1fr 1fr 1fr"><div><b>${tg.kcal}</b><small>${t('body.kcalGoal')}</small></div><div><b>${tg.protein}</b><small>${t('body.protGoal')}</small></div><div><b>${tg.maint}</b><small>${t('body.maint')}</small></div></div>
      <p class="muted" style="font-size:13px;margin-bottom:0">${t('body.explain', { bmr: tg.bmr, goal: t('goal.' + state.body.goal), adj: (g.kcal > 0 ? '+' : '') + g.kcal, pk: g.protPerKg, u: BUF.calUnder, o: BUF.calOver, pb: BUF.protein })}</p>`;
  };
  const apply = () => { touchDay(today()); save(); showTargets(); };
  [['height', 'b-height'], ['weight', 'b-weight'], ['age', 'b-age']].forEach(([key, id]) => $('#' + id).addEventListener('input', e => {
    const v = num(e.target.value); if (v && v > 0) { state.body[key] = v; apply(); }
  }));
  $('#b-sex').onchange = e => { state.body.sex = e.target.value; apply(); };
  $('#b-activity').onchange = e => { state.body.activity = parseFloat(e.target.value); apply(); };
  $('#goal').onclick = e => {
    const x = e.target.closest('[data-g]'); if (!x) return;
    state.body.goal = x.dataset.g; apply();
    view.querySelectorAll('#goal button').forEach(bt => bt.classList.toggle('on', bt === x));
  };
  showTargets();

  $('#logout').onclick = logout;
  $('#chpw').onclick = changePwModal;
  $('#exMeals').onclick = () => exportModal(t('ex.mealsTitle'), `${currentUser}.csv`, mealsToCSV(), 'text/csv');
  $('#exAll').onclick = () => exportModal(t('ex.backupTitle'), `calorie-backup-${currentUser}-${today()}.json`,
    JSON.stringify({ meals: state.meals, log: state.log, body: state.body }, null, 1), 'application/json');
  $('#imMeals').onclick = () => importModal(t('im.mealsTitle'), t('im.mealsHelp'), text => {
    const list = mealsFromCSV(text);
    list.forEach(n => { const i = state.meals.findIndex(x => x.name.toLowerCase() === n.name.toLowerCase()); if (i >= 0) state.meals[i] = n; else state.meals.push(n); });
    save(); toast(t('im.imported', { n: list.length }));
  });
  $('#imAll').onclick = () => importModal(t('im.backupTitle'), t('im.backupHelp'), text => {
    const s = JSON.parse(text);
    if (!s || !Array.isArray(s.meals) || !s.log || typeof s.log !== 'object') throw new Error(t('im.badBackup'));
    state = mergeState(s); save(); renderBody(); toast(t('im.restored'));
  });
  $('#reseed').onclick = async () => {
    if (!confirm(t('data.reseedConfirm', { file: userCsvPath() }))) return;
    try { const r = await fetchRepoMeals(); state.meals = r.meals; save(); toast(r.fallback ? t('data.reseedFallback') : t('data.reseeded')); }
    catch (e) { toast(e.message || t('data.loadFail')); }
  };
}
function changePwModal() {
  openModal(`<h2>${t('pw.title')}<button class="btn sm" id="pc">${t('cancel')}</button></h2>
    <form id="pwform" novalidate>
      <label class="f">${t('pw.current')}<input id="pw-old" type="password" autocomplete="current-password"></label>
      <label class="f">${t('pw.new')}<input id="pw-new" type="password" autocomplete="new-password"></label>
      <label class="f">${t('auth.confirm')}<input id="pw-new2" type="password" autocomplete="new-password"></label>
      <div class="err" id="pw-err"></div>
      <button class="btn primary wide" type="submit">${t('pw.save')}</button>
    </form>`);
  $('#pc').onclick = closeModal;
  $('#pwform').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#pw-err'), o = $('#pw-old').value, n = $('#pw-new').value;
    err.textContent = '';
    if (n.length < 6) { err.textContent = t('auth.errPwShort'); return; }
    if (n !== $('#pw-new2').value) { err.textContent = t('auth.errMatch'); return; }
    if (!cryptoOk()) { err.textContent = t('auth.errCrypto'); return; }
    if (!await checkPassword(currentUser, o)) { err.textContent = t('pw.wrong'); return; }
    try { await setPassword(currentUser, n); closeModal(); toast(t('pw.done')); } catch (x) { err.textContent = t('err.save'); }
  });
}
function exportModal(title, filename, text, type) {
  openModal(`<h2>${title}<button class="btn sm" id="xc">${t('close')}</button></h2>
    <textarea id="xt" readonly style="min-height:200px;font-size:13px">${esc(text)}</textarea>
    <div class="btns" style="margin-top:10px"><button class="btn primary" id="xcopy">${t('ex.copy')}</button><button class="btn" id="xdl">${t('ex.download')}</button></div>`);
  $('#xc').onclick = closeModal;
  $('#xcopy').onclick = async () => { try { await navigator.clipboard.writeText(text); toast(t('ex.copied')); } catch (e) { $('#xt').select(); toast(t('ex.selectAll')); } };
  $('#xdl').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}
function importModal(title, help, handler) {
  openModal(`<h2>${title}<button class="btn sm" id="ic">${t('cancel')}</button></h2><p class="muted" style="margin-top:0">${help}</p>
    <input type="file" id="if" style="margin-bottom:10px"><textarea id="it" style="min-height:160px;font-size:13px" placeholder="${t('im.paste')}"></textarea>
    <button class="btn primary wide" id="ig" style="margin-top:10px">${t('im.go')}</button>`);
  $('#ic').onclick = closeModal;
  $('#if').onchange = async e => { const f = e.target.files[0]; if (f) $('#it').value = await f.text(); };
  $('#ig').onclick = () => {
    try { handler($('#it').value); closeModal(); if (tab === 'recipes') renderRecipes(); } catch (e) { toast(e.message || t('im.failed')); }
  };
}

/* ---------- init ---------- */
function init() {
  applyStaticText();
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  document.addEventListener('click', e => {            // language buttons (login screen and Body tab)
    const b = e.target.closest('[data-lang]'); if (!b) return;
    setLang(b.dataset.lang); closeModal(); $('#toast').hidden = true;
    if (authActive) renderAuth(); else render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !authActive && today() !== lastDay) { lastDay = today(); render(); }
  });
  let sess = null;
  try { sess = localStorage.getItem(SESSION_KEY); } catch (e) { /* ignore */ }
  if (sess && getUsers()[sess]) enterApp(sess); else showAuth(hasUnclaimedLegacy() || !Object.keys(getUsers()).length ? 'register' : 'login');
}
init();
