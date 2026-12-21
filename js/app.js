// Ivy Flow web application.
// Accounts use Firebase Authentication; health data, the forum and Partner Mode
// snapshots are stored in Cloud Firestore (see js/cloud.js and firestore.rules).
// Only the language and calendar settings are kept in the browser (localStorage).

const DAY = 86400000;
const $ = id => document.getElementById(id);
const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} },
  del(key) { try { localStorage.removeItem(key); } catch (e) {} }
};

// ---------- Settings ----------
let lang = store.get('ivyflow.lang', 'en');
let calMode = store.get('ivyflow.cal', 'ad'); // 'ad' (Gregorian) or 'bs' (Bikram Sambat)

// ---------- Date helpers ----------
const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => parse(fmt(new Date()));
const daysBetween = (a, b) => Math.round((b - a) / DAY);
function pretty(d) {
  if (calMode === 'bs') { const b = formatBs(d, lang === 'ne'); if (b) return b; }
  return d.toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Accounts ----------
let cloud = null;  // Firebase helpers, loaded at start-up
let me = null;     // { uid, email, name, role }
let data = null;   // this user's data

function blankData(name) {
  return {
    periods: [], daily: {}, pregnancy: null, savedArticles: [], contacts: [],
    reminders: { period: false, periodDays: 2, fertile: false, sent: {} },
    share: { on: false, phase: true, next: true, tips: true, name: '', code: '' },
    profile: { name: name || '', age: '', cycle: 28 }
  };
}
let saveTimer = null;
function saveData() {
  updateShareSnapshot();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (me && data) cloud.saveUser(me.uid, { name: me.name, email: me.email, data, updated: Date.now() })
      .catch(() => showSync('Could not save. Please check your internet connection.'));
  }, 300);
}
function showSync(text) { const el = $('syncMsg'); if (el) { el.textContent = text; el.hidden = !text; } }

async function startSession(user) {
  if (regPromise) { await regPromise.catch(() => {}); regPromise = null; } // let sign-up finish claiming the admin role
  const saved = await cloud.loadUser(user.uid);
  const name = (saved && saved.name) || pendingName || user.email.split('@')[0];
  pendingName = '';
  me = { uid: user.uid, email: user.email, name, role: (await cloud.isAdmin(user.uid)) ? 'admin' : 'user' };
  data = Object.assign(blankData(name), saved ? saved.data : {});
  if (!saved) await cloud.saveUser(me.uid, { name, email: me.email, data, updated: Date.now() });
}

// ---------- Cycle predictions (Section 2.4 of the report) ----------
const sortedPeriods = () => [...data.periods].sort((a, b) => a.start < b.start ? -1 : 1);
function cycleStats() {
  const s = sortedPeriods(), gaps = [];
  for (let i = 1; i < s.length; i++) gaps.push(daysBetween(parse(s[i - 1].start), parse(s[i].start)));
  const usable = gaps.filter(g => g >= 15 && g <= 60);
  const fallback = Number(data.profile.cycle) || 28;
  const avg = usable.length ? Math.round(usable.reduce((a, b) => a + b, 0) / usable.length) : fallback;
  return { avg, count: usable.length, gaps: usable };
}
function predictions() {
  const s = sortedPeriods();
  if (!s.length) return null;
  const { avg, count } = cycleStats();
  const last = s[s.length - 1];
  const lastStart = parse(last.start);
  const nextStart = addDays(lastStart, avg);
  const ovu = addDays(nextStart, -14);
  return { avg, count, lastStart, nextStart, ovu, fertileStart: addDays(ovu, -5), fertileEnd: addDays(ovu, 1), periodLen: last.length };
}

// Irregular cycles: the last six usable gaps differ by more than 7 days, or any falls outside 21 to 35 days.
function irregularInfo() {
  const g = cycleStats().gaps.slice(-6);
  if (g.length < 2) return null;
  const min = Math.min(...g), max = Math.max(...g), outside = g.some(x => x < 21 || x > 35);
  return (max - min > 7 || outside) ? { min, max, outside } : null;
}

// ---------- Navigation ----------
function showPage(name) {
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === name));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + name));
  document.querySelector('.side').classList.remove('open');
  window.scrollTo(0, 0);
}
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => showPage(b.dataset.page));
$('menuBtn').onclick = () => document.querySelector('.side').classList.toggle('open');

