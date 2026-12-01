'use strict';
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => dkey(new Date());
const fmtLong = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const r1 = n => Math.round(n * 10) / 10;
const num = v => { v = String(v ?? '').trim(); if (v === '') return null; const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
const show = v => (v === null || v === undefined ? '–' : r1(v));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* ---------- state (localStorage) ---------- */
const KEY = 'calorie-tracker.v1';
let state = {
  meals: [],   // {name, calories, protein, carbs|null, fats|null, ingredients:[{name,g}], instructions}
  log: {},     // 'YYYY-MM-DD': {entries:[{name,kcal,p,c,f,s}], target:{kcal,protein}}
  body: { height: 175, weight: 75, age: 25, sex: 'male', activity: 1.375, goal: 'maintain' }
};
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) state = { ...state, ...s, body: { ...state.body, ...(s.body || {}) } };
  } catch (e) { /* ignore */ }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

/* ---------- targets & colour logic ---------- */
// Buffers (tweak here)
const BUF = { calUnder: 200, calOver: 200, protein: 10 };
const GOALS = {
  bulk:     { label: 'Bulk',        kcal: +300, protPerKg: 1.8 },
  maintain: { label: 'Maintenance', kcal: 0,    protPerKg: 1.6 },
  cut:      { label: 'Cut',         kcal: -500, protPerKg: 2.2 }
};
function targets(b = state.body) {
  // Mifflin-St Jeor BMR x activity = maintenance; goal adds/subtracts calories
  const bmr = 10 * b.weight + 6.25 * b.height - 5 * b.age + (b.sex === 'male' ? 5 : -161);
  const maint = bmr * b.activity;
  const g = GOALS[b.goal] || GOALS.maintain;
  return { bmr: Math.round(bmr), maint: Math.round(maint), kcal: Math.round((maint + g.kcal) / 10) * 10, protein: Math.round(b.weight * g.protPerKg) };
}
function totals(entries) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const e of entries) {
    t.kcal += (e.kcal || 0) * e.s; t.p += (e.p || 0) * e.s; t.c += (e.c || 0) * e.s; t.f += (e.f || 0) * e.s;
  }
  return t;
}
const grade = (a, b) => (a && b ? 'green' : a || b ? 'yellow' : 'red');

// Finished day: calories within [-under, +over] AND protein >= goal - 10 (going over on protein is fine)
function dayStatus(t, tg) {
  const calOk = t.kcal >= tg.kcal - BUF.calUnder && t.kcal <= tg.kcal + BUF.calOver;
  const pOk = t.p >= tg.protein - BUF.protein;
  return grade(calOk, pOk);
}
// Day in progress: calories OK as long as not over the limit; protein judged against what has been eaten so far
function paceInfo(t, tg) {
  const frac = Math.min(t.kcal / tg.kcal, 1);
  const expected = frac * tg.protein;
  const short = expected - BUF.protein * frac - t.p;   // >0 means behind pace
  return { frac, expected, short };
}
function liveStatus(t, tg) {
  if (t.kcal <= 0) return 'none';
  const calOk = t.kcal <= tg.kcal + BUF.calOver;
  return grade(calOk, paceInfo(t, tg).short <= 0);
}
function liveMessage(t, tg) {
  if (t.kcal <= 0) return `Daily goal: ${tg.kcal} kcal and ${tg.protein} g protein. Log a meal to get started.`;
  const parts = [];
  if (t.kcal > tg.kcal + BUF.calOver) parts.push(`${Math.round(t.kcal - tg.kcal)} kcal over your goal`);
  else if (t.kcal >= tg.kcal - BUF.calUnder) parts.push('Calorie goal reached');
  else parts.push(`${Math.round(tg.kcal - t.kcal)} kcal left`);
  const { short } = paceInfo(t, tg);
  parts.push(short > 0 ? `protein is ${Math.ceil(short)} g behind pace` : 'protein is on pace for what you have eaten');
  return parts.join(' · ') + '.';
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
  const t = totals(es), isToday = k === today();
  const tg = isToday ? targets() : (state.log[k].target || targets());
  return { st: isToday ? liveStatus(t, tg) : dayStatus(t, tg), t, tg };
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
  if (!rows.length) throw new Error('CSV is empty');
  const h = rows[0].map(x => x.trim().toLowerCase());
  const col = n => h.indexOf(n);
  if (col('name') < 0 || col('calories') < 0 || col('protein') < 0) throw new Error('CSV needs name, calories and protein columns');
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
async function seedMeals() {
  const res = await fetch('data/meals.csv?v=' + Date.now());
  if (!res.ok) throw new Error('Could not load data/meals.csv');
  state.meals = mealsFromCSV(await res.text());
  save();
}

/* ---------- UI plumbing ---------- */
const view = $('#view');
let tab = 'today', lastDay = today();

function setTab(t) {
  tab = t;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  render(); window.scrollTo(0, 0);
}
function render() { ({ today: renderToday, recipes: renderRecipes, calendar: renderCalendar, body: renderBody })[tab](); }
function openModal(html) { const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; m.onclick = e => { if (e.target === m) closeModal(); }; return m; }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2400); }
const bar = (v, t) => `<div class="bar"><i style="width:${Math.min(100, t > 0 ? (v / t) * 100 : 0)}%"></i></div>`;
const STLABEL = { green: 'On track', yellow: 'Almost', red: 'Off track', none: 'No data' };