// ---------- Home ----------
let viewDate = new Date();
function dueReminders() {
  const p = predictions(); const out = [];
  if (!p) return out;
  const t = today();
  const r = data.reminders;
  if (r.period) { const when = addDays(p.nextStart, -Number(r.periodDays || 2)); out.push({ id: 'period-' + fmt(p.nextStart), when, text: `Your next period is expected on ${pretty(p.nextStart)}.` }); }
  if (r.fertile) out.push({ id: 'fertile-' + fmt(p.fertileStart), when: p.fertileStart, text: `Your fertile window starts on ${pretty(p.fertileStart)}.` });
  return out.filter(x => daysBetween(t, p.nextStart) > -1 || x.when >= t);
}
function renderHome() {
  const p = predictions();
  document.querySelectorAll('#page-home .alert').forEach(el => el.remove());
  const due = dueReminders().filter(r => r.when <= today());
  if (due.length) {
    const a = document.createElement('div'); a.className = 'alert';
    a.innerHTML = due.map(r => '&#128276; ' + esc(r.text)).join('<br>');
    $('page-home').prepend(a);
  }
  const irr = irregularInfo();
  if (irr) {
    const w = document.createElement('div'); w.className = 'alert warn';
    w.innerHTML = lang === 'ne'
      ? `&#9888;&#65039; तपाईंका पछिल्ला चक्रहरू ${toNepaliDigits(irr.min)} देखि ${toNepaliDigits(irr.max)} दिनसम्म फरक छन्। अनियमित चक्र सामान्य हुन सक्छ, तर यो जारी रहेमा स्वास्थ्यकर्मीसँग सल्लाह लिनुहोस्। अनुमान कम सही हुन सक्छन्।`
      : `&#9888;&#65039; Your recent cycles ranged from ${irr.min} to ${irr.max} days${irr.outside ? ', and some were outside the usual 21 to 35 days' : ''}. Irregular cycles can be normal, but if this keeps happening, please talk to a health worker. Predictions may be less accurate.`;
    $('page-home').prepend(w);
  }
  if (!p) {
    ['avgCycle', 'nextPeriod', 'ovulation', 'fertile'].forEach(id => $(id).textContent = '-');
    $('predNote').textContent = lang === 'ne' ? 'अनुमान हेर्न कम्तीमा एक महिनावारी दर्ता गर्नुहोस्।' : 'Log at least one period to see predictions.';
  } else {
    $('avgCycle').textContent = lang === 'ne' ? toNepaliDigits(p.avg) + ' दिन' : p.avg + ' days';
    $('nextPeriod').textContent = pretty(p.nextStart);
    $('ovulation').textContent = pretty(p.ovu);
    $('fertile').textContent = pretty(p.fertileStart) + ' – ' + pretty(p.fertileEnd);
    $('predNote').textContent = lang === 'ne'
      ? (p.count ? `तपाईंले दर्ता गरेका ${toNepaliDigits(p.count)} चक्रमा आधारित। यी अनुमान मात्र हुन्, चिकित्सकीय सल्लाह होइनन्।` : `एउटा मात्र महिनावारी दर्ता भएकाले तपाईंको सामान्य ${toNepaliDigits(p.avg)} दिनको चक्र प्रयोग गरिएको छ।`)
      : p.count
      ? `Based on ${p.count} cycle(s) you logged. Predictions are estimates, not medical advice.`
      : `Only one period logged, so your usual cycle of ${p.avg} days is used. Log more periods for a better estimate.`;
  }
  renderHero();
  renderCalendar();
}
function renderCalendar() {
  const cal = $('cal'); cal.innerHTML = '';
  DOW[lang].forEach(d => { const el = document.createElement('div'); el.className = 'dow'; el.textContent = d; cal.appendChild(el); });
  const p = predictions();
  const periodSet = new Set();
  data.periods.forEach(per => { for (let i = 0; i < per.length; i++) periodSet.add(fmt(addDays(parse(per.start), i))); });
  const predictedSet = new Set();
  if (p) for (let c = 0; c < 3; c++) for (let i = 0; i < p.periodLen; i++) predictedSet.add(fmt(addDays(p.nextStart, c * p.avg + i)));
  const fertileDays = new Set(), ovuDays = new Set();
  if (p) for (let c = 0; c < 3; c++) {
    const o = addDays(p.ovu, c * p.avg); ovuDays.add(fmt(o));
    for (let i = -5; i <= 1; i++) fertileDays.add(fmt(addDays(o, i)));
  }

  let days, label, bsNote = false;
  if (calMode === 'bs' && adToBs(viewDate)) {
    const b = adToBs(viewDate);
    const first = bsToAd(b.y, b.m, 1);
    const len = BS_YEARS[b.y].months[b.m];
    days = Array.from({ length: len }, (_, i) => addDays(first, i));
    label = lang === 'ne' ? `${BS_MONTHS_NE[b.m]} ${toNepaliDigits(b.y)}` : `${BS_MONTHS_EN[b.m]} ${b.y}`;
    bsNote = true;
  } else {
    const y = viewDate.getFullYear(), m = viewDate.getMonth();
    const len = new Date(y, m + 1, 0).getDate();
    days = Array.from({ length: len }, (_, i) => new Date(y, m, i + 1));
    label = viewDate.toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { month: 'long', year: 'numeric' });
  }
  $('monthLabel').textContent = label;
  $('bsNote').hidden = !bsNote;
  $('bsNote').textContent = lang === 'ne' ? 'बिक्रम संवत् मिति भित्री तालिकाबाट रूपान्तरण गरिएको हो।' : 'Bikram Sambat dates are converted with a built-in conversion table.';
  for (let i = 0; i < days[0].getDay(); i++) cal.appendChild(document.createElement('div'));
  const tk = fmt(today());
  days.forEach((d, i) => {
    const k = fmt(d), el = document.createElement('div');
    el.className = 'd';
    const main = calMode === 'bs' && bsNote ? (lang === 'ne' ? toNepaliDigits(i + 1) : i + 1) : d.getDate();
    const sub = calMode === 'bs' && bsNote ? d.getDate() + '/' + (d.getMonth() + 1) : '';
    el.innerHTML = esc(main) + (sub ? `<small>${esc(sub)}</small>` : '');
    if (periodSet.has(k)) el.classList.add('period');
    else if (predictedSet.has(k)) el.classList.add('predicted');
    else if (fertileDays.has(k)) el.classList.add('fertile');
    if (ovuDays.has(k)) el.classList.add('ovu');
    if (k === tk) el.classList.add('today');
    cal.appendChild(el);
  });
}
function shiftMonth(dir) {
  if (calMode === 'bs' && adToBs(viewDate)) {
    const b = adToBs(viewDate);
    let y = b.y, m = b.m + dir;
    if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
    const d = bsToAd(y, m, 1);
    if (d) viewDate = d;
  } else viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + dir, 1);
  renderCalendar();
}
$('prevMonth').onclick = () => shiftMonth(-1);
$('nextMonth').onclick = () => shiftMonth(1);

// ---------- Log period ----------
$('symptomBox').innerHTML = SYMPTOMS.map(s => `<label><input type="checkbox" value="${esc(s)}"> ${esc(s)}</label>`).join('');
$('saveCycle').onclick = () => {
  const start = $('startDate').value, length = parseInt($('periodLen').value, 10);
  if (!start) return $('logMsg').textContent = 'Please choose a start date.';
  if (parse(start) > today()) return $('logMsg').textContent = 'The start date cannot be in the future.';
  if (!(length >= 1 && length <= 10)) return $('logMsg').textContent = 'Period length must be 1 to 10 days.';
  if (data.periods.some(p => p.start === start)) return $('logMsg').textContent = 'That start date is already logged.';
  const symptoms = [...document.querySelectorAll('#symptomBox input:checked')].map(i => i.value);
  data.periods.push({ start, length, symptoms });
  saveData();
  document.querySelectorAll('#symptomBox input').forEach(i => i.checked = false);
  $('logMsg').textContent = 'Saved.';
  renderAll();
};
function renderHistory() {
  const ul = $('history'); ul.innerHTML = '';
  const s = sortedPeriods().reverse();
  if (!s.length) { ul.innerHTML = '<li class="muted">No periods logged yet.</li>'; return; }
  s.forEach(p => {
    const li = document.createElement('li');
    const sym = (p.symptoms || (p.symptom ? [p.symptom] : [])).join(', ') || 'none';
    li.innerHTML = `<span><b>${esc(pretty(parse(p.start)))}</b><br><span class="muted">${p.length} day(s) · symptoms: ${esc(sym)}</span></span>`;
    const del = document.createElement('button'); del.className = 'secondary'; del.textContent = 'Delete';
    del.onclick = () => { data.periods = data.periods.filter(x => x.start !== p.start); saveData(); renderAll(); };
    li.appendChild(del); ul.appendChild(li);
  });
}

// ---------- Daily mood and symptom notes ----------
const MOODS = [{ v: 1, e: '😢', en: 'Very low', ne: 'धेरै नराम्रो' }, { v: 2, e: '😕', en: 'Low', ne: 'नराम्रो' }, { v: 3, e: '😐', en: 'Okay', ne: 'ठिकै' },
  { v: 4, e: '🙂', en: 'Good', ne: 'राम्रो' }, { v: 5, e: '😄', en: 'Great', ne: 'धेरै राम्रो' }];
let pickedMood = 0;
$('moodBox').innerHTML = MOODS.map(m => `<button type="button" class="mood" data-v="${m.v}" title="${m.en}"><span>${m.e}</span><small>${m.en}</small></button>`).join('');
$('moodBox').onclick = e => { const b = e.target.closest('.mood'); if (!b) return; pickedMood = Number(b.dataset.v); paintMood(); };
function paintMood() { document.querySelectorAll('#moodBox .mood').forEach(b => b.classList.toggle('on', Number(b.dataset.v) === pickedMood)); }
$('dailySymptoms').innerHTML = SYMPTOMS.map(s => `<label><input type="checkbox" value="${esc(s)}"> ${esc(s)}</label>`).join('');
function loadNoteForm() {
  const d = $('noteDate').value || fmt(today()); $('noteDate').value = d;
  const n = (data.daily || {})[d] || {};
  pickedMood = n.mood || 0; paintMood();
  document.querySelectorAll('#dailySymptoms input').forEach(i => i.checked = (n.symptoms || []).includes(i.value));
  $('noteText').value = n.note || '';
}
$('noteDate').onchange = () => { $('noteMsg').textContent = ''; loadNoteForm(); };
$('saveNote').onclick = () => {
  const d = $('noteDate').value;
  if (!d) return $('noteMsg').textContent = 'Please choose a date.';
  if (parse(d) > today()) return $('noteMsg').textContent = 'The date cannot be in the future.';
  const symptoms = [...document.querySelectorAll('#dailySymptoms input:checked')].map(i => i.value);
  const note = $('noteText').value.trim();
  if (!pickedMood && !symptoms.length && !note) return $('noteMsg').textContent = 'Choose a mood, a symptom or write a note first.';
  data.daily = data.daily || {};
  data.daily[d] = { mood: pickedMood || null, symptoms, note };
  saveData(); $('noteMsg').textContent = lang === 'ne' ? 'सुरक्षित भयो।' : 'Saved.'; renderNotes();
};
function renderNotes() {
  const daily = data.daily || {}, t = today();
  if (!$('noteDate').value) loadNoteForm();
  // Mood line chart, last 30 days
  const W = 380, Hh = 220, L = 30, R = 8, T = 10, B = 26, days = 30;
  const pts = [];
  for (let i = days - 1; i >= 0; i--) { const d = addDays(t, -i), n = daily[fmt(d)]; if (n && n.mood) pts.push({ i: days - 1 - i, m: n.mood, d }); }
  const x = i => L + i * (W - L - R) / (days - 1), y = m => T + (5 - m) * (Hh - T - B) / 4;
  if (!pts.length) $('moodChart').innerHTML = `<p class="muted">${lang === 'ne' ? 'मुड छानेर टिपोट सुरक्षित गरेपछि चार्ट देखिन्छ।' : 'Save a note with a mood to see your chart.'}</p>`;
  else {
    let g = '';
    for (let m = 1; m <= 5; m++) g += `<line x1="${L}" x2="${W - R}" y1="${y(m)}" y2="${y(m)}" class="grid-l"/><text x="${L - 8}" y="${y(m) + 5}" text-anchor="end" font-size="13">${MOODS[m - 1].e}</text>`;
    // shade logged period days
    data.periods.forEach(p => { for (let k = 0; k < p.length; k++) { const i = days - 1 - daysBetween(addDays(parse(p.start), k), t); if (i >= 0 && i < days) g += `<rect x="${x(i) - 6}" y="${T}" width="12" height="${Hh - T - B}" class="per-band"/>`; } });
    g += `<polyline points="${pts.map(p => x(p.i) + ',' + y(p.m)).join(' ')}" class="mood-line"/>`;
    g += pts.map(p => `<circle cx="${x(p.i)}" cy="${y(p.m)}" r="4.5" class="mood-dot"><title>${pretty(p.d)}: ${MOODS[p.m - 1][lang === 'ne' ? 'ne' : 'en']}</title></circle>`).join('');
    [0, 15, 29].forEach(i => g += `<text x="${x(i)}" y="${Hh - 6}" text-anchor="${i === 0 ? 'start' : i === 29 ? 'end' : 'middle'}" class="axis-t">${addDays(t, i - 29).toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { day: 'numeric', month: 'short' })}</text>`);
    $('moodChart').innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" class="chart" role="img" aria-label="Mood chart">${g}</svg><p class="muted"><i class="sw period"></i> ${lang === 'ne' ? 'महिनावारीका दिन' : 'Period days'}</p>`;
  }
  // Symptom bars, last 90 days (daily notes and logged periods)
  const counts = {};
  Object.entries(daily).forEach(([d, n]) => { const a = daysBetween(parse(d), t); if (a >= 0 && a < 90) (n.symptoms || []).forEach(s => counts[s] = (counts[s] || 0) + 1); });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6), max = top.length ? top[0][1] : 1;
  $('symptomChart').innerHTML = top.length ? top.map(([s, c]) => `<div class="bar-row"><span>${esc(s)}</span><div class="bar"><i style="width:${Math.round(c / max * 100)}%"></i></div><b>${c}</b></div>`).join('')
    : `<p class="muted">${lang === 'ne' ? 'अहिलेसम्म कुनै लक्षण दर्ता छैन।' : 'No symptoms noted yet.'}</p>`;
  // Recent list
  const ul = $('noteList'); ul.innerHTML = '';
  const keys = Object.keys(daily).sort().reverse().slice(0, 14);
  if (!keys.length) { ul.innerHTML = `<li class="muted">${lang === 'ne' ? 'अहिलेसम्म टिपोट छैन।' : 'No notes yet.'}</li>`; return; }
  keys.forEach(k => {
    const n = daily[k], m = n.mood ? MOODS[n.mood - 1] : null;
    const li = document.createElement('li');
    li.innerHTML = `<span><b>${m ? m.e + ' ' : ''}${esc(pretty(parse(k)))}</b><br><span class="muted">${esc((n.symptoms || []).join(', ') || '-')}${n.note ? ' · ' + esc(n.note) : ''}</span></span>`;
    const edit = document.createElement('button'); edit.className = 'secondary'; edit.textContent = lang === 'ne' ? 'सम्पादन' : 'Edit';
    edit.onclick = () => { $('noteDate').value = k; loadNoteForm(); window.scrollTo(0, 0); };
    const del = document.createElement('button'); del.className = 'secondary'; del.textContent = lang === 'ne' ? 'मेटाउनुहोस्' : 'Delete';
    del.onclick = () => { delete data.daily[k]; saveData(); if ($('noteDate').value === k) loadNoteForm(); renderNotes(); };
    const box = document.createElement('span'); box.className = 'row-btns'; box.append(edit, del); li.appendChild(box); ul.appendChild(li);
  });
}