/* ---------- TODAY ---------- */
function renderToday() {
  const k = today(), es = entriesOf(k), t = totals(es), tg = targets(), st = liveStatus(t, tg);
  view.innerHTML = `
    <h1>Today<small>${fmtLong(new Date())}</small></h1>
    <section class="card statuscard st-${st}">
      <span class="chip">${STLABEL[st]}</span>
      <div class="big">${Math.round(t.kcal)} <span>/ ${tg.kcal} kcal</span></div>${bar(t.kcal, tg.kcal)}
      <div class="big">${r1(t.p)} <span>/ ${tg.protein} g protein</span></div>${bar(t.p, tg.protein)}
      <div class="macros">Carbs ${r1(t.c)} g · Fats ${r1(t.f)} g</div>
      <p class="msg">${esc(liveMessage(t, tg))}</p>
    </section>
    <section class="card">
      <h2>Add a meal</h2>
      <div class="ac">
        <input id="q" type="text" placeholder="Start typing a meal…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
        <div id="sugg" class="sugg" hidden></div>
      </div>
      <div class="row">
        <label>Servings<input id="srv" type="number" inputmode="decimal" step="0.25" min="0.25" value="1"></label>
        <button id="add" class="btn primary">Add</button>
      </div>
      <div id="pick" class="hint"></div>
    </section>
    <section class="card">
      <h2>Eaten today</h2>
      ${es.length ? `<ul class="entries">${es.map((e, i) => `<li><span class="nm">${esc(e.name)}${e.s !== 1 ? ` <small>×${r1(e.s)}</small>` : ''}
        <br><small>${Math.round(e.kcal * e.s)} kcal · ${r1(e.p * e.s)} g protein</small></span><button class="x" data-del="${i}" aria-label="Remove">×</button></li>`).join('')}</ul>`
      : '<p class="muted">Nothing logged yet.</p>'}
    </section>`;

  const q = $('#q'), box = $('#sugg'), pick = $('#pick');
  const byName = n => state.meals.find(m => m.name.toLowerCase() === n.trim().toLowerCase());
  const describe = () => {
    const m = byName(q.value);
    pick.textContent = m ? `${m.calories} kcal · ${m.protein} g protein per serving` : '';
  };
  const suggest = () => {
    const v = q.value.trim().toLowerCase();
    describe();
    if (!v) { box.hidden = true; return; }
    const hits = state.meals.map((m, i) => ({ m, i })).filter(x => x.m.name.toLowerCase().includes(v))
      .sort((a, b) => (b.m.name.toLowerCase().startsWith(v) - a.m.name.toLowerCase().startsWith(v)) || a.m.name.localeCompare(b.m.name)).slice(0, 8);
    box.innerHTML = hits.length
      ? hits.map(x => `<button type="button" data-i="${x.i}"><span>${esc(x.m.name)}</span><small>${x.m.calories} kcal · ${x.m.protein} g P</small></button>`).join('')
      : '<div class="none">No match – add it in the Recipes tab</div>';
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
    if (!m) return toast('Pick a meal from the suggestions');
    if (!s || s <= 0) return toast('Enter a servings amount');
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
  if (!items.length) return '<p class="muted">No meals found.</p>';
  return items.map(({ m, i }) => `
    <details class="meal"><summary><b>${esc(m.name)}</b>
      <small>${m.calories} kcal · P ${m.protein} g · C ${show(m.carbs)} g · F ${show(m.fats)} g</small></summary>
      <h3>Ingredients</h3>
      ${m.ingredients.length ? `<ul>${m.ingredients.map(g => `<li>${esc(g.name)}${g.g !== null ? ` – ${r1(g.g)} g` : ''}</li>`).join('')}</ul>` : '<p class="muted">None listed.</p>'}
      ${m.instructions ? `<h3>Instructions</h3><div class="instr">${esc(m.instructions)}</div>` : ''}
      <div class="btns"><button class="btn sm" data-edit="${i}">Edit</button><button class="btn sm danger" data-rm="${i}">Delete</button></div>
    </details>`).join('');
}
function renderRecipes() {
  view.innerHTML = `
    <h1>Recipes</h1>
    <div class="row" style="margin:0 0 12px"><input id="rq" type="search" placeholder="Search meals…" autocomplete="off"><button id="new" class="btn primary">+ New</button></div>
    <section class="card" id="rlist">${recipeList()}</section>`;
  $('#rq').addEventListener('input', e => { $('#rlist').innerHTML = recipeList(e.target.value); });
  $('#new').addEventListener('click', () => mealForm(-1));
  $('#rlist').addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]'), rm = e.target.closest('[data-rm]');
    if (ed) mealForm(+ed.dataset.edit);
    if (rm && confirm(`Delete "${state.meals[+rm.dataset.rm].name}"? (Past days keep their logged data.)`)) {
      state.meals.splice(+rm.dataset.rm, 1); save(); renderRecipes();
    }
  });
}
function mealForm(idx) {
  const m = idx >= 0 ? state.meals[idx] : { name: '', calories: '', protein: '', carbs: null, fats: null, ingredients: [], instructions: '' };
  const row = (n = '', g = '') => `<div class="ing-row"><input placeholder="Ingredient" value="${esc(n)}"><input type="number" inputmode="decimal" placeholder="grams" value="${g}"><button type="button" class="x" aria-label="Remove">×</button></div>`;
  const sheet = openModal(`
    <h2>${idx >= 0 ? 'Edit meal' : 'New meal'}<button class="btn sm" id="mc">Cancel</button></h2>
    <label class="f">Name<input id="m-name" value="${esc(m.name)}"></label>
    <div class="grid2">
      <label class="f">Calories (per serving)<input id="m-cal" type="number" inputmode="decimal" value="${m.calories}"></label>
      <label class="f">Protein (g)<input id="m-pro" type="number" inputmode="decimal" value="${m.protein}"></label>
      <label class="f">Carbs (g, optional)<input id="m-carb" type="number" inputmode="decimal" value="${m.carbs ?? ''}"></label>
      <label class="f">Fats (g, optional)<input id="m-fat" type="number" inputmode="decimal" value="${m.fats ?? ''}"></label>
    </div>
    <h3>Ingredients (grams)</h3><div id="ings">${m.ingredients.map(i => row(i.name, i.g ?? '')).join('') || row()}</div>
    <button type="button" class="btn sm" id="addIng">+ Ingredient</button>
    <label class="f" style="margin-top:12px">Cooking instructions (optional)<textarea id="m-ins">${esc(m.instructions)}</textarea></label>
    <button class="btn primary" id="ms" style="width:100%">Save meal</button>`);
  $('#mc').onclick = closeModal;
  $('#addIng').onclick = () => $('#ings').insertAdjacentHTML('beforeend', row());
  $('#ings').addEventListener('click', e => { if (e.target.classList.contains('x')) e.target.parentElement.remove(); });
  $('#ms').onclick = () => {
    const name = $('#m-name').value.trim(), calories = num($('#m-cal').value), protein = num($('#m-pro').value);
    if (!name) return toast('Give the meal a name');
    if (calories === null || calories < 0 || protein === null || protein < 0) return toast('Calories and protein are required');
    if (state.meals.some((x, i) => i !== idx && x.name.toLowerCase() === name.toLowerCase())) return toast('A meal with that name already exists');
    const ingredients = [...sheet.querySelectorAll('.ing-row')].map(r => ({ name: r.children[0].value.trim(), g: num(r.children[1].value) })).filter(i => i.name);
    const meal = { name, calories, protein, carbs: num($('#m-carb').value), fats: num($('#m-fat').value), ingredients, instructions: $('#m-ins').value.trim() };
    if (idx >= 0) state.meals[idx] = meal; else state.meals.push(meal);
    save(); closeModal(); renderRecipes();
  };
}