// ---------- Feedback ----------
let fbRating = 0, fbUnsub = null;
$('fbStars').innerHTML = [1, 2, 3, 4, 5].map(v => `<button type="button" data-v="${v}" aria-label="${v} of 5">★</button>`).join('');
$('fbStars').onclick = e => { const b = e.target.closest('button'); if (!b) return; fbRating = Number(b.dataset.v); paintStars(); };
function paintStars() { document.querySelectorAll('#fbStars button').forEach(b => b.classList.toggle('on', Number(b.dataset.v) <= fbRating)); }
$('sendFeedback').onclick = async () => {
  if (!fbRating) return $('fbMsg').textContent = lang === 'ne' ? 'कृपया तारा छान्नुहोस्।' : 'Please choose a star rating.';
  $('sendFeedback').disabled = true;
  try {
    await cloud.sendFeedback({ uid: me.uid, rating: fbRating, feature: $('fbFeature').value, text: $('fbText').value.trim(), created: Date.now() });
    fbRating = 0; paintStars(); $('fbFeature').value = ''; $('fbText').value = '';
    $('fbMsg').textContent = lang === 'ne' ? 'धन्यवाद! प्रतिक्रिया पठाइयो।' : 'Thank you! Your feedback was sent.';
  } catch (e) { $('fbMsg').textContent = lang === 'ne' ? 'पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।' : 'Could not send. Please try again.'; }
  $('sendFeedback').disabled = false;
};
function watchFeedbackForAdmin() {
  if (fbUnsub) { fbUnsub(); fbUnsub = null; }
  $('fbAdmin').hidden = !(me && me.role === 'admin');
  if (!me || me.role !== 'admin') return;
  fbUnsub = cloud.watchFeedback(list => {
    if (!list) { $('fbAdmin').innerHTML = '<p class="muted">Feedback could not be loaded.</p>'; return; }
    const avg = list.length ? (list.reduce((a, f) => a + f.rating, 0) / list.length).toFixed(1) : '-';
    $('fbAdmin').innerHTML = `<h3>Feedback received (admin only)</h3><div class="stats"><div class="stat"><span>Responses</span><b>${list.length}</b></div><div class="stat"><span>Average ease of use</span><b>${avg} / 5</b></div></div>
      <ul class="list">${list.slice(0, 20).map(f => `<li><span><b>${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</b> ${esc(f.feature || '')}<br><span class="muted">${esc(f.text || '-')} · ${esc(new Date(f.created).toLocaleDateString('en-GB'))}</span></span></li>`).join('')}</ul>`;
  });
}

// ---------- Install as an app (PWA) ----------
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
$('installBtn').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('installBtn').hidden = true; };
window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
window.addEventListener('offline', () => showSync('You are offline. Changes are saved on this device and will sync when you are back online.'));
window.addEventListener('online', () => showSync(''));

// ---------- Pregnancy (due date = LMP + 280 days) ----------
$('calcDue').onclick = () => {
  const v = $('lmp').value;
  if (!v) return $('dueOut').textContent = 'Enter your LMP date.';
  if (parse(v) > today()) return $('dueOut').textContent = 'The LMP date cannot be in the future.';
  data.pregnancy = { lmp: v }; saveData(); renderPregnancy();
};
$('clearPreg').onclick = () => { data.pregnancy = null; saveData(); $('lmp').value = ''; renderPregnancy(); };
function renderPregnancy() {
  const list = $('milestoneList'); list.innerHTML = '';
  if (!data.pregnancy) { $('dueOut').textContent = ''; $('milestone').textContent = 'Enter your LMP to see this week\'s milestone.'; return; }
  const lmp = parse(data.pregnancy.lmp); $('lmp').value = data.pregnancy.lmp;
  const due = addDays(lmp, 280);
  const days = daysBetween(lmp, today());
  const week = Math.floor(days / 7) + 1;
  const trimester = week <= 13 ? 'first' : week <= 27 ? 'second' : 'third';
  $('dueOut').innerHTML = `<b>Estimated due date: ${esc(pretty(due))}</b><br>You are in week ${week} (${trimester} trimester), about ${Math.max(0, daysBetween(today(), due))} days to go.<br><span class="muted">Estimates only; confirm with a health worker.</span>`;
  const cur = MILESTONES.find(m => week >= m.from && week <= m.to);
  $('milestone').innerHTML = cur ? `<div class="tip"><b>Week ${week}:</b> ${esc(cur.text)}</div>` : '<div class="tip">Past 42 weeks. Please see a health worker.</div>';
  MILESTONES.forEach(m => {
    const li = document.createElement('li');
    li.innerHTML = `<span><b>Weeks ${m.from}–${m.to}</b><br><span class="muted">${esc(m.text)}</span></span>`;
    if (cur === m) li.style.background = 'var(--soft)';
    list.appendChild(li);
  });
}

// ---------- Articles ----------
let showSaved = false;
$('artAll').onclick = () => { showSaved = false; $('artAll').classList.add('on'); $('artSaved').classList.remove('on'); renderArticles(); };
$('artSaved').onclick = () => { showSaved = true; $('artSaved').classList.add('on'); $('artAll').classList.remove('on'); renderArticles(); };
function toggleSave(id) {
  const s = data.savedArticles;
  data.savedArticles = s.includes(id) ? s.filter(x => x !== id) : [...s, id];
  saveData(); renderArticles();
}
function renderArticles() {
  const box = $('articleList'); box.innerHTML = '';
  const list = ARTICLES.filter(a => !showSaved || data.savedArticles.includes(a.id));
  if (!list.length) box.innerHTML = '<p class="muted">No saved articles yet.</p>';
  list.forEach(a => {
    const c = document.createElement('div'); c.className = 'card';
    const saved = data.savedArticles.includes(a.id);
    c.innerHTML = `<span class="tag">${esc(a.tag)}</span><h4>${esc(a.title)}</h4><span class="muted">${esc(a.summary)}</span>
      <div class="row"><button class="read">Read</button><button class="secondary sv">${saved ? 'Saved ✓' : 'Save'}</button></div>`;
    c.querySelector('.read').onclick = () => openArticle(a);
    c.querySelector('.sv').onclick = () => toggleSave(a.id);
    box.appendChild(c);
  });
}
function openArticle(a) {
  const v = $('articleView'); v.hidden = false;
  v.innerHTML = `<div class="article"><span class="tag muted">${esc(a.tag)}</span><h2>${esc(a.title)}</h2>${a.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <button class="secondary" id="closeArticle">Close article</button>`;
  $('closeArticle').onclick = () => v.hidden = true;
  v.scrollIntoView({ behavior: 'smooth' });
}

// ---------- Forum with admin moderation ----------
let forumCache = [], forumUnsub = null;
const forum = () => forumCache;
$('addPost').onclick = () => {
  const title = $('postTitle').value.trim(), body = $('postBody').value.trim();
  if (!title || !body) return $('forumMsg').textContent = 'Please write a title and a message.';
  cloud.addPost({ title, body, uid: me.uid, author: $('postAnon').checked ? 'Anonymous' : me.name, created: Date.now(), replies: [], reports: [], hidden: false })
    .catch(() => $('forumMsg').textContent = 'Could not post. Please check your internet connection.');
  $('postTitle').value = ''; $('postBody').value = ''; $('postAnon').checked = false;
  $('forumMsg').textContent = 'Posted.';
};
function renderForum() {
  const box = $('posts'); box.innerHTML = '';
  const isAdmin = me.role === 'admin';
  const f = forum().filter(p => !p.hidden || isAdmin || p.uid === me.uid);
  if (!f.length) { box.innerHTML = '<div class="panel muted">No posts yet. Start the conversation.</div>'; return; }
  f.forEach(p => {
    const el = document.createElement('div'); el.className = 'post' + (p.hidden ? ' hidden-post' : '');
    const reported = p.reports.length && isAdmin ? `<span class="flag">Reported ${p.reports.length} time(s)</span>` : '';
    el.innerHTML = `<h4>${esc(p.title)}</h4>
      <div class="meta">${esc(p.author)} · ${esc(new Date(p.created).toLocaleString())} ${p.hidden ? '· hidden by admin' : ''} ${reported}</div>
      <div>${esc(p.body)}</div>
      ${p.replies.map(r => `<div class="reply"><b>${esc(r.author)}:</b> ${esc(r.body)}</div>`).join('')}
      <div class="actions"><input class="replyIn" placeholder="Write a reply" maxlength="500"><button class="rep">Reply</button></div>
      <div class="actions"></div>`;
    const acts = el.querySelectorAll('.actions')[1];
    const addBtn = (text, cls, fn) => { const b = document.createElement('button'); b.textContent = text; b.className = cls; b.onclick = fn; acts.appendChild(b); };
    el.querySelector('.rep').onclick = () => {
      const txt = el.querySelector('.replyIn').value.trim(); if (!txt) return;
      cloud.addReply(p.id, { author: me.name, body: txt, created: Date.now() });
    };
    if (p.uid !== me.uid && !p.reports.includes(me.uid)) addBtn('Report', 'secondary', () => cloud.report(p.id, me.uid));
    if (isAdmin) addBtn(p.hidden ? 'Unhide' : 'Hide', 'secondary', () => cloud.setHidden(p.id, !p.hidden));
    if (isAdmin || p.uid === me.uid) addBtn('Delete', 'danger', () => cloud.deletePost(p.id));
    box.appendChild(el);
  });
}