/* ---------- CALENDAR ---------- */
const cal = { view: 'month', anchor: new Date(), sel: null };
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const mondayOffset = d => (d.getDay() + 6) % 7;

function renderCalendar() {
  const a = cal.anchor, y = a.getFullYear(), m = a.getMonth(), tk = today();
  let title = '', body = '';
  const cls = k => `st-${statusOf(k).st}${k === tk ? ' today' : ''}${k === cal.sel ? ' sel' : ''}`;
  const kcalOf = k => { const s = statusOf(k); return s.t ? Math.round(s.t.kcal) : ''; };

  if (cal.view === 'month') {
    title = `${MONTHS[m]} ${y}`;
    const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate();
    body = `<div class="cgrid">${WD.map(d => `<div class="wd">${d}</div>`).join('')}${'<div class="cell blank"></div>'.repeat(mondayOffset(first))}` +
      Array.from({ length: n }, (_, i) => { const k = dkey(new Date(y, m, i + 1));
        return `<button class="cell ${cls(k)}" data-day="${k}"><span class="d">${i + 1}</span><span class="k">${kcalOf(k)}</span></button>`; }).join('') + '</div>';
  } else if (cal.view === 'week') {
    const start = new Date(y, m, a.getDate() - mondayOffset(a)), end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    title = `${start.getDate()} ${MONTHS[start.getMonth()].slice(0, 3)} – ${end.getDate()} ${MONTHS[end.getMonth()].slice(0, 3)} ${end.getFullYear()}`;
    body = Array.from({ length: 7 }, (_, i) => { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = dkey(d), s = statusOf(k);
      return `<button class="wrow ${cls(k)}" data-day="${k}"><b>${WD[i]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}</b><span>${s.t ? `${Math.round(s.t.kcal)} kcal · ${r1(s.t.p)} g P` : '–'}</span></button>`; }).join('');
  } else {
    title = String(y);
    body = '<div class="year">' + MONTHS.map((mn, mi) => {
      const first = new Date(y, mi, 1), n = new Date(y, mi + 1, 0).getDate();
      return `<button class="mini" data-month="${mi}"><b>${mn.slice(0, 3)}</b><div>${'<i class="e"></i>'.repeat(mondayOffset(first))}` +
        Array.from({ length: n }, (_, i) => `<i class="st-${statusOf(dkey(new Date(y, mi, i + 1))).st}"></i>`).join('') + '</div></button>';
    }).join('') + '</div>';
  }

  view.innerHTML = `
    <h1>Calendar</h1>
    <div class="seg" id="cv">${['week', 'month', 'year'].map(v => `<button data-v="${v}" class="${cal.view === v ? 'on' : ''}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div>
    <div class="nav"><button id="prev" aria-label="Previous">‹</button><strong>${title}</strong><button id="next" aria-label="Next">›</button></div>
    ${body}
    <div class="legend"><span class="st-green"><i></i>Calories &amp; protein hit</span><span class="st-yellow"><i></i>One of them</span><span class="st-red"><i></i>Neither</span></div>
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
  if (s.st === 'none') return `<section class="card"><h2>${head}</h2><p class="muted">Nothing logged this day.</p></section>`;
  const { t, tg } = s;
  return `<section class="card statuscard st-${s.st}">
    <span class="chip">${STLABEL[s.st]}${k === today() ? ' (so far)' : ''}</span><h2>${head}</h2>
    <div class="grid4">
      <div><b>${Math.round(t.kcal)}</b><small>kcal / ${tg.kcal}</small></div>
      <div><b>${r1(t.p)}</b><small>protein g / ${tg.protein}</small></div>
      <div><b>${r1(t.c)}</b><small>carbs g</small></div>
      <div><b>${r1(t.f)}</b><small>fats g</small></div>
    </div>
    <h3>Meals</h3>
    <ul class="entries">${entriesOf(k).map(e => `<li><span class="nm">${esc(e.name)}${e.s !== 1 ? ` <small>×${r1(e.s)}</small>` : ''}</span><small>${Math.round(e.kcal * e.s)} kcal · ${r1(e.p * e.s)} g P</small></li>`).join('')}</ul>
  </section>`;
}

/* ---------- BODY ---------- */
function renderBody() {
  const b = state.body;
  const opt = (v, label, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${label}</option>`;
  view.innerHTML = `
    <h1>Body</h1>
    <section class="card">
      <div class="seg" id="goal">${Object.entries(GOALS).map(([k, g]) => `<button data-g="${k}" class="${b.goal === k ? 'on' : ''}">${g.label}</button>`).join('')}</div>
      <div class="grid2">
        <label class="f">Height (cm)<input id="b-height" type="number" inputmode="decimal" step="0.5" value="${b.height}"></label>
        <label class="f">Weight (kg)<input id="b-weight" type="number" inputmode="decimal" step="0.1" value="${b.weight}"></label>
        <label class="f">Age<input id="b-age" type="number" inputmode="numeric" value="${b.age}"></label>
        <label class="f">Sex<select id="b-sex">${opt('male', 'Male', b.sex)}${opt('female', 'Female', b.sex)}</select></label>
      </div>
      <label class="f">Activity level<select id="b-activity">
        ${opt(1.2, 'Sedentary – desk job, little exercise', b.activity)}${opt(1.375, 'Light – 1–3 workouts a week', b.activity)}
        ${opt(1.55, 'Moderate – 3–5 workouts a week', b.activity)}${opt(1.725, 'Very active – 6–7 workouts a week', b.activity)}</select></label>
    </section>
    <section class="card" id="tgbox"></section>
    <section class="card">
      <h2>Your data</h2>
      <p class="muted" style="margin-top:0">Everything is stored on this device. Export a backup now and then.</p>
      <div class="btns">
        <button class="btn" id="exMeals">Export meals CSV</button><button class="btn" id="imMeals">Import meals CSV</button>
        <button class="btn" id="exAll">Backup everything</button><button class="btn" id="imAll">Restore backup</button>
        <button class="btn danger" id="reseed">Reload meals from repo</button>
      </div>
    </section>`;

  const showTargets = () => {
    const t = targets(), g = GOALS[state.body.goal];
    $('#tgbox').innerHTML = `<h2>Your daily targets</h2>
      <div class="grid4" style="grid-template-columns:1fr 1fr 1fr"><div><b>${t.kcal}</b><small>kcal goal</small></div><div><b>${t.protein}</b><small>g protein</small></div><div><b>${t.maint}</b><small>kcal maintenance</small></div></div>
      <p class="muted" style="font-size:13px;margin-bottom:0">Maintenance = Mifflin-St Jeor BMR (${t.bmr}) × activity. ${g.label}: ${g.kcal > 0 ? '+' : ''}${g.kcal} kcal, protein ${g.protPerKg} g per kg.
      Green day: calories within −${BUF.calUnder}/+${BUF.calOver} kcal of goal and protein within ${BUF.protein} g of goal or higher.</p>`;
  };
  const apply = () => { save(); const k = today(); touchDay(k); save(); showTargets(); };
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

  $('#exMeals').onclick = () => exportModal('Meals CSV', 'meals.csv', mealsToCSV(), 'text/csv');
  $('#exAll').onclick = () => exportModal('Backup', `calorie-backup-${today()}.json`, JSON.stringify(state, null, 1), 'application/json');
  $('#imMeals').onclick = () => importModal('Import meals CSV', 'Paste CSV or choose a file. Meals with the same name are replaced; others are kept.', text => {
    const list = mealsFromCSV(text);
    list.forEach(n => { const i = state.meals.findIndex(m => m.name.toLowerCase() === n.name.toLowerCase()); if (i >= 0) state.meals[i] = n; else state.meals.push(n); });
    save(); toast(`Imported ${list.length} meals`);
  });
  $('#imAll').onclick = () => importModal('Restore backup', 'Paste a backup JSON or choose the file. This replaces everything on this device.', text => {
    const s = JSON.parse(text);
    if (!s || !Array.isArray(s.meals) || typeof s.log !== 'object') throw new Error('Not a valid backup');
    state = { ...state, ...s, body: { ...state.body, ...(s.body || {}) } }; save(); renderBody(); toast('Backup restored');
  });
  $('#reseed').onclick = async () => {
    if (!confirm('Replace all meals on this device with data/meals.csv from the repo?')) return;
    try { await seedMeals(); toast('Meals reloaded'); } catch (e) { toast(e.message); }
  };
}
function exportModal(title, filename, text, type) {
  openModal(`<h2>${title}<button class="btn sm" id="xc">Close</button></h2>
    <textarea id="xt" readonly style="min-height:200px;font-size:13px">${esc(text)}</textarea>
    <div class="btns" style="margin-top:10px"><button class="btn primary" id="xcopy">Copy</button><button class="btn" id="xdl">Download</button></div>`);
  $('#xc').onclick = closeModal;
  $('#xcopy').onclick = async () => { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (e) { $('#xt').select(); toast('Select all and copy'); } };
  $('#xdl').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}
function importModal(title, help, handler) {
  openModal(`<h2>${title}<button class="btn sm" id="ic">Cancel</button></h2><p class="muted" style="margin-top:0">${help}</p>
    <input type="file" id="if" style="margin-bottom:10px"><textarea id="it" style="min-height:160px;font-size:13px" placeholder="…or paste here"></textarea>
    <button class="btn primary" id="ig" style="width:100%;margin-top:10px">Import</button>`);
  $('#ic').onclick = closeModal;
  $('#if').onchange = async e => { const f = e.target.files[0]; if (f) $('#it').value = await f.text(); };
  $('#ig').onclick = () => {
    try { handler($('#it').value); closeModal(); if (tab === 'recipes') renderRecipes(); } catch (e) { toast(e.message || 'Import failed'); }
  };
}

/* ---------- init ---------- */
async function init() {
  let fresh = true;
  try { fresh = !localStorage.getItem(KEY); } catch (e) { /* ignore */ }
  load();
  if (fresh) { try { await seedMeals(); } catch (e) { toast('Could not load starter meals'); } }
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && today() !== lastDay) { lastDay = today(); render(); }
  });
  setTab('today');
}
init();