// ---------- Reminders (browser notifications) ----------
$('saveRem').onclick = async () => {
  data.reminders.period = $('remPeriod').checked;
  data.reminders.periodDays = Math.min(7, Math.max(1, parseInt($('remPeriodDays').value, 10) || 2));
  data.reminders.fertile = $('remFertile').checked;
  saveData(); renderReminders();
  let msg = 'Reminders saved.';
  if ((data.reminders.period || data.reminders.fertile) && 'Notification' in window && Notification.permission === 'default') {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') msg += ' Notifications are blocked, so reminders will show on the Home page only.';
  }
  $('remMsg').textContent = msg; renderReminders(); checkReminders();
};
$('testRem').onclick = async () => {
  if (!('Notification' in window)) return $('remMsg').textContent = 'This browser does not support notifications.';
  if (Notification.permission !== 'granted') await Notification.requestPermission();
  if (Notification.permission === 'granted') { new Notification('Ivy Flow', { body: 'This is a test reminder.' }); $('remMsg').textContent = 'Test notification sent.'; }
  else $('remMsg').textContent = 'Notifications are blocked in your browser settings.';
};
function renderReminders() {
  $('remPeriod').checked = data.reminders.period; $('remPeriodDays').value = data.reminders.periodDays; $('remFertile').checked = data.reminders.fertile;
  const ul = $('remList'); ul.innerHTML = '';
  const list = dueReminders();
  if (!list.length) {
    const p = predictions();
    const msg = !p ? 'Log a period to get reminders.'
      : today() >= p.nextStart ? 'Your predicted period date has passed. Log your latest period to get new reminders.'
      : 'No reminders are turned on.';
    ul.innerHTML = `<li class="muted">${msg}</li>`; return;
  }
  list.forEach(r => { const li = document.createElement('li'); li.innerHTML = `<span><b>${esc(pretty(r.when))}</b><br><span class="muted">${esc(r.text)}</span></span>`; ul.appendChild(li); });
}
function checkReminders() {
  if (!data) return;
  dueReminders().filter(r => r.when <= today() && !data.reminders.sent[r.id]).forEach(r => {
    if ('Notification' in window && Notification.permission === 'granted') new Notification('Ivy Flow reminder', { body: r.text });
    data.reminders.sent[r.id] = Date.now(); saveData();
  });
}
setInterval(checkReminders, 60 * 60 * 1000);

// ---------- Partner mode ----------
const PHASES = {
  period: { name: 'Period', tip: 'Energy may be lower. Offering rest, warm drinks or help with chores can make a real difference.' },
  follicular: { name: 'Follicular phase', tip: 'Energy often rises after a period. A good time to plan something together.' },
  fertile: { name: 'Fertile window', tip: 'This is when pregnancy is most possible. Talk openly about plans and contraception.' },
  premenstrual: { name: 'Before period', tip: 'Some people feel more tired or emotional before a period. Patience and extra care help.' }
};
function phaseInfo() {
  const p = predictions(); if (!p) return null;
  const t = today();
  if (t >= p.nextStart) return { stale: true, p };
  const inPeriod = data.periods.some(per => { const st = parse(per.start); return t >= st && t <= addDays(st, per.length - 1); });
  let key = 'follicular';
  if (inPeriod) key = 'period';
  else if (t >= p.fertileStart && t <= p.fertileEnd) key = 'fertile';
  else if (t > p.fertileEnd && daysBetween(t, p.nextStart) <= 7) key = 'premenstrual';
  const day = Math.max(1, daysBetween(p.lastStart, t) + 1);
  return { key, day, pct: Math.min(100, Math.round(day / p.avg * 100)), p };
}
const SELF_TIPS = {
  period: 'Rest when you can, drink water and use a warm compress for cramps.',
  follicular: 'Energy often rises after a period. A good time for exercise and plans.',
  fertile: 'Pregnancy is most likely now. Use contraception if you are not planning a pregnancy.',
  premenstrual: 'You may feel more tired or emotional. Sleep, light exercise and less salt can help.'
};
const PHASE_NE = { period: 'महिनावारी', follicular: 'फोलिकुलर चरण', fertile: 'उर्वर समय', premenstrual: 'महिनावारी अघि' };
function renderHero() {
  const ph = phaseInfo(), ne = lang === 'ne', n = v => ne ? toNepaliDigits(v) : v;
  $('hero').hidden = !ph;
  if (!ph) return;
  if (ph.stale) {
    $('heroTip').hidden = false;
    $('heroRing').style.setProperty('--p', '100%');
    $('heroDay').textContent = '!';
    $('heroPhase').textContent = ne ? 'महिनावारी ढिलो भएको हुन सक्छ' : 'Your period may be late';
    $('heroCount').textContent = ne ? `अनुमानित मिति: ${pretty(ph.p.nextStart)}` : `It was expected on ${pretty(ph.p.nextStart)}.`;
    $('heroTip').textContent = ne ? 'सुरु भएपछि दर्ता गर्नुहोस्।' : 'Log it when it starts so your predictions stay accurate.';
    return;
  }
  const left = daysBetween(today(), ph.p.nextStart);
  $('heroRing').style.setProperty('--p', ph.pct + '%');
  $('heroDay').textContent = ne ? `दिन ${n(ph.day)}` : `Day ${ph.day}`;
  $('heroPhase').textContent = ne ? PHASE_NE[ph.key] : PHASES[ph.key].name;
  $('heroCount').textContent = ne ? `अर्को महिनावारी ${n(left)} दिनमा` : `Next period in ${left} day${left === 1 ? '' : 's'}`;
  $('heroTip').textContent = ne ? '' : SELF_TIPS[ph.key];
  $('heroTip').hidden = ne;
}
function partnerHtml(snap) {
  if (!snap || !snap.on) return '<p class="muted">Sharing is turned off. Your partner sees nothing.</p>';
  if (snap.stale) return '<p class="muted">The last prediction has passed. Waiting for the latest period to be logged.</p>';
  if (!snap.phase && !snap.next && !snap.tips) return '<p class="muted">Nothing is selected to share.</p>';
  let h = '';
  if (snap.phase && snap.phaseName) h += `<div class="phase"><div class="ring" style="--p:${snap.pct}%"><span>Day ${snap.day}</span></div><div><b>${esc(snap.phaseName)}</b></div></div>`;
  if (snap.next && snap.nextDate) h += `<p>Next period expected around <b>${esc(snap.nextDate)}</b>.</p>`;
  if (snap.tips && snap.tip) h += `<div class="tip">${esc(snap.tip)}</div>`;
  return h || '<p class="muted">Log a period to start sharing.</p>';
}
function buildSnapshot() {
  const s = data.share, ph = phaseInfo();
  const snap = { on: s.on, phase: s.phase, next: s.next, tips: s.tips, owner: data.profile.name || me.name, updated: Date.now() };
  if (ph && ph.stale) snap.stale = true;
  else if (ph) Object.assign(snap, { phaseName: PHASES[ph.key].name, day: ph.day, pct: ph.pct, nextDate: pretty(ph.p.nextStart), tip: PHASES[ph.key].tip });
  return snap;
}
function updateShareSnapshot() {
  if (!data || !data.share.code) return;
  const snap = data.share.on ? buildSnapshot() : { on: false };
  cloud.saveShare(data.share.code, { ...snap, uid: me.uid }).catch(() => {});
}
$('saveShare').onclick = () => {
  const s = data.share;
  s.on = $('shareOn').checked; s.phase = $('sharePhase').checked; s.next = $('shareNext').checked; s.tips = $('shareTips').checked;
  s.name = $('partnerName').value.trim();
  if (s.on && !s.code) s.code = Math.random().toString(36).slice(2, 8).toUpperCase();
  saveData();
  $('shareMsg').textContent = s.on ? 'Sharing is on.' : 'Sharing is off. Your partner can no longer see anything.';
  renderPartner();
};
function renderPartner() {
  const s = data.share;
  $('shareOn').checked = s.on; $('sharePhase').checked = s.phase; $('shareNext').checked = s.next; $('shareTips').checked = s.tips; $('partnerName').value = s.name;
  $('shareOpts').style.opacity = s.on ? 1 : .5;
  const link = location.href.split('?')[0].split('#')[0] + '?partner=' + s.code;
  $('shareCode').innerHTML = s.on && s.code
    ? `Share this link with ${esc(s.name || 'your partner')}:<br><a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a><br><span class="muted">Your partner can open this link on any device. It only shows what you chose above.</span>`
    : '';
  $('partnerView').innerHTML = partnerHtml(buildSnapshot());
}

// ---------- Health contacts ----------
$('emergencyList').innerHTML = EMERGENCY.map(e => `<li><span><b>${esc(e.name)}</b><br><span class="muted">${esc(e.detail)}</span></span><a href="tel:${esc(e.phone)}">${esc(e.phone)}</a></li>`).join('');
$('addContact').onclick = () => {
  const name = $('cName').value.trim(), phone = $('cPhone').value.trim();
  if (!name || !phone) return $('contactMsg').textContent = 'Please enter a name and phone number.';
  if (!/^[0-9+\-\s]{3,20}$/.test(phone)) return $('contactMsg').textContent = 'Please enter a valid phone number.';
  data.contacts.push({ id: Date.now().toString(36), name, phone, type: $('cType').value, place: $('cPlace').value.trim() });
  saveData(); ['cName', 'cPhone', 'cPlace'].forEach(id => $(id).value = '');
  $('contactMsg').textContent = 'Contact added.'; renderContacts();
};
$('cSearch').oninput = () => renderContacts();
function renderContacts() {
  const q = $('cSearch').value.trim().toLowerCase();
  const ul = $('myContacts'); ul.innerHTML = '';
  const list = data.contacts.filter(c => !q || [c.name, c.type, c.place].join(' ').toLowerCase().includes(q));
  if (!list.length) { ul.innerHTML = '<li class="muted">No saved contacts yet.</li>'; return; }
  list.forEach(c => {
    const li = document.createElement('li');
    li.innerHTML = `<span><b>${esc(c.name)}</b><br><span class="muted">${esc(c.type)}${c.place ? ' · ' + esc(c.place) : ''}</span></span>`;
    const right = document.createElement('span'); right.style.display = 'flex'; right.style.gap = '6px';
    right.innerHTML = `<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`;
    const del = document.createElement('button'); del.className = 'secondary'; del.textContent = '✕'; del.title = 'Delete';
    del.onclick = () => { data.contacts = data.contacts.filter(x => x.id !== c.id); saveData(); renderContacts(); };
    right.appendChild(del); li.appendChild(right); ul.appendChild(li);
  });
}

// ---------- Profile and data ----------
$('saveProfile').onclick = () => {
  const cyc = parseInt($('pCycle').value, 10);
  if (!(cyc >= 21 && cyc <= 45)) return $('profileMsg').textContent = 'Usual cycle length must be 21 to 45 days.';
  data.profile = { name: $('pName').value.trim() || me.name, age: $('pAge').value, cycle: cyc };
  me.name = data.profile.name;
  saveData(); $('profileMsg').textContent = 'Profile saved.'; renderAll();
};
function renderProfile() {
  $('pName').value = data.profile.name || me.name; $('pAge').value = data.profile.age || ''; $('pCycle').value = data.profile.cycle || 28;
  $('roleLine').textContent = `Signed in as ${me.email}${me.role === 'admin' ? ' (forum admin)' : ''}.`;
}
$('exportData').onclick = () => {
  const blob = new Blob([JSON.stringify({ account: me.email, ...data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ivy-flow-data.json'; a.click();
};
let delArmed = false;
$('deleteData').onclick = () => {
  if (!delArmed) { delArmed = true; $('dataMsg').textContent = 'Press again to permanently delete all your data.'; setTimeout(() => { delArmed = false; $('dataMsg').textContent = ''; }, 5000); return; }
  delArmed = false;
  if (data.share.code) cloud.deleteShare(data.share.code).catch(() => {});
  data = blankData(me.name); saveData(); $('dataMsg').textContent = 'All your data was deleted.'; renderAll();
};

// ---------- Language and calendar toggles ----------
function refreshToggles() {
  $('langToggle').textContent = lang === 'ne' ? 'English' : 'नेपाली';
  $('langToggleAuth').textContent = lang === 'ne' ? 'English' : 'नेपाली';
  $('calToggle').textContent = calMode === 'bs' ? 'AD' : 'BS';
  $('calToggle').title = calMode === 'bs' ? 'Show Gregorian (AD) dates' : 'Show Bikram Sambat (BS) dates';
  applyLanguage(lang);
}
const toggleLang = () => { lang = lang === 'ne' ? 'en' : 'ne'; store.set('ivyflow.lang', lang); refreshToggles(); if (data) renderAll(); };
$('langToggle').onclick = toggleLang; $('langToggleAuth').onclick = toggleLang;
$('calToggle').onclick = () => { calMode = calMode === 'bs' ? 'ad' : 'bs'; store.set('ivyflow.cal', calMode); refreshToggles(); renderAll(); };

// ---------- Auth screen ----------
let registering = false;
function setAuthMode(reg) {
  registering = reg;
  $('tabRegister').classList.toggle('on', reg); $('tabLogin').classList.toggle('on', !reg);
  $('nameRow').hidden = !reg;
  $('authSubmit').dataset.t = reg ? 'register' : 'signIn'; $('authSubmit').dataset.en = reg ? 'Create account' : 'Sign in';
  $('authPass').autocomplete = reg ? 'new-password' : 'current-password';
  $('authMsg').textContent = ''; applyLanguage(lang);
}
$('tabLogin').onclick = () => setAuthMode(false);
$('tabRegister').onclick = () => setAuthMode(true);
$('authForm').onsubmit = async e => {
  e.preventDefault();
  const email = $('authEmail').value.trim().toLowerCase(), pass = $('authPass').value;
  try {
    if (pass.length < 6) throw new Error('Password must be at least 6 characters.');
    $('authSubmit').disabled = true;
    if (registering) { pendingName = $('authName').value.trim(); regPromise = cloud.register(email, pass); await regPromise; }
    else await cloud.login(email, pass);
    $('authPass').value = '';  // onAuth (below) opens the app
  } catch (err) { $('authMsg').textContent = err.message; }
  $('authSubmit').disabled = false;
};
let pendingName = '', regPromise = null;
$('logout').onclick = () => cloud.logout();

function renderAll() {
  $('hello').textContent = (lang === 'ne' ? 'नमस्ते, ' : 'Hello, ') + (data.profile.name || me.name);
  const t = today();
  $('todayLine').textContent = calMode === 'bs'
    ? (formatBs(t, lang === 'ne') || '') + ' · ' + t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : t.toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (formatBs(t, lang === 'ne') ? ' · ' + formatBs(t, lang === 'ne') : '');
  renderHome(); renderHistory(); renderNotes(); renderPregnancy(); renderArticles(); renderForum(); renderReminders(); renderPartner(); renderContacts(); renderProfile();
}
function enterApp() {
  $('auth').hidden = true; $('app').hidden = false;
  if (forumUnsub) forumUnsub();
  forumUnsub = cloud.watchForum(list => { forumCache = list; if (data) renderForum(); });
  refreshToggles(); renderAll(); checkReminders(); watchFeedbackForAdmin(); showPage('home');
}

// ---------- Start-up ----------
function leaveApp() {
  if (forumUnsub) { forumUnsub(); forumUnsub = null; }
  if (fbUnsub) { fbUnsub(); fbUnsub = null; }
  me = null; data = null; forumCache = [];
  $('app').hidden = true; $('auth').hidden = false;
}
async function boot() {
  try { cloud = (await import('./cloud.js')).cloud; }
  catch (e) { document.body.classList.remove('loading'); $('authMsg').textContent = 'Could not connect. Please check your internet connection and reload.'; return; }
  const partnerCode = new URLSearchParams(location.search).get('partner');
  if (partnerCode) {
    let snap = null;
    try { snap = await cloud.loadShare(partnerCode.toUpperCase()); } catch (e) {}
    document.body.classList.remove('loading');
    document.body.innerHTML = `<div class="auth"><div class="auth-card"><h1>Ivy Flow</h1>
      <p class="muted">${snap && snap.on ? 'Shared by ' + esc(snap.owner) : 'Partner view'}</p>${partnerHtml(snap)}
      <p class="note">This view is read-only. The person sharing can turn it off at any time.</p></div></div>`;
    return;
  }
  refreshToggles();
  cloud.onAuth(async user => {
    document.body.classList.remove('loading');
    if (!user) return leaveApp();
    try { await startSession(user); enterApp(); }
    catch (e) { $('authMsg').textContent = 'Could not load your data. Please check your internet connection.'; }
  });
}
boot();
