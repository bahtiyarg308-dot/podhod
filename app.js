
(() => {
'use strict';
window.__podhod = 1; // the page tells that this file was loaded (index.html shows a message otherwise)
const APP_VERSION = '4.0.0';

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const clean = o => JSON.parse(JSON.stringify(o));
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const DAY = 864e5;
const num = v => (v === null || v === undefined || v === '' || Number.isNaN(Number(v))) ? null : Number(v);
const parseNum = str => { const s = String(str).replace(',', '.').replace(/[^\d.]/g, ''); if (!s) return null; const v = parseFloat(s); return Number.isFinite(v) ? Math.min(v, 9999) : null; };
const NFC = {}, NFM = new Map(); // Intl is slow, and the same numbers are formatted again on every render, so the results are remembered
const nf = (x, d = 1) => {
  const r = Math.round(x * 10 ** d) / 10 ** d, k = d + '|' + (Object.is(r, -0) ? '-0' : r); let s = NFM.get(k);
  if (s === undefined) { s = (NFC[d] || (NFC[d] = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: d }))).format(r); if (NFM.size > 4000) NFM.clear(); NFM.set(k, s); }
  return s;
};
const ton = x => x >= 10000 ? nf(x / 1000, 1) + ' т' : nf(Math.round(x), 0) + ' кг';
const plural = (n, f) => { const a = Math.abs(Math.round(n)) % 100, b = a % 10; if (a > 10 && a < 20) return f[2]; if (b > 1 && b < 5) return f[1]; if (b === 1) return f[0]; return f[2]; };
const pad = n => String(n).padStart(2, '0');
const fmtClock = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`; };
const fmtDur = ms => { const min = Math.max(0, Math.round(ms / 60000)); const h = Math.floor(min / 60); return h ? `${h} ч ${pad(min % 60)} мин` : `${min} мин`; };
const MON_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MON_S = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const MON_SN = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const MON_NOM = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const WD = ['вс','пн','вт','ср','чт','пт','сб'];
const WD_FULL = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const dayMonth = ms => { const d = new Date(ms); return `${d.getDate()} ${MON_GEN[d.getMonth()]}`; };
const dShort = ms => { const d = new Date(ms); return `${d.getDate()} ${MON_S[d.getMonth()]}`; };
const hm = ms => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dayKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const startOfDay = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const weekStart = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
const addDays = (ms, n) => { const d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); };
const toLocalInput = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const relDays = ms => { const n = Math.round((startOfDay(Date.now()) - startOfDay(ms)) / DAY); if (n <= 0) return 'сегодня'; if (n === 1) return 'вчера'; return `${n} ${plural(n, ['день','дня','дней'])} назад`; };
const fmtIn = v => v === null || v === undefined ? '' : String(Math.round(v * 100) / 100).replace('.', ',');
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no vibration */ } };
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ================= local database (IndexedDB, fallback localStorage) ================= */
const KV = {
  db:null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('podhod', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(true); };
        r.onerror = () => res(false); r.onblocked = () => res(false);
      } catch (e) { res(false); }
    });
  },
  get(k) {
    return new Promise(res => {
      if (!this.db) { try { res(JSON.parse(localStorage.getItem('podhod:' + k) || 'null')); } catch (e) { res(null); } return; }
      try { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result ?? null); q.onerror = () => res(null); } catch (e) { res(null); }
    });
  },
  set(k, v) {
    return new Promise(res => {
      if (!this.db) { try { localStorage.setItem('podhod:' + k, JSON.stringify(v)); res(true); } catch (e) { res(false); } return; }
      try { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); }
    });
  },
  del(k) {
    return new Promise(res => {
      if (!this.db) { try { localStorage.removeItem('podhod:' + k); } catch (e) { /* ignore */ } res(true); return; }
      try { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); }
    });
  },
};

/* ================= icons ================= */
const ICONS = {
  today:'<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  log:'<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
  progress:'<path d="M4 4v16h16"/><path d="M8 15l3.5-4 3 2.5L20 7"/>',
  body:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.5 10.2a5 5 0 0 1 7 0"/><path d="M12 10.5l1.4-1.8"/>',
  settings:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  more:'<circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/>',
  star:'<path d="M12 3.6l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.3 6.9 19l1.1-5.6-4.2-3.9 5.7-.7z"/>',
  play:'<path d="M8 5.5v13l10.5-6.5z"/>',
  chevron:'<path d="M9.5 6l6 6-6 6"/>',
  up:'<path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/>',
  down:'<path d="M12 5v14M6.5 13.5L12 19l5.5-5.5"/>',
  trash:'<path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/>',
  note:'<path d="M5 4.5h14v10l-5 5H5z"/><path d="M14 19.5v-5h5"/>',
  swap:'<path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5"/>',
  repeat:'<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  download:'<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload:'<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
  share:'<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M6 11H5v9h14v-9h-1"/>',
  users:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 5"/>',
  shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01"/>',
  flame:'<path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.3 2.4-5.2 3.5-8 .7 1.6 1.9 2.6 3 3 .2-2.6 1.4-4.9 3.5-7 .6 3.3 3 5.4 3 9.5 0 4.2-2.6 8.5-6.5 8.5z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon:'<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" />',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  cloud:'<path d="M7 18.5h10.5a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.4 9.6 4.5 4.5 0 0 0 7 18.5z"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
  chat:'<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-8.5L6 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z"/><path d="M8 10h8M8 13h5"/>',
  send:'<path d="M4.5 11.8L20 4.5l-6.2 15.5-2.6-6.6z"/><path d="M11.2 13.4L20 4.5"/>',
  pill:'<path d="M10.2 4.9a4.6 4.6 0 0 1 6.5 6.5l-5.3 5.3a4.6 4.6 0 0 1-6.5-6.5z"/><path d="M7.6 7.5l6.5 6.5"/>',
  shirt:'<path d="M8.5 4L4 6.8l1.9 3.7 2.1-1V20h8V9.5l2.1 1L20 6.8 15.5 4c-.6 1.5-1.9 2.4-3.5 2.4S9.1 5.5 8.5 4z"/>',
  chest:'<path d="M4 11V9a4.5 4.5 0 0 1 4.5-4.5h7A4.5 4.5 0 0 1 20 9v2"/><rect x="3.5" y="11" width="17" height="9" rx="2"/><path d="M10.5 11v3.5h3V11"/>',
  spark:'<path d="M12 3.2l2.1 6.7 6.7 2.1-6.7 2.1L12 20.8l-2.1-6.7L3.2 12l6.7-2.1z"/>',
  snow:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.6 4.6L12 7l2.4-2.4M9.6 19.4L12 17l2.4 2.4"/>',
  box:'<path d="M4 7.8l8-4 8 4v8.4l-8 4-8-4z"/><path d="M4 7.8l8 4 8-4M12 11.8v8.4"/>',
  back:'<path d="M14.5 6l-6 6 6 6"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  gift:'<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8M12 8.5v12M12 8.5c-1.5-3.8-6-4.4-6-1.8 0 1.4 2.4 1.8 6 1.8zM12 8.5c1.5-3.8 6-4.4 6-1.8 0 1.4-2.4 1.8-6 1.8z"/>',
  user:'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  sound:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.4a7.6 7.6 0 0 1 0 11.2"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><circle class="lp-r" cx="16" cy="16" r="12.5" fill="none" stroke-width="3.4"/><path class="lp-s" d="M16 3.5a12.5 12.5 0 0 1 12.5 12.5" fill="none" stroke-width="3.4" stroke-linecap="round"/><path class="lp-s" d="M10.6 16.4l3.6 3.6 7-7.4" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ================= characters (pick one; drawn in the profile colour, animated by mood) ================= */
const mirrorX = d => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${+(100 - x).toFixed(2)} ${y}`); // absolute M/L/Q paths only
const earPair = (l, cls = 'c-main', ox = 30, oy = 32, inner = '', icls = 'c-dark') =>
  `<g class="c-ear" style="transform-origin:${ox}px ${oy}px"><path class="${cls}" d="${l}"/>${inner ? `<path class="${icls}" d="${inner}"/>` : ''}</g>` +
  `<g class="c-ear r" style="transform-origin:${100 - ox}px ${oy}px"><path class="${cls}" d="${mirrorX(l)}"/>${inner ? `<path class="${icls}" d="${mirrorX(inner)}"/>` : ''}</g>`;
const bodyBase = '<ellipse class="c-main" cx="50" cy="84" rx="22" ry="12.5"/><ellipse class="c-light" cx="50" cy="86.5" rx="11.5" ry="7.5"/>';
const CHARS = {
  cat:{ name:'Кот', face:{ ex:11, ey:47, my:62.5 },
    back:'<path class="c-tail c-stroke" style="transform-origin:66px 88px" stroke-width="7" d="M66 88 Q87 88 84 66"/>',
    body: bodyBase + earPair('M22 40 L25 12 L44 27 L22 40', 'c-main', 32, 32, 'M26.5 33 L28 19.5 L38 27.5 L26.5 33') +
      '<circle class="c-main" cx="50" cy="50" r="28"/><path class="c-wh" style="opacity:.3;stroke-width:2.4" d="M50 24.5 V31 M44 25.5 L45.5 31 M56 25.5 L54.5 31"/>' +
      '<ellipse class="c-light" cx="50" cy="61" rx="12" ry="8.5"/><path class="c-ink" d="M46.8 56.2 H53.2 L50 59.6Z"/><path class="c-wh" d="M38 59.5 L26 57.5 M38 62.5 L27 65 M62 59.5 L74 57.5 M62 62.5 L73 65"/>' },
  fox:{ name:'Лиса', face:{ ex:12, ey:44, my:66.5 },
    back:'<g class="c-tail" style="transform-origin:64px 88px"><path class="c-main" d="M62 90 Q92 92 90 64 Q89 54 81 53 Q87 72 66 80Z"/><path class="c-light" d="M90 64 Q89 54 81 53 Q84 59 83 64 Q87 62 90 64Z"/></g>',
    body: bodyBase + earPair('M20 42 L22 8 L45 26 L20 42', 'c-main', 30, 30, 'M25 34 L25.5 16 L37.5 27 L25 34') +
      '<path class="c-main" d="M21 45 Q21 24 50 24 Q79 24 79 45 Q79 64 50 77 Q21 64 21 45Z"/><path class="c-light" d="M21.5 47 Q36 53 50 54 Q64 53 78.5 47 Q76 63 50 77 Q24 63 21.5 47Z"/><ellipse class="c-ink" cx="50" cy="61.5" rx="3.6" ry="2.7"/>' },
  panda:{ name:'Панда', face:{ ex:12, ey:48, my:64, light:true },
    back:'',
    body:'<ellipse class="c-main" cx="50" cy="84" rx="22" ry="12.5"/>' + earPair('M18 27 Q18 18 27 18 Q36 18 36 27 Q36 36 27 36 Q18 36 18 27Z', 'c-ink', 27, 30) +
      '<circle class="c-light" cx="50" cy="50" r="28"/><ellipse class="c-ink" cx="38" cy="49" rx="7.5" ry="9.5" transform="rotate(-24 38 49)"/><ellipse class="c-ink" cx="62" cy="49" rx="7.5" ry="9.5" transform="rotate(24 62 49)"/><ellipse class="c-ink" cx="50" cy="59" rx="3.8" ry="2.6"/>' },
  owl:{ name:'Сова', face:{ ex:13, ey:44, my:null, big:true },
    back:'',
    body: earPair('M25 31 L22 11 L40 22 L25 31', 'c-main', 28, 26) +
      '<path class="c-main" d="M50 19 Q79 19 80 52 Q82 93 50 94 Q18 93 20 52 Q21 19 50 19Z"/><path class="c-dark" d="M22 54 Q13 72 26 85 Q29 68 22 54Z"/><path class="c-dark" d="M78 54 Q87 72 74 85 Q71 68 78 54Z"/>' +
      '<ellipse class="c-light" cx="50" cy="74" rx="17" ry="16"/><path class="c-wh" d="M43 69 q2 2.2 4 0 M52 69 q2 2.2 4 0 M47.5 75.5 q2 2.2 4 0 M43 82 q2 2.2 4 0 M52 82 q2 2.2 4 0"/>' +
      '<circle class="c-light" cx="37" cy="44" r="11"/><circle class="c-light" cx="63" cy="44" r="11"/><path class="c-beak" d="M45.5 52 H54.5 L50 60Z"/>' },
  dog:{ name:'Пёс', face:{ ex:11, ey:46, my:63.5 },
    back:'<path class="c-tail c-stroke" style="transform-origin:68px 84px" stroke-width="7" d="M68 84 Q83 80 82 66"/>',
    body: bodyBase + '<circle class="c-main" cx="50" cy="50" r="27"/><ellipse class="c-dark" cx="61" cy="45" rx="8.5" ry="8" style="opacity:.55"/>' +
      earPair('M31 28 Q14 27 14 46 Q14 58 24 61 Q28 45 35 32 L31 28', 'c-dark', 30, 30) +
      '<ellipse class="c-light" cx="50" cy="61" rx="13" ry="10"/><ellipse class="c-ink" cx="50" cy="56" rx="5" ry="3.6"/><circle class="c-shine" cx="48.3" cy="54.8" r="1.1"/>' },
  dragon:{ name:'Дракон', face:{ ex:12, ey:45, my:64.5 },
    back: earPair('M31 72 Q12 50 7 62 Q14 63 11 72 Q19 70 21 79 L31 72', 'c-dark', 31, 72) +
      '<path class="c-tail c-main" style="transform-origin:64px 88px" d="M62 90 Q84 93 88 78 L95 75 L91 84 Q86 97 62 95Z"/>',
    body:'<ellipse class="c-main" cx="50" cy="84" rx="22" ry="12.5"/><path d="M41 80 H59 M40 85 H60 M42 90 H58" style="stroke:var(--cl);stroke-width:3;stroke-linecap:round;fill:none"/>' +
      '<path class="c-light" d="M30 33 L25 15 L39 28Z"/><path class="c-light" d="M70 33 L75 15 L61 28Z"/><path class="c-dark" d="M43 26 L50 16 L57 26Z"/>' +
      '<ellipse class="c-main" cx="50" cy="50" rx="28" ry="26"/><ellipse class="c-light" cx="50" cy="61" rx="14" ry="9"/><ellipse class="c-ink" cx="45.5" cy="58.2" rx="1.6" ry="1.2"/><ellipse class="c-ink" cx="54.5" cy="58.2" rx="1.6" ry="1.2"/>' },
  plate:{ name:'Блинчик', face:{ ex:11, ey:43, my:67.5 },
    back:'',
    body:'<circle class="c-main" cx="50" cy="55" r="40"/><circle cx="50" cy="55" r="32" style="fill:none;stroke:rgba(0,0,0,.2);stroke-width:2.6"/><circle cx="50" cy="55" r="36.5" style="fill:none;stroke:rgba(255,255,255,.18);stroke-width:1.6"/><circle cx="50" cy="57" r="6.4" style="fill:#C5C9D0;stroke:rgba(0,0,0,.25)"/><circle cx="50" cy="57" r="2.5" style="fill:#2A2C31"/>' },
};
const CHAR_ORDER = ['cat', 'fox', 'panda', 'owl', 'dog', 'dragon', 'plate'];
function charFace(f, mood) {
  const L = 50 - f.ex, R = 50 + f.ex, y = f.ey, ln = f.light ? 'c-line" style="stroke:#fff' : 'c-line';
  const rx = f.big ? 4.4 : 3.6, ry = f.big ? 5.4 : 4.6;
  let eyes;
  if (mood === 'sleepy') eyes = `<path class="${ln}" d="M${L - 4} ${y} Q${L} ${y + 4} ${L + 4} ${y} M${R - 4} ${y} Q${R} ${y + 4} ${R + 4} ${y}"/>`;
  else if (mood === 'fire') eyes = `<path class="${ln}" d="M${L - 4} ${y + 1.5} Q${L} ${y - 4} ${L + 4} ${y + 1.5} M${R - 4} ${y + 1.5} Q${R} ${y - 4} ${R + 4} ${y + 1.5}"/>`;
  else { const e = f.light ? 'c-shine' : 'c-ink', sh = f.light ? 'c-ink' : 'c-shine'; eyes = `<g class="c-eyes"><ellipse class="${e}" cx="${L}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse class="${e}" cx="${R}" cy="${y}" rx="${rx}" ry="${ry}"/><circle class="${sh}" cx="${L + 1.3}" cy="${y - 1.7}" r="1.3"/><circle class="${sh}" cx="${R + 1.3}" cy="${y - 1.7}" r="1.3"/></g>`; }
  const blush = (mood === 'happy' || mood === 'fire') && !f.light ? `<ellipse class="c-blush" cx="${L - 6}" cy="${y + 9}" rx="4.5" ry="2.6"/><ellipse class="c-blush" cx="${R + 6}" cy="${y + 9}" rx="4.5" ry="2.6"/>` : '';
  const m = f.my; let mouth = '';
  if (m != null) {
    if (mood === 'sleepy') mouth = `<ellipse class="c-ink" cx="50" cy="${m + 1}" rx="2.3" ry="1.9"/>`;
    else if (mood === 'calm') mouth = `<path class="c-line" d="M45.5 ${m} Q50 ${m + 4} 54.5 ${m}"/>`;
    else { const w = mood === 'fire' ? 8 : 6, h = mood === 'fire' ? 11 : 8.5; mouth = `<path class="c-ink" d="M${50 - w} ${m - 1} Q50 ${m + h} ${50 + w} ${m - 1}Z"/><path class="c-tongue" d="M${50 - w / 2} ${m + h / 2 - 1} Q50 ${m + h / 2 + 2.5} ${50 + w / 2} ${m + h / 2 - 1} Q50 ${m + h / 2 - 2.5} ${50 - w / 2} ${m + h / 2 - 1}Z"/>`; }
  }
  return eyes + blush + mouth;
}
/* ================= companion: growth stages, gear, backgrounds, chest art ================= */
const STAGES = [
  { k:0, name:'Малыш', f:'Малышка', from:0 },
  { k:1, name:'Юный', f:'Юная', from:5 },
  { k:2, name:'Взрослый', f:'Взрослая', from:20 },
  { k:3, name:'Атлет', f:'Атлет', from:60 },
  { k:4, name:'Легенда', f:'Легенда', from:150 },
  { k:5, name:'Мифический', f:'Мифическая', from:300 },
  { k:6, name:'Бессмертный', f:'Бессмертная', from:500 },
];
const stageOf = n => STAGES.reduce((a, s) => n >= s.from ? s : a, STAGES[0]);
const tfm = (sx, sy, dy = 0, ox = 50, oy = 97) => `translate(${ox} ${oy + dy}) scale(${sx} ${sy}) translate(${-ox} ${-oy})`;
const STAGE_T = [ // characters with a separate torso
  { all:tfm(.86, .86), torso:tfm(.7, .7), head:tfm(1, 1, -2) },
  { all:'', torso:'', head:'' },
  { all:tfm(1.03, 1.03), torso:tfm(1.26, 1.08), head:'' },
  { all:tfm(1.05, 1.05), torso:tfm(1.36, 1.13), head:'' },
  { all:tfm(1.05, 1.05), torso:tfm(1.36, 1.13), head:'' },
  { all:tfm(1.05, 1.05), torso:tfm(1.36, 1.13), head:'' },
  { all:tfm(1.05, 1.05), torso:tfm(1.36, 1.13), head:'' },
];
const STAGE_T1 = [ // one-piece characters (owl, plate)
  { all:tfm(.8, .8), head:'' },
  { all:'', head:'' },
  { all:tfm(1.03, 1.03), head:tfm(1.1, 1) },
  { all:tfm(1.05, 1.05), head:tfm(1.16, 1.02) },
  { all:tfm(1.05, 1.05), head:tfm(1.16, 1.02) },
  { all:tfm(1.05, 1.05), head:tfm(1.16, 1.02) },
  { all:tfm(1.05, 1.05), head:tfm(1.16, 1.02) },
];
/* anchor points in the 100×100 viewBox: top = crown, hr = head radius (hats are drawn for 27),
   eye = [x, y, half distance between eyes], neck / waist / hand on the torso, ns = neck item scale */
const ANCH = {
  cat:   { top:[50,22.5], hr:27.5, eye:[50,47,11], neck:[50,74], waist:[50,89], hand:[75,86], abs:[50,88], back:[50,80] },
  fox:   { top:[50,24.5], hr:28,   eye:[50,44,12], neck:[50,75], waist:[50,89], hand:[75,86], abs:[50,88], back:[50,80] },
  panda: { top:[50,22.5], hr:27.5, eye:[50,48,12], neck:[50,75], waist:[50,89], hand:[75,86], abs:[50,88], back:[50,80] },
  owl:   { top:[50,20],   hr:28,   eye:[50,44,13], neck:[50,62], waist:[50,85], hand:[83,75], abs:[50,76], back:[50,64], bf:[50,79], bfs:.75 },
  dog:   { top:[50,23.5], hr:26.5, eye:[50,46,11], neck:[50,74], waist:[50,89], hand:[75,86], abs:[50,88], back:[50,80] },
  dragon:{ top:[50,24.5], hr:27,   eye:[50,45,12], neck:[50,73], waist:[50,89], hand:[75,86], abs:[50,88], back:[50,80] },
  plate: { top:[50,15.5], hr:31,   eye:[50,43,11], neck:[50,80], ns:.78, waist:[50,83], hand:[86,74], hs:1, abs:[50,80], round:1, back:[50,56], bs:1.25, bf:[50,80], bfs:.8 },
};
const CH_FEM = { fox:1, panda:1, owl:1 };
const vb = (kind, m, f) => CH_FEM[kind] ? f : m;
const stName = (st, kind) => st ? (CH_FEM[kind] ? st.f : st.name) : '';
const TORSO_RE = /^(<ellipse class="c-main" cx="50" cy="84" rx="22" ry="12\.5"\/>(?:<ellipse class="c-light" cx="50" cy="86\.5" rx="11\.5" ry="7\.5"\/>)?(?:<path d="M41 80[^>]*\/>)?)/;
const PARTS = {};
function partsOf(kind) {
  if (PARTS[kind]) return PARTS[kind];
  const c = CHARS[kind] || CHARS.cat, m = c.body.match(TORSO_RE);
  return (PARTS[kind] = m ? { torso:m[1], head:c.body.slice(m[1].length) } : { torso:'', head:c.body });
}

/* ---- 60 items: 5 slots × (8 common, 3 rare, 1 legendary) ---- */
const RAR = { c:{ n:'Обычная', s:'Обычная', col:'#9AA1AD' }, r:{ n:'Редкая', s:'Редкая', col:'#4CC3FF' }, e:{ n:'Эпическая', s:'Эпик', col:'#B67CFF' }, l:{ n:'Легендарная', s:'Легенда', col:'#F2C230' } };
const SLOTS = { head:'Голова', eyes:'Глаза', neck:'Шея и корпус', hand:'В руке', back:'Спина', pet:'Спутник', aura:'Аура', bg:'Фон' };
const SLOT_ORDER = ['head', 'eyes', 'neck', 'hand', 'back', 'pet', 'aura', 'bg'];
const SLOT_BASE = ['head', 'eyes', 'neck', 'hand', 'bg'];
const MON_IN = ['январе','феврале','марте','апреле','мае','июне','июле','августе','сентябре','октябре','ноябре','декабре'];
const HALO = (cx, cy, rx, ry) => `<ellipse class="g-halo" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#pd-gold)"/>`;
const PAW = (x, y) => `<circle class="g-paw" cx="${x}" cy="${y}" r="4.4"/>`;
const LEAF = (x, y, a) => `<ellipse class="g-leaf" cx="${x}" cy="${y}" rx="4.4" ry="2" transform="rotate(${a} ${x} ${y})"/>`;
const CHAIN = [[-13,-1.5,30],[-9.5,2.5,-30],[-5,5,15],[0,6,-10],[5,5,-15],[9.5,2.5,30],[13,-1.5,-30]].map(([x, y, a]) => `<ellipse class="g-sm" style="stroke-width:1.8" cx="${x}" cy="${y}" rx="2.7" ry="1.6" transform="rotate(${a} ${x} ${y})"/>`).join('');
const RAYS = (x, y) => `<path class="g-gold" d="M${x} ${y - 9}l1.6 3.7 3.7 1.6-3.7 1.6L${x} ${y + 2.6}l-1.6-3.7L${x - 5.3} ${y - 3.7}l3.7-1.6z"/>`;
const ITEMS = [
  /* head: origin = crown, drawn for head radius 27, +y down */
  { id:'cap', s:'head', t:-15, r:'c', n:'Кепка', d:'<path class="g-a" d="M-22 8 Q-23 -12 0 -12.5 Q23 -12 22 8Z"/><path class="g-sd" style="stroke-width:1.2;opacity:.55" d="M0 -12 V7 M-11 -9.5 Q-13.5 -1 -13 7.5 M11 -9.5 Q13.5 -1 13 7.5"/><circle class="g-b" cx="0" cy="-12.6" r="2.3"/><path class="g-b" d="M-23 6.5 Q0 12 23 6.5 Q28 9 25 12.5 Q0 18.5 -25 12.5 Q-28 9 -23 6.5Z"/>' },
  { id:'beanie', s:'head', t:-23.5, r:'c', n:'Шапка-бини', d:'<path class="g-a" d="M-21.5 9 Q-23 -16 0 -16.5 Q23 -16 21.5 9Z"/><rect class="g-b" x="-23.5" y="3" width="47" height="10" rx="5"/><path class="g-sm" style="stroke-width:1.5;opacity:.6" d="M-17 5.5v5 M-11 5.5v5 M-5 5.5v5 M1 5.5v5 M7 5.5v5 M13 5.5v5 M19 5.5v5"/><circle class="g-b" cx="0" cy="-17.5" r="5.5"/>' },
  { id:'headband', s:'head', t:3, r:'c', n:'Повязка на лоб', d:'<path class="g-a" d="M-24.5 8.5 Q0 3 24.5 8.5 L24.5 15 Q0 9.5 -24.5 15Z"/><path class="g-sd" style="stroke-width:1.1;opacity:.6" d="M-24 11.8 Q0 6.3 24 11.8"/><path class="g-b" d="M22.5 10 L31 6 L30.5 13.2Z M22.5 12.5 L29.5 19.5 L25.5 20.5Z"/>' },
  { id:'visor', s:'head', t:1.5, r:'c', n:'Козырёк', d:'<path class="g-a" d="M-24.5 7 Q0 1.5 24.5 7 L24.5 12.5 Q0 7 -24.5 12.5Z"/><path class="g-b" d="M-17 10.5 Q0 7 17 10.5 Q15 14 0 15 Q-15 14 -17 10.5Z"/>' },
  { id:'bandana', s:'head', t:-13, r:'c', n:'Бандана', d:'<path class="g-a" d="M-23.5 10 Q-24 -12 0 -12.5 Q24 -12 23.5 10 Q0 3.5 -23.5 10Z"/><circle class="g-b" cx="-12" cy="-3" r="1.6"/><circle class="g-b" cx="-2" cy="-8" r="1.6"/><circle class="g-b" cx="9" cy="-4" r="1.6"/><circle class="g-b" cx="-5" cy="3" r="1.6"/><circle class="g-b" cx="14" cy="3.5" r="1.6"/><path class="g-a" d="M21.5 6 L32 3.5 L29 11Z M21.5 8.5 L30 15.5 L25 15.5Z"/>' },
  { id:'bucket', s:'head', t:-14.5, r:'c', n:'Панама', d:'<path class="g-a" d="M-17 4 Q-16 -14 0 -14 Q16 -14 17 4Z"/><path class="g-sd" style="stroke-width:1.2;opacity:.6" d="M-16.5 0 Q0 -3 16.5 0"/><path class="g-b" d="M-30 7 Q0 -1 30 7 Q29 13 0 13 Q-29 13 -30 7Z"/>' },
  { id:'phones', s:'head', t:-13.5, r:'c', n:'Наушники', d:'<path class="g-sm" style="stroke-width:4.5" d="M-25 20 Q-27 -11 0 -11 Q27 -11 25 20"/><rect class="g-b" x="-32" y="14" width="10" height="17" rx="4.5"/><rect class="g-b" x="22" y="14" width="10" height="17" rx="4.5"/><rect class="g-a" x="-30" y="17" width="6" height="11" rx="3"/><rect class="g-a" x="24" y="17" width="6" height="11" rx="3"/>' },
  { id:'bike', s:'head', t:-15.5, r:'c', n:'Велошлем', d:'<path class="g-a" d="M-25 10 Q-25 -15 2 -15.5 Q26 -15 26.5 4 L22 10.5 Q0 4.5 -25 10Z"/><path class="g-b" d="M-15 -6 Q-11 -12 -6.5 -6.5Z M-3 -8.5 Q1 -14 5 -8.5Z M9 -7.5 Q13 -11.5 16.5 -5.5Z"/><path class="g-b" d="M-25 10 Q0 4.5 22 10.5 L23 13 Q0 7.5 -24.5 12.5Z"/>' },
  { id:'boxhelm', s:'head', t:-14.5, r:'r', n:'Боксёрский шлем', d:'<path class="g-a" d="M-28.5 26 Q-31 -14 0 -14.5 Q31 -14 28.5 26 L21 26 Q22.5 4 0 4 Q-22.5 4 -21 26Z"/><path class="g-w" d="M-28.5 26 L-21 26 Q-21.5 16 -19 9 L-27.5 8.5Z M28.5 26 L21 26 Q21.5 16 19 9 L27.5 8.5Z"/><path class="g-w" d="M-14 -11.5 Q0 -15 14 -11.5 L13 -7 Q0 -10 -13 -7Z"/>' },
  { id:'coachcap', s:'head', t:-12.5, r:'r', n:'Кепка «Тренер»', d:'<path class="g-a" d="M-22 8 Q-23 -12 0 -12.5 Q23 -12 22 8Z"/><path class="g-w" d="M-12.5 8 Q-13.5 -10 0 -12.2 Q13.5 -10 12.5 8Z"/><path class="g-a" d="M-6 0 L0 -5 L6 0 L6 3 L0 -2 L-6 3Z"/><path class="g-b" d="M-23 6.5 Q0 12 23 6.5 Q28 9 25 12.5 Q0 18.5 -25 12.5 Q-28 9 -23 6.5Z"/>' },
  { id:'laurel', s:'head', t:-9.5, r:'r', n:'Лавровый венок', d:LEAF(-24, 12, 75) + LEAF(-23, 5.5, 60) + LEAF(-20, -.5, 40) + LEAF(-15, -5, 22) + LEAF(-8.5, -7.2, 8) + LEAF(24, 12, -75) + LEAF(23, 5.5, -60) + LEAF(20, -.5, -40) + LEAF(15, -5, -22) + LEAF(8.5, -7.2, -8) + '<path class="g-a" d="M-25 15 L-30 23 L-25.5 21.5 L-23 25Z M25 15 L30 23 L25.5 21.5 L23 25Z"/>' },
  { id:'crown', s:'head', t:-23.5, r:'l', n:'Корона чемпиона', d:HALO(0, -5, 30, 20) + '<path class="g-gold" d="M-19 6 L-21.5 -15 L-10.5 -5 L0 -19.5 L10.5 -5 L21.5 -15 L19 6Z"/><path class="g-gold2" d="M-19.6 1.5 H19.6 L19 8 H-19Z"/><circle class="g-gold" cx="-21.5" cy="-16" r="2.5"/><circle class="g-gold" cx="0" cy="-20.5" r="2.7"/><circle class="g-gold" cx="21.5" cy="-16" r="2.5"/><circle class="g-gem" cx="0" cy="-4" r="3.3"/><circle class="g-w" cx="-10" cy="4.7" r="1.5"/><circle class="g-w" cx="10" cy="4.7" r="1.5"/><path class="g-hl" d="M-15 -8 L-13.5 1"/>' },
  /* eyes: origin between the eyes, eyes at ±11.5 */
  { id:'glasses', s:'eyes', r:'c', n:'Очки', d:'<circle class="g-glass" cx="-11.5" cy="0" r="7"/><circle class="g-glass" cx="11.5" cy="0" r="7"/><path class="g-sm" style="stroke-width:2.2" d="M-4.5 0 a7 7 0 1 1 -14 0 a7 7 0 1 1 14 0Z M18.5 0 a7 7 0 1 1 -14 0 a7 7 0 1 1 14 0Z M-4.5 -1 Q0 -3.5 4.5 -1"/>' },
  { id:'square', s:'eyes', r:'c', n:'Квадратные очки', d:'<rect class="g-glass" x="-19" y="-5.5" width="15" height="11" rx="2.5"/><rect class="g-glass" x="4" y="-5.5" width="15" height="11" rx="2.5"/><rect class="g-sm" style="stroke-width:2.4" x="-19" y="-5.5" width="15" height="11" rx="2.5"/><rect class="g-sm" style="stroke-width:2.4" x="4" y="-5.5" width="15" height="11" rx="2.5"/><path class="g-sm" style="stroke-width:2.2" d="M-4 -2 H4"/>' },
  { id:'round', s:'eyes', r:'c', n:'Круглые очки', d:'<circle class="g-glass" cx="-11.5" cy="0" r="8"/><circle class="g-glass" cx="11.5" cy="0" r="8"/><path class="g-sm" style="stroke-width:1.6" d="M-3.5 0 a8 8 0 1 1 -16 0 a8 8 0 1 1 16 0Z M19.5 0 a8 8 0 1 1 -16 0 a8 8 0 1 1 16 0Z M-3.5 -1.5 Q0 -4.5 3.5 -1.5"/>' },
  { id:'shades', s:'eyes', r:'c', n:'Тёмные очки', d:'<path class="g-lens" d="M-20 -5 H-3.5 L-4.5 2.5 Q-6.5 6 -12 6 Q-18.5 6 -19.5 2Z M20 -5 H3.5 L4.5 2.5 Q6.5 6 12 6 Q18.5 6 19.5 2Z"/><path class="g-a" d="M-21 -7.5 H21 V-4 H-21Z"/><path class="g-hl" d="M-16.5 -2 L-13 -2.5 M13 -2.5 L16.5 -2"/>' },
  { id:'aviator', s:'eyes', r:'c', n:'Авиаторы', d:'<path class="g-lens" d="M-19 -5 Q-11.5 -6.5 -4 -5 Q-3.5 4 -10.5 6.5 Q-18.5 6 -19 -5Z M19 -5 Q11.5 -6.5 4 -5 Q3.5 4 10.5 6.5 Q18.5 6 19 -5Z"/><path class="g-sm" style="stroke-width:1.7" d="M-19 -5 Q-11.5 -6.5 -4 -5 Q-3.5 4 -10.5 6.5 Q-18.5 6 -19 -5Z M19 -5 Q11.5 -6.5 4 -5 Q3.5 4 10.5 6.5 Q18.5 6 19 -5Z M-4 -4.6 Q0 -6.8 4 -4.6"/><path class="g-hl" d="M-15.5 -3 L-12 -3.6 M12 -3.6 L15.5 -3"/>' },
  { id:'sport', s:'eyes', r:'c', n:'Спортивные очки', d:'<path class="g-a" d="M-22 -6 Q0 -10 22 -6 Q23.5 3 14 5.5 Q6 6 2.5 1.5 Q0 0 -2.5 1.5 Q-6 6 -14 5.5 Q-23.5 3 -22 -6Z"/><path class="g-lens" d="M-19.5 -4.6 Q-11 -7 -3.2 -4.8 Q-2 2.4 -8 3.8 Q-17.5 4.3 -19.5 -4.6Z M19.5 -4.6 Q11 -7 3.2 -4.8 Q2 2.4 8 3.8 Q17.5 4.3 19.5 -4.6Z"/><path class="g-hl" d="M-16.5 -3 L-12.5 -3.8 M13 -3.8 L17 -3"/>' },
  { id:'swim', s:'eyes', r:'c', n:'Очки для плавания', d:'<path class="g-sd" style="stroke-width:2.2" d="M-19 0 H-28 M19 0 H28 M-4 0 H4"/><ellipse class="g-a" cx="-11.5" cy="0" rx="7.6" ry="6"/><ellipse class="g-a" cx="11.5" cy="0" rx="7.6" ry="6"/><ellipse class="g-lens" style="opacity:.6" cx="-11.5" cy="0" rx="5.2" ry="3.8"/><ellipse class="g-lens" style="opacity:.6" cx="11.5" cy="0" rx="5.2" ry="3.8"/><path class="g-hl" d="M-14.5 -1.6 L-12 -2.2 M8.5 -2.2 L11 -1.6"/>' },
  { id:'ski', s:'eyes', r:'c', n:'Горнолыжная маска', d:'<path class="g-b" d="M-30 -3 H30 V3 H-30Z"/><path class="g-a" d="M-22 -8 Q0 -11 22 -8 Q24 2 16 7 Q8 8 4 4 Q0 2 -4 4 Q-8 8 -16 7 Q-24 2 -22 -8Z"/><path class="g-lens" style="opacity:.78" d="M-19.5 -6 Q0 -8.5 19.5 -6 Q21 1.5 15 4.6 Q8 5.5 4.5 2.5 Q0 .5 -4.5 2.5 Q-8 5.5 -15 4.6 Q-21 1.5 -19.5 -6Z"/><path class="g-hl" d="M-15 -4 L-9 -5"/>' },
  { id:'neonvisor', s:'eyes', r:'r', n:'Неоновый визор', d:'<path class="g-k" d="M-23 -6 Q0 -9 23 -6 L22 4 Q0 7 -22 4Z"/><path class="g-a" d="M-23 -6 Q0 -9 23 -6 L23 -3.5 Q0 -6.5 -23 -3.5Z"/><path class="g-cy" style="opacity:.35" d="M-21 -2.5 Q0 -5.5 21 -2.5 L21 2 Q0 -1 -21 2Z"/><path class="g-cy" d="M-20 -1.4 Q0 -4.2 20 -1.4 L20 .6 Q0 -2.2 -20 .6Z"/>' },
  { id:'mirror', s:'eyes', r:'r', n:'Зеркальные очки', d:'<path class="g-silver" d="M-19 -5 Q-11.5 -6.5 -4 -5 Q-3.5 4 -10.5 6.5 Q-18.5 6 -19 -5Z M19 -5 Q11.5 -6.5 4 -5 Q3.5 4 10.5 6.5 Q18.5 6 19 -5Z"/><path class="g-w" style="opacity:.85" d="M-17 -3 L-11 -4.4 L-15 3.5Z M6 -4.4 L12 -4.6 L8 3Z"/><path class="g-sm" style="stroke-width:1.9" d="M-19 -5 Q-11.5 -6.5 -4 -5 Q-3.5 4 -10.5 6.5 Q-18.5 6 -19 -5Z M19 -5 Q11.5 -6.5 4 -5 Q3.5 4 10.5 6.5 Q18.5 6 19 -5Z M-4 -4.6 Q0 -6.8 4 -4.6"/>' },
  { id:'speed', s:'eyes', r:'r', n:'Очки «Скорость»', d:'<path class="g-a" d="M-23 -6.5 Q0 -9 23 -6.5 Q24 3 13 5.5 Q3 6 0 1.5 Q-3 6 -13 5.5 Q-24 3 -23 -6.5Z"/><path class="g-lens" d="M-20.5 -4.6 Q-11 -6.6 -2.5 -4.6 Q-2 2.6 -9 3.6 Q-19 3.8 -20.5 -4.6Z M20.5 -4.6 Q11 -6.6 2.5 -4.6 Q2 2.6 9 3.6 Q19 3.8 20.5 -4.6Z"/><path class="g-y" d="M-20 -2.5 H-3 V-1 H-20Z M3 -2.5 H20 V-1 H3Z M-18 .6 H-4 V1.8 H-18Z M4 .6 H18 V1.8 H4Z"/>' },
  { id:'goldvisor', s:'eyes', r:'l', n:'Золотой визор', d:HALO(0, 0, 32, 14) + '<path class="g-gold" d="M-23 -6 Q0 -9.5 23 -6 Q24.5 3 15 6 Q7 6.5 3 2 Q0 .5 -3 2 Q-7 6.5 -15 6 Q-24.5 3 -23 -6Z"/><path class="g-gold2" d="M-20 -4 Q-11 -6.5 -3.5 -4.2 Q-2.5 2.5 -8.5 3.8 Q-18 4.2 -20 -4Z M20 -4 Q11 -6.5 3.5 -4.2 Q2.5 2.5 8.5 3.8 Q18 4.2 20 -4Z"/><path class="g-hl" d="M-16.5 -2.6 L-12 -3.4 M12 -3.4 L16.5 -2.6"/>' },
  /* neck: origin = where the head meets the torso (waist items use the waist anchor) */
  { id:'towel', s:'neck', r:'c', n:'Полотенце', d:'<path class="g-a" d="M-19 -3 Q0 7 19 -3 Q23 -1 22.5 4 Q0 14.5 -22.5 4 Q-23 -1 -19 -3Z"/><path class="g-a" d="M-22.5 3 L-15.5 6.5 L-14.8 18.5 Q-18 20.5 -21.6 18.5Z"/><path class="g-sd" style="stroke-width:1.4;opacity:.8" d="M-20.8 15.2 L-15.2 15.6 M-21 12.6 L-15.4 13"/>' },
  { id:'whistle', s:'neck', r:'c', n:'Свисток', d:'<path class="g-sd" style="stroke-width:1.6" d="M-12 -3 Q-6 6 0 9 Q6 6 12 -3"/><path class="g-a" d="M-5 9 H5 A3.6 3.6 0 0 1 5 16.2 H-2 A4.4 4.4 0 0 1 -5 9Z"/><rect class="g-b" x="4" y="9" width="5.5" height="3.6" rx="1"/><circle class="g-b" cx="-1.5" cy="12.6" r="1.6"/>' },
  { id:'scarf', s:'neck', r:'c', n:'Шарф', d:'<path class="g-a" d="M-20 -3 Q0 8 20 -3 L21 4 Q0 15 -21 4Z"/><path class="g-a" d="M10 6 L17 5 L19 21 L12 21.5Z"/><path class="g-b" d="M10.9 10 L17.6 9.3 L18 12.3 L11.2 13Z"/><path class="g-sd" style="stroke-width:1.3" d="M12.6 21.5 v3 M15.3 21.3 v3 M18 21 v3"/>' },
  { id:'badge', s:'neck', r:'c', n:'Бейдж участника', d:'<path class="g-sm" style="stroke-width:1.8" d="M-11 -3 L-2 10 M11 -3 L2 10"/><rect class="g-a" x="-6.5" y="9" width="13" height="10" rx="2"/><rect class="g-b" x="-4.5" y="11" width="9" height="2.6" rx="1"/><rect class="g-b" x="-4.5" y="15" width="5" height="1.8" rx=".9"/>' },
  { id:'tag', s:'neck', r:'c', n:'Жетон', d:'<path class="g-sd" style="stroke-width:1.3;stroke-dasharray:1.3 1.3" d="M-12 -3 Q0 9 12 -3"/><rect class="g-a" x="-4" y="4.5" width="8" height="11" rx="3.5"/><circle class="g-b" cx="0" cy="7" r="1"/><path class="g-sd" style="stroke-width:.9;opacity:.8" d="M-2 10 H2 M-2 12 H1"/>' },
  { id:'stopwatch', s:'neck', r:'c', n:'Секундомер', d:'<path class="g-sd" style="stroke-width:1.5" d="M-11 -3 Q0 7 11 -3"/><rect class="g-b" x="-1.5" y="4.5" width="3" height="3" rx=".8"/><circle class="g-a" cx="0" cy="13" r="6"/><circle class="g-b" cx="0" cy="13" r="4.2"/><path class="g-sm" style="stroke-width:1.2" d="M0 13 V10 M0 13 L2.2 14.3"/>' },
  { id:'neckband', s:'neck', r:'c', n:'Бандана на шее', d:'<path class="g-a" d="M-19 -2 Q0 6 19 -2 L13 4 L0 17 L-13 4Z"/><circle class="g-b" cx="-6" cy="5" r="1.4"/><circle class="g-b" cx="5" cy="7" r="1.4"/><circle class="g-b" cx="0" cy="12" r="1.4"/><circle class="g-b" cx="-1" cy="3" r="1.4"/>' },
  { id:'chain', s:'neck', r:'c', n:'Цепь', d:CHAIN + '<rect class="g-a" x="-3.5" y="7" width="7" height="7" rx="1.5" transform="rotate(45 0 10.5)"/>' },
  { id:'medal', s:'neck', r:'r', n:'Медаль призёра', d:'<path class="g-a" d="M-11 -4 L-5 -4 L1.5 9 L-4.5 9Z"/><path class="g-w" d="M11 -4 L5 -4 L-1.5 9 L4.5 9Z"/><circle class="g-silver" cx="0" cy="13.5" r="6.2"/><circle class="g-silver2" cx="0" cy="13.5" r="4.3"/><path class="g-a" d="M0 10.6 L1 12.6 L3.1 12.9 L1.6 14.3 L2 16.4 L0 15.4 L-2 16.4 L-1.6 14.3 L-3.1 12.9 L-1 12.6Z"/>' },
  { id:'fanscarf', s:'neck', r:'r', n:'Шарф болельщика', d:'<path class="g-a" d="M-20 -3 Q0 8 20 -3 L21 4 Q0 15 -21 4Z"/><path class="g-w" d="M-12 1.6 L-7 3.4 L-7.6 9.6 L-12.6 7.6Z M-2 4.4 L3 4.3 L3 10.7 L-2 10.8Z M8 3.3 L13 1.4 L13.6 7.4 L8.6 9.4Z"/><path class="g-a" d="M10 6 L17 5 L19 21 L12 21.5Z"/><path class="g-w" d="M10.8 9.5 L17.5 8.8 L17.9 12 L11.1 12.6Z M11.4 15 L18.2 14.4 L18.5 17.4 L11.7 18Z"/>' },
  { id:'neckphones', s:'neck', r:'r', n:'Наушники на шее', d:'<path style="fill:none;stroke:#1C1D21;stroke-width:3.5;stroke-linecap:round" d="M-15 0 Q0 9 15 0"/><rect class="g-a" x="-21" y="-5" width="9" height="12" rx="4"/><rect class="g-a" x="12" y="-5" width="9" height="12" rx="4"/><rect class="g-k" x="-19" y="-3" width="5" height="8" rx="2.5"/><rect class="g-k" x="14" y="-3" width="5" height="8" rx="2.5"/>' },
  { id:'belt', s:'neck', r:'l', at:'waist', n:'Золотой пояс', d:HALO(0, 1, 30, 11) + '<path class="g-belt" d="M-22.5 -3.6 Q0 -1 22.5 -3.6 L23 3.6 Q0 6.2 -23 3.6Z"/><rect class="g-gold2" x="-19" y="-3" width="5" height="6" rx="1.2"/><rect class="g-gold2" x="14" y="-3" width="5" height="6" rx="1.2"/><ellipse class="g-gold" cx="0" cy=".8" rx="9" ry="7"/><ellipse class="g-gold2" cx="0" cy=".8" rx="5.6" ry="4.3"/><circle class="g-gem" cx="0" cy=".8" r="2.4"/><path class="g-hl" d="M-5.5 -3 L-3 -4.6"/>' },
  /* hand: origin = paw */
  { id:'dumbbell', s:'hand', r:'c', n:'Гантель', d:'<g transform="rotate(-28)"><rect class="g-b" x="-8.5" y="-1.6" width="17" height="3.2" rx="1.6"/><rect class="g-a" x="-13.5" y="-6.5" width="5.5" height="13" rx="1.8"/><rect class="g-a" x="8" y="-6.5" width="5.5" height="13" rx="1.8"/></g>' + PAW(0, 0) },
  { id:'kettle', s:'hand', r:'c', n:'Гиря', d:'<g transform="translate(0 -5)"><path class="g-sm" style="stroke-width:3" d="M-5 4 Q-5.5 -3 0 -3 Q5.5 -3 5 4"/><circle class="g-a" cx="0" cy="8.5" r="6.4"/><path class="g-b" style="opacity:.55" d="M-6 9.5 Q0 12.5 6 9.5 Q5 14 0 14.6 Q-5 14 -6 9.5Z"/></g>' + PAW(0, -7.5) },
  { id:'shaker', s:'hand', r:'c', n:'Шейкер', d:'<rect class="g-a" x="-5.5" y="-14" width="11" height="17" rx="3"/><rect class="g-b" x="-6" y="-17.5" width="12" height="5" rx="2"/><rect class="g-b" x="-2" y="-20.5" width="4" height="3.5" rx="1"/><path class="g-sd" style="stroke-width:1.2;opacity:.6" d="M-3.4 -6 H3.4 M-3.4 -3 H3.4"/>' + PAW(-4.5, -1) },
  { id:'bottle', s:'hand', r:'c', n:'Бутылка воды', d:'<rect class="g-a" x="-4" y="-16" width="8" height="18" rx="3"/><rect class="g-b" x="-2.6" y="-20" width="5.2" height="4.5" rx="1"/><path class="g-b" style="opacity:.7" d="M-4 -9 h8 v3 h-8Z"/>' + PAW(-3.5, -2) },
  { id:'rope', s:'hand', r:'c', n:'Скакалка', d:'<path class="g-sm" style="stroke-width:1.5" d="M1 -6 Q12 -24 -4 -25 Q-18 -23 -13 -7"/><rect class="g-b" x="-1.8" y="-10" width="3.6" height="9" rx="1.8" transform="rotate(18)"/><rect class="g-b" x="-15" y="-11" width="3.6" height="9" rx="1.8" transform="rotate(-12 -13 -6)"/>' + PAW(0, 0) },
  { id:'grip', s:'hand', r:'c', n:'Кистевой эспандер', d:'<path class="g-a" d="M-2 -14 L-6.5 3 L-3 3.6 L1 -12Z M2 -14 L6.5 3 L3 3.6 L-1 -12Z"/><path class="g-sd" style="stroke-width:1.3" d="M-2 -12.5 q2 -3.4 4 0"/>' + PAW(0, 2) },
  { id:'plate5', s:'hand', r:'c', n:'Блин 5 кг', d:'<circle class="g-a" cx="0" cy="-7" r="9"/><circle class="g-b" cx="0" cy="-7" r="6.2"/><circle class="g-a" cx="0" cy="-7" r="2.2"/><path class="g-sm" style="stroke-width:.9" d="M-2.6 -13.6 h1.6 l-.5 2 M.6 -13.6 h2 v2 h-2"/>' + PAW(-6, 0) },
  { id:'chalk', s:'hand', r:'c', n:'Мешочек магнезии', d:'<path class="g-a" d="M-6.5 -12 h13 l1 13 q0 4 -7.5 4 q-7.5 0 -7.5 -4Z"/><path class="g-b" d="M-7 -14.5 h14 v3.4 h-14Z"/><circle class="g-b" cx="2" cy="-16" r="1.4"/><circle class="g-b" cx="-1.5" cy="-17.2" r="1"/>' + PAW(-6, -2) },
  { id:'minibar', s:'hand', r:'r', n:'Мини-штанга', d:'<g transform="rotate(-18)"><rect class="g-silver2" x="-17" y="-1.3" width="34" height="2.6" rx="1.3"/><rect class="g-k" x="-15.5" y="-7" width="4.5" height="14" rx="1.5"/><rect class="g-a" x="-11.2" y="-5.5" width="3.4" height="11" rx="1.2"/><rect class="g-k" x="11" y="-7" width="4.5" height="14" rx="1.5"/><rect class="g-a" x="7.8" y="-5.5" width="3.4" height="11" rx="1.2"/></g>' + PAW(0, 0) },
  { id:'glove', s:'hand', r:'r', n:'Боксёрская перчатка', d:'<path class="g-a" d="M-8 -6 Q-9 -17 1 -17 Q10 -17 9 -6 Q9 1 4 2 H-4 Q-8 1 -8 -6Z"/><path class="g-a" d="M-8 -10 Q-13 -10 -12 -4.5 Q-11 -.5 -7 -1.5Z"/><path class="g-sd" style="stroke-width:1.1;opacity:.6" d="M-3 -13 Q2 -15 6 -12"/><rect class="g-w" x="-5" y="1" width="10" height="6" rx="2"/>' },
  { id:'flag', s:'hand', r:'r', n:'Флаг команды', d:'<rect class="g-silver2" x="-1" y="-30" width="2" height="31" rx="1"/><path class="g-a" d="M1 -29 L18 -25.5 L1 -17.5Z"/><path class="g-w" d="M1 -25.6 L11.5 -23.6 L1 -20.6Z"/>' + PAW(0, 0) },
  { id:'cup', s:'hand', r:'l', n:'Золотой кубок', d:HALO(0, -12, 17, 15) + '<path class="g-gold" d="M-7.5 -21 H7.5 Q7.5 -10.5 0 -7.5 Q-7.5 -10.5 -7.5 -21Z"/><path style="fill:none;stroke:#C8940C;stroke-width:1.7" d="M-7.3 -19 Q-12.5 -19 -11.5 -14 Q-10.5 -11 -6.2 -12 M7.3 -19 Q12.5 -19 11.5 -14 Q10.5 -11 6.2 -12"/><rect class="g-gold2" x="-1.5" y="-8" width="3" height="4.2"/><rect class="g-gold" x="-5.5" y="-4.4" width="11" height="3.2" rx="1"/><path class="g-hl" d="M-4.5 -18.5 L-3.5 -12"/>' + PAW(0, -2) },
  /* backgrounds: a separate 100×100 layer under the character */
  { id:'gym', s:'bg', r:'c', n:'Зал', d:'<rect class="b-0" width="100" height="100"/><path class="b-1" d="M0 76 H100 V100 H0Z"/><path class="b-2" d="M11 26 h4 v50 h-4Z M85 26 h4 v50 h-4Z M8 42 h84 v3 h-84Z"/><rect class="b-3" x="17" y="34" width="5" height="19" rx="1.6"/><rect class="b-3" x="22.5" y="37" width="3.5" height="13" rx="1.2"/><rect class="b-3" x="78" y="34" width="5" height="19" rx="1.6"/><rect class="b-3" x="74" y="37" width="3.5" height="13" rx="1.2"/><path class="b-lane" d="M0 86 H100"/>' },
  { id:'stadium', s:'bg', r:'c', n:'Стадион', d:'<rect class="b-0" width="100" height="100"/><path class="b-1" d="M0 18 H100 V42 H0Z"/><path class="b-lane" style="opacity:.25" d="M0 24 H100 M0 30 H100 M0 36 H100"/><circle class="b-3" cx="12" cy="9" r="4"/><circle class="b-3" cx="88" cy="9" r="4"/><path class="b-2" d="M0 66 H100 V100 H0Z"/><path class="b-lane" d="M0 74 H100 M0 82 H100 M0 91 H100"/>' },
  { id:'mountains', s:'bg', r:'c', n:'Горы', d:'<rect class="b-0" width="100" height="100"/><circle class="b-1" cx="78" cy="22" r="8"/><path class="b-1" d="M-5 80 L22 46 L38 62 L58 33 L82 60 L105 44 V105 H-5Z"/><path class="b-snow" d="M58 33 L51.5 42 L55.5 41 L58.5 45 L62 41 L65.5 43Z M22 46 L17.5 52 L21 51 L24 54Z"/><path class="b-3" d="M-5 90 L30 68 L52 81 L76 63 L105 83 V105 H-5Z"/>' },
  { id:'park', s:'bg', r:'c', n:'Парк', d:'<rect class="b-0" width="100" height="100"/><path class="b-2" d="M0 80 Q50 72 100 80 V100 H0Z"/><rect class="b-3" x="15" y="52" width="3" height="26"/><circle class="b-1" cx="16.5" cy="44" r="13"/><circle class="b-2" cx="12" cy="40" r="7"/><rect class="b-3" x="83" y="56" width="3" height="22"/><circle class="b-1" cx="84.5" cy="48" r="11"/><circle class="b-2" cx="88" cy="45" r="6"/><circle class="b-1" cx="70" cy="18" r="6"/>' },
  { id:'beach', s:'bg', r:'c', n:'Пляж', d:'<rect class="b-0" width="100" height="100"/><circle style="fill:#FFD27A;opacity:.85" cx="72" cy="30" r="12"/><path class="b-1" d="M0 56 H100 V72 H0Z"/><path class="b-lane" d="M6 61 q4 -2 8 0 t8 0 M54 65 q4 -2 8 0 t8 0 M30 68 q4 -2 8 0 t8 0"/><path class="b-3" d="M0 72 Q50 66 100 74 V100 H0Z"/>' },
  { id:'city', s:'bg', r:'c', n:'Город', d:'<rect class="b-0" width="100" height="100"/><path class="b-1" d="M0 52 h14 v-14 h12 v24 h10 v-30 h14 v20 h12 v-10 h12 v22 h12 v-8 h14 V100 H0Z"/><path class="b-2" d="M0 72 h20 v-8 h16 v12 h18 v-16 h14 v10 h16 v-6 h16 V100 H0Z"/><path class="b-lane" style="stroke-width:2;opacity:.35" d="M30 40 v3 M30 46 v3 M44 38 v3 M44 44 v3 M66 52 v3 M88 58 v3"/>' },
  { id:'track', s:'bg', r:'c', n:'Беговая дорожка', d:'<rect class="b-0" width="100" height="100"/><path class="b-2" d="M30 46 H70 L104 100 H-4Z"/><path class="b-lane" d="M38 46 L18 100 M46 46 L38 100 M54 46 L62 100 M62 46 L82 100"/><path class="b-1" d="M0 34 H100 V46 H0Z"/>' },
  { id:'pool', s:'bg', r:'c', n:'Бассейн', d:'<rect class="b-0" width="100" height="100"/><path class="b-2" d="M0 40 H100 V100 H0Z"/><path class="b-lane" style="stroke-dasharray:3 3" d="M0 55 H100 M0 72 H100 M0 89 H100"/><path class="b-1" d="M0 36 H100 V40 H0Z"/><path class="b-lane" style="opacity:.3" d="M10 47 q5 -2 10 0 t10 0 M60 64 q5 -2 10 0 t10 0 M25 81 q5 -2 10 0 t10 0"/>' },
  { id:'sunset', s:'bg', r:'r', n:'Закат', d:'<rect class="b-x" style="fill:#FF8A3D;opacity:.35" width="100" height="100"/><path class="b-x" style="fill:#FF8A3D;opacity:.45" d="M0 30 H100 V60 H0Z"/><circle style="fill:#FFC266" cx="22" cy="54" r="12"/><path class="b-dark" style="opacity:.55" d="M0 62 H100 V100 H0Z"/><path class="b-x" style="fill:#FF8A3D;opacity:.7" d="M30 66 H70 V68 H30Z M38 72 H62 V74 H38Z M44 78 H56 V79.5 H44Z"/>' },
  { id:'nightcity', s:'bg', r:'r', n:'Ночной город', d:'<rect style="fill:#13183A" width="100" height="100"/><circle style="fill:#E9E9F2" cx="80" cy="18" r="6"/><path class="b-1" style="opacity:.55" d="M0 56 h14 v-16 h12 v26 h10 v-32 h14 v22 h12 v-10 h12 v24 h12 v-8 h14 V100 H0Z"/><path class="b-y" d="M17 46 h3 v3 h-3Z M30 54 h3 v3 h-3Z M40 40 h3 v3 h-3Z M43 50 h3 v3 h-3Z M54 52 h3 v3 h-3Z M66 60 h3 v3 h-3Z M78 62 h3 v3 h-3Z M88 66 h3 v3 h-3Z"/><path class="b-2" d="M0 80 H100 V100 H0Z"/>' },
  { id:'aurora', s:'bg', r:'r', n:'Северное сияние', d:'<rect class="b-dark" width="100" height="100"/><path class="b-x" style="fill:none;stroke:#3EDC8F;stroke-width:9;opacity:.45;stroke-linecap:round" d="M-5 34 Q20 16 45 30 T105 22"/><path class="b-neon" style="stroke-width:6;opacity:.5;stroke-linecap:round" d="M-5 48 Q25 30 50 44 T105 36"/><path class="b-star" style="fill:#fff;opacity:.8" d="M12 12h1v1h-1Z M30 8h1v1h-1Z M70 10h1v1h-1Z M88 16h1v1h-1Z M56 6h1v1h-1Z"/><path class="b-x" style="fill:#0F1A2C" d="M-5 84 L20 66 L40 78 L62 60 L105 82 V105 H-5Z"/>' },
  { id:'neon', s:'bg', r:'l', n:'Неоновый фон', d:'<rect class="b-dark" width="100" height="100"/><path class="b-neon w" d="M0 74 H100 M0 80 H100 M0 88 H100 M0 99 H100 M50 64 L50 100 M50 64 L22 100 M50 64 L-6 100 M50 64 L78 100 M50 64 L106 100"/><circle class="b-neon g" cx="50" cy="44" r="21"/><circle class="b-neon" cx="50" cy="44" r="21"/><path class="b-dark" d="M26 46 H74 V49 H26Z M26 52 H74 V54 H26Z M26 57 H74 V58.5 H26Z"/><path class="b-neon w" d="M0 64 H100"/><path class="b-star" d="M16 18l1.4 3.2 3.2 1.4-3.2 1.4L16 27.2l-1.4-3.2-3.2-1.4 3.2-1.4z M86 26l1 2.3 2.3 1-2.3 1L86 32.6l-1-2.3-2.3-1 2.3-1z"/>' },
];
/* ---- 2.4: 75 more items, three new slots (back, pet, aura), epic rarity, seasonal items (mo = months 0..11) ---- */
const FX = (c, d, extra = '') => `<path style="fill:${c}${extra}" d="${d}"/>`;
const HEART = 'M0 4.5 C-6 0 -6 -5.5 -2.6 -5.5 C-1.1 -5.5 0 -4.3 0 -3 C0 -4.3 1.1 -5.5 2.6 -5.5 C6 -5.5 6 0 0 4.5Z';
const STAR5 = r => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(2) + ' ' + (q * Math.sin(a)).toFixed(2); } return p + 'Z'; };
const FLAME = 'M0 -9 Q5 -3 4 2 Q3 6 0 6 Q-3 6 -4 2 Q-5 -3 0 -9Z';
const WING = 'M-12 -6 Q-38 -28 -46 -4 Q-40 2 -34 1 Q-41 9 -33 13 Q-27 11 -24 9 Q-27 16 -19 17 Q-15 12 -12 4Z';
const mirW = (d, cls, st = '') => `<path class="${cls}"${st ? ` style="${st}"` : ''} d="${d}"/><path class="${cls}"${st ? ` style="${st}"` : ''} transform="scale(-1 1)" d="${d}"/>`;
ITEMS.push(
  /* head */
  { id:'snapback', s:'head', r:'c', t:-15, n:'Кепка задом наперёд', d:'<path class="g-a" d="M-22 8 Q-23 -12 0 -12.5 Q23 -12 22 8Z"/><path class="g-sd" style="stroke-width:1.2;opacity:.55" d="M0 -12 V7 M-11 -9.5 Q-13.5 -1 -13 7.5 M11 -9.5 Q13.5 -1 13 7.5"/><circle class="g-b" cx="0" cy="-12.6" r="2.3"/><path class="g-b" d="M-7 8.5 Q0 0 7 8.5Z"/><path class="g-sd" style="stroke-width:1.6" d="M-22 8.3 Q0 5 22 8.3"/>' },
  { id:'earhat', s:'head', r:'c', t:-21, n:'Шапка с ушками', d:'<circle class="g-a" cx="-14" cy="-13" r="6.5"/><circle class="g-a" cx="14" cy="-13" r="6.5"/><circle class="g-b" cx="-14" cy="-13" r="3.2"/><circle class="g-b" cx="14" cy="-13" r="3.2"/><path class="g-a" d="M-21.5 9 Q-23 -15 0 -15.5 Q23 -15 21.5 9Z"/><rect class="g-b" x="-23.5" y="3" width="47" height="10" rx="5"/>' },
  { id:'ninja', s:'head', r:'c', t:3, n:'Повязка ниндзя', d:'<path class="g-b" d="M-23 10 Q-34 6 -41 13 Q-33 13 -24 13.5Z M-23 12.5 Q-31 17 -35 25 Q-29 19 -22 15Z"/><path class="g-b" d="M-24.5 8.5 Q0 3 24.5 8.5 L24.5 14.5 Q0 9 -24.5 14.5Z"/><rect class="g-silver" x="-5" y="5.2" width="10" height="6" rx="1.5"/><circle class="g-silver2" cx="0" cy="8.2" r="1.4"/>' },
  { id:'cowboy', s:'head', r:'c', t:-16, n:'Ковбойская шляпа', d:'<path class="g-a" d="M-15 6 Q-17 -14 -7 -15.5 Q0 -11 7 -15.5 Q17 -14 15 6Z"/><path class="g-b" d="M-15 1 H15 V6 H-15Z"/><path class="g-b" d="M-35 5 Q-30 13 0 11.5 Q30 13 35 5 Q30 1 0 4 Q-30 1 -35 5Z"/>' },
  { id:'hockey', s:'head', r:'r', t:-16, n:'Хоккейный шлем', d:'<path class="g-a" d="M-25.5 13 Q-26.5 -15 0 -15.5 Q26.5 -15 25.5 13 L20 13 Q0 6 -20 13Z"/><path class="g-w" d="M-3.5 -15.4 H3.5 V6.6 H-3.5Z"/><path class="g-w" d="M-28 6 h7.5 v13 h-7.5z M20.5 6 h7.5 v13 h-7.5z"/><path class="g-b" d="M-14 -6 h5 v3 h-5z M9 -6 h5 v3 h-5z"/>' },
  { id:'santa', s:'head', r:'r', t:-20, mo:[11, 0], n:'Шапка Деда Мороза', d:'<path style="fill:#E23B3B" d="M-22 9 Q-20 -14 6 -18 Q22 -20 31 -7 Q20 -12 12 -8 Q20 0 22 9Z"/><rect class="g-w" x="-24.5" y="3.5" width="49" height="10.5" rx="5.2"/><circle class="g-w" cx="31.5" cy="-7" r="5.2"/>' },
  { id:'pumpkin', s:'head', r:'r', t:-26, mo:[9], n:'Шлем-тыква', d:'<path style="fill:#3E8E41" d="M-1.5 -16 Q0 -23 6 -24 L7 -21 Q3 -20 2 -16Z"/><ellipse style="fill:#F28A2E" cx="0" cy="-2" rx="27" ry="16"/><path style="fill:none;stroke:#C8641A;stroke-width:1.6" d="M-9 -17 Q-14 -2 -9 13 M9 -17 Q14 -2 9 13 M0 -18 V14"/><path style="fill:#2A1A0A" d="M-14 -4 l4 -4 l4 4z M6 -4 l4 -4 l4 4z"/>' },
  { id:'viking', s:'head', r:'e', t:-23, n:'Шлем викинга', d:'<path style="fill:#EFE3C8" d="M-21 1 Q-34 -6 -36 -23 Q-28 -12 -18 -9Z M21 1 Q34 -6 36 -23 Q28 -12 18 -9Z"/><path class="g-silver" d="M-24 10 Q-25 -14.5 0 -15 Q25 -14.5 24 10Z"/><path class="g-a" d="M-24.5 5 H24.5 V11 H-24.5Z"/><path class="g-silver2" d="M-2.5 -15 H2.5 V5 H-2.5Z"/><circle class="g-w" cx="-15" cy="8" r="1.3"/><circle class="g-w" cx="0" cy="8" r="1.3"/><circle class="g-w" cx="15" cy="8" r="1.3"/>' },
  { id:'halo', s:'head', r:'e', t:-18, n:'Нимб', d:HALO(0, -12, 24, 10) + '<ellipse cx="0" cy="-12" rx="17" ry="4.6" style="fill:none;stroke:#FFF3B8;stroke-width:3.4"/><ellipse cx="0" cy="-12" rx="17" ry="4.6" style="fill:none;stroke:#F2C230;stroke-width:1.4"/>' },
  { id:'flamecrown', s:'head', r:'l', t:-25, n:'Огненная корона', d:HALO(0, -6, 30, 22) + FX('#FF6A2E', 'M-19 6 L-21 -9 Q-15 -5 -13 -16 Q-7 -8 -4 -23 Q0 -12 4 -23 Q7 -8 13 -16 Q15 -5 21 -9 L19 6Z') + FX('#FFD23F', 'M-12 6 L-13 -4 Q-9 -2 -7 -10 Q-3 -4 0 -15 Q3 -4 7 -10 Q9 -2 13 -4 L12 6Z') + '<path class="g-gold2" d="M-19.6 1.5 H19.6 L19 8 H-19Z"/><circle class="g-gem" cx="0" cy="4.7" r="2.2"/>' },
  /* eyes */
  { id:'monocle', s:'eyes', r:'c', n:'Монокль', d:'<circle class="g-glass" cx="11.5" cy="0" r="7.6"/><circle class="g-sm" style="stroke-width:2.2" cx="11.5" cy="0" r="7.6"/><path class="g-sm" style="stroke-width:1" d="M18.6 3 Q23 12 16 22"/><path class="g-hl" d="M8 -3.5 L10.5 -4.6"/>' },
  { id:'heartglasses', s:'eyes', r:'c', n:'Очки-сердечки', d:'<path class="g-sm" style="stroke-width:2" d="M-4.5 -1 Q0 -3.5 4.5 -1 M-19 -1 L-23 -3 M19 -1 L23 -3"/><g transform="translate(-11.5 1) scale(1.45)">' + FX('#FF5C8A', HEART, ';opacity:.9') + '</g><g transform="translate(11.5 1) scale(1.45)">' + FX('#FF5C8A', HEART, ';opacity:.9') + '</g><path class="g-hl" d="M-15 -3 L-13 -4 M8 -4 L10 -3"/>' },
  { id:'starglasses', s:'eyes', r:'c', n:'Очки-звёзды', d:'<path class="g-sm" style="stroke-width:2" d="M-4 -1 Q0 -3.5 4 -1"/><path class="g-a" transform="translate(-11.5 0.5)" d="' + STAR5(9) + '"/><path class="g-a" transform="translate(11.5 0.5)" d="' + STAR5(9) + '"/><circle class="g-lens" style="opacity:.55" cx="-11.5" cy="1" r="3.2"/><circle class="g-lens" style="opacity:.55" cx="11.5" cy="1" r="3.2"/>' },
  { id:'glasses3d', s:'eyes', r:'r', n:'3D-очки', d:'<rect class="g-w" x="-21.5" y="-6.5" width="43" height="13" rx="3"/><rect style="fill:#FF3B4E;opacity:.9" x="-19" y="-4.3" width="14.5" height="8.6" rx="2"/><rect style="fill:#2EC9F2;opacity:.9" x="4.5" y="-4.3" width="14.5" height="8.6" rx="2"/><path class="g-a" d="M-21.5 -6.5 H21.5 V-4 H-21.5Z"/>' },
  { id:'vr', s:'eyes', r:'r', n:'VR-шлем', d:'<path class="g-b" d="M-31 -2.5 H-22 V2.5 H-31Z M22 -2.5 H31 V2.5 H22Z"/><rect class="g-k" x="-23" y="-9" width="46" height="18" rx="6.5"/><rect class="g-a" x="-20.5" y="-6.5" width="41" height="13" rx="5"/><circle class="g-cy" cx="-14" cy="0" r="1.6"/><circle class="g-cy" cx="-9" cy="0" r="1.6"/><path class="g-hl" d="M8 -3.5 H15"/>' },
  { id:'laser', s:'eyes', r:'e', n:'Лазерный взгляд', d:'<path style="fill:none;stroke:#FF2D55;stroke-width:2.4;opacity:.85;stroke-linecap:round" d="M-11.5 0 L-32 15 M11.5 0 L32 15"/><circle style="fill:#FF2D55;opacity:.3" cx="-11.5" cy="0" r="8.5"/><circle style="fill:#FF2D55;opacity:.3" cx="11.5" cy="0" r="8.5"/><circle style="fill:#FF2D55" cx="-11.5" cy="0" r="4.6"/><circle style="fill:#FF2D55" cx="11.5" cy="0" r="4.6"/><circle class="g-w" cx="-10.4" cy="-1.3" r="1.5"/><circle class="g-w" cx="12.6" cy="-1.3" r="1.5"/>' },
  { id:'diamondglasses', s:'eyes', r:'l', n:'Бриллиантовые очки', d:HALO(0, 0, 32, 14) + '<path style="fill:#D8F7FF" d="M-20.5 -3 L-15.5 -7.5 H-7.5 L-2.5 -3 L-11.5 7.5Z M20.5 -3 L15.5 -7.5 H7.5 L2.5 -3 L11.5 7.5Z"/><path style="fill:none;stroke:#F2C230;stroke-width:1.6;stroke-linejoin:round" d="M-20.5 -3 L-15.5 -7.5 H-7.5 L-2.5 -3 L-11.5 7.5Z M20.5 -3 L15.5 -7.5 H7.5 L2.5 -3 L11.5 7.5Z M-2.5 -3 Q0 -5 2.5 -3"/><path style="fill:none;stroke:#fff;stroke-width:.8;opacity:.9" d="M-20.5 -3 H-2.5 M-15.5 -7.5 L-13 -3 L-11.5 7.5 M-7.5 -7.5 L-10 -3 M20.5 -3 H2.5 M15.5 -7.5 L13 -3 L11.5 7.5 M7.5 -7.5 L10 -3"/>' },
  /* neck */
  { id:'bowtie', s:'neck', r:'c', n:'Бабочка', d:'<path class="g-a" d="M0 3 L-10 -2.5 V8.5Z M0 3 L10 -2.5 V8.5Z"/><rect class="g-b" x="-2.6" y="0.2" width="5.2" height="5.6" rx="1.4"/>' },
  { id:'tie', s:'neck', r:'c', n:'Галстук', d:'<path class="g-b" d="M-3.4 -1 H3.4 L2.4 4 H-2.4Z"/><path class="g-a" d="M-2.4 4 H2.4 L4.6 18 L0 22.5 L-4.6 18Z"/><path class="g-sd" style="stroke-width:1.1;opacity:.7" d="M-3 9 L3 7 M-3.8 14 L3.8 11.5 M-3 19 L3 16.5"/>' },
  { id:'beads', s:'neck', r:'c', n:'Бусы', d:[[-14,-2],[-12,2],[-9,5],[-5,7],[0,8],[5,7],[9,5],[12,2],[14,-2]].map(([x, y], i) => `<circle class="${i % 2 ? 'g-b' : 'g-a'}" cx="${x}" cy="${y}" r="2.5"/>`).join('') },
  { id:'lei', s:'neck', r:'r', n:'Гавайские цветы', d:[[-15,-2],[-11.5,3],[-6,6.5],[0,8],[6,6.5],[11.5,3],[15,-2]].map(([x, y], i) => `<circle style="fill:${i % 2 ? '#FFD23F' : '#FF7AA8'}" cx="${x}" cy="${y}" r="3.6"/><circle style="fill:${i % 2 ? '#FF7AA8' : '#FFD23F'}" cx="${x}" cy="${y}" r="1.3"/>`).join('') },
  { id:'xmasscarf', s:'neck', r:'r', mo:[11, 0], n:'Новогодний шарф', d:'<path style="fill:#E23B3B" d="M-20 -3 Q0 8 20 -3 L21 4 Q0 15 -21 4Z"/><path style="fill:#E23B3B" d="M10 6 L17 5 L19 21 L12 21.5Z"/><path class="g-w" d="M-13 2 l3 1 l-.4 6 l-3 -1z M-3 4.6 h3 v6.3 h-3z M7 3.5 l3 -1 l.4 6.2 l-3 1z M10.8 10 L17.6 9.3 L17.9 11.5 L11 12.2Z M11.4 15.5 L18.2 14.9 L18.4 17 L11.6 17.6Z"/>' },
  { id:'sash', s:'neck', r:'e', n:'Лента чемпиона', d:'<path class="g-a" d="M-17 -3.5 L-10.5 -5 L16 18.5 L9.5 21Z"/><path style="fill:none;stroke:#F2C230;stroke-width:1.1" d="M-16 -1.5 L10.5 21 M-11.5 -4.6 L15 18.6"/><circle class="g-gold" cx="-1" cy="7.5" r="4.6"/><circle class="g-gold2" cx="-1" cy="7.5" r="2.6"/>' },
  { id:'platinum', s:'neck', r:'l', n:'Платиновая медаль', d:HALO(0, 12, 14, 14) + '<path class="g-gold" d="M-11 -4 L-5 -4 L1.5 9 L-4.5 9Z"/><path class="g-w" d="M11 -4 L5 -4 L-1.5 9 L4.5 9Z"/><circle style="fill:#E9EEF4" cx="0" cy="14" r="7.4"/><circle style="fill:#C9D3DE" cx="0" cy="14" r="5.2"/><path style="fill:#fff" d="' + STAR5(3.6).replace(/(-?\d+\.\d+) (-?\d+\.\d+)/g, (m, x, y) => `${x} ${(+y + 14).toFixed(2)}`) + '"/>' },
  /* hand */
  { id:'banana', s:'hand', r:'c', n:'Банан', d:FX('#FFD23F', 'M-4 -18 Q9 -12 5 2 Q3 -9 -7 -15Z') + FX('#7A5A1E', 'M-4 -18 l-3 -1.5 l-.6 3.2z M4.6 1.5 l.8 2 l-1.6 -.4z') + PAW(-1, -1) },
  { id:'racket', s:'hand', r:'c', n:'Теннисная ракетка', d:'<rect class="g-b" x="-1.6" y="-9" width="3.2" height="11" rx="1.4"/><ellipse class="g-sm" style="stroke-width:2.2" cx="0" cy="-19" rx="7" ry="9"/><path class="g-sd" style="stroke-width:.6;opacity:.8" d="M-6 -22 H6 M-6.6 -19 H6.6 M-6 -16 H6 M-3 -27 V-11 M0 -28 V-10 M3 -27 V-11"/>' + PAW(0, 0) },
  { id:'ball', s:'hand', r:'c', n:'Баскетбольный мяч', d:'<circle style="fill:#F28A2E" cx="0" cy="-8" r="8"/><path style="fill:none;stroke:#7A3A0A;stroke-width:1" d="M-8 -8 H8 M0 -16 V0 M-5.5 -14 Q-1 -8 -5.5 -2 M5.5 -14 Q1 -8 5.5 -2"/>' + PAW(-4, 0) },
  { id:'probar', s:'hand', r:'c', n:'Протеиновый батончик', d:'<g transform="rotate(-30)"><rect class="g-a" x="-11" y="-4" width="22" height="8" rx="2"/><path class="g-b" d="M-11 -4 l-2 1 v6 l2 1z M11 -4 l2 1 v6 l-2 1z"/><rect class="g-w" style="opacity:.85" x="-5" y="-2.2" width="10" height="4.4" rx="1"/></g>' + PAW(0, 0) },
  { id:'kb32', s:'hand', r:'r', n:'Гиря 32 кг', d:'<g transform="translate(0 -6)"><path class="g-k" style="fill:none;stroke:#1C1D21;stroke-width:3.4" d="M-6 3 Q-6.5 -5 0 -5 Q6.5 -5 6 3"/><circle class="g-k" cx="0" cy="9" r="8.6"/><rect class="g-a" x="-8.4" y="7" width="16.8" height="4.6"/><text x="0" y="17.4" text-anchor="middle" style="font:700 5px sans-serif;fill:#fff">32</text></g>' + PAW(0, -9) },
  { id:'sledge', s:'hand', r:'r', n:'Кувалда', d:'<g transform="rotate(-24)"><rect class="g-b" x="-1.4" y="-26" width="2.8" height="30" rx="1.2"/><rect class="g-k" x="-7" y="-31" width="14" height="8" rx="1.6"/><rect class="g-a" x="-7" y="-28.4" width="14" height="2.4"/></g>' + PAW(0, 0) },
  { id:'torch', s:'hand', r:'e', n:'Факел', d:'<circle style="fill:#FF9A2E;opacity:.3" cx="0" cy="-21" r="9"/>' + `<g transform="translate(0 -20) scale(1.25)">${FX('#FF6A2E', FLAME)}${FX('#FFD23F', 'M0 -4 Q2.6 -1 2 2 Q1.5 4 0 4 Q-1.5 4 -2 2 Q-2.6 -1 0 -4Z')}</g>` + '<path class="g-gold" d="M-4.5 -13 H4.5 L2 3 H-2Z"/><path class="g-gold2" d="M-4.5 -13 H4.5 V-10.5 H-4.5Z"/>' + PAW(0, -2) },
  { id:'goldbell', s:'hand', r:'l', n:'Золотая гантель', d:HALO(0, -2, 16, 10) + '<g transform="rotate(-28)"><rect class="g-gold2" x="-8.5" y="-1.6" width="17" height="3.2" rx="1.6"/><rect class="g-gold" x="-14" y="-7" width="6" height="14" rx="2"/><rect class="g-gold" x="8" y="-7" width="6" height="14" rx="2"/><path class="g-hl" d="M-12 -4.5 V3 M10 -4.5 V3"/></g>' + PAW(0, 0) },
  /* backgrounds */
  { id:'forest', s:'bg', r:'c', n:'Лес', d:'<rect class="b-0" width="100" height="100"/><path class="b-1" d="M4 70 L16 30 L28 70Z M70 68 L84 26 L98 68Z M30 72 L40 44 L50 72Z"/><path class="b-2" d="M-6 78 L8 40 L22 78Z M78 80 L92 44 L106 80Z"/><path class="b-3" d="M0 82 Q50 74 100 82 V100 H0Z"/>' },
  { id:'winter', s:'bg', r:'c', n:'Зимний парк', d:'<rect class="b-0" width="100" height="100"/><path class="b-2" d="M10 72 L20 40 L30 72Z M74 70 L86 36 L98 70Z"/><path class="b-snow" d="M14 52 L20 40 L26 52 Q20 49 14 52Z M80 50 L86 36 L92 50 Q86 47 80 50Z"/><path class="b-snow" style="opacity:.9" d="M0 78 Q50 70 100 78 V100 H0Z"/><path class="b-snow" d="M20 12h1.6v1.6h-1.6Z M48 22h1.6v1.6h-1.6Z M66 8h1.6v1.6h-1.6Z M84 18h1.6v1.6h-1.6Z M36 34h1.6v1.6h-1.6Z M8 28h1.6v1.6h-1.6Z M58 40h1.6v1.6h-1.6Z"/>' },
  { id:'ring', s:'bg', r:'c', n:'Боксёрский ринг', d:'<rect class="b-0" width="100" height="100"/><path class="b-2" d="M0 76 H100 V100 H0Z"/><rect class="b-3" x="4" y="30" width="5" height="48"/><rect class="b-3" x="91" y="30" width="5" height="48"/><path style="fill:none;stroke:var(--cm);stroke-width:2;opacity:.7" d="M6 36 H94 M6 48 H94 M6 60 H94"/><path class="b-lane" d="M0 84 H100"/>' },
  { id:'desert', s:'bg', r:'c', n:'Пустыня', d:'<rect class="b-0" width="100" height="100"/><circle class="b-1" cx="24" cy="24" r="10"/><path class="b-2" d="M0 66 Q25 56 50 64 T100 60 V100 H0Z"/><path class="b-3" d="M0 80 Q30 70 60 80 T100 78 V100 H0Z"/><path class="b-3" d="M82 66 v-14 a3 3 0 0 1 6 0 v14 M82 58 h-4 v-5 M88 60 h4 v-6" style="fill:none;stroke:color-mix(in oklab, var(--cm) 30%, #0C0D10);stroke-width:3;stroke-linecap:round"/>' },
  { id:'homegym', s:'bg', r:'c', n:'Домашний зал', d:'<rect class="b-0" width="100" height="100"/><rect class="b-1" x="8" y="14" width="26" height="30" rx="2"/><path class="b-lane" d="M21 14 V44 M8 29 H34"/><path class="b-2" d="M0 74 H100 V100 H0Z"/><ellipse class="b-1" cx="50" cy="88" rx="38" ry="7"/><path class="b-3" d="M84 74 v-20 h8 v20Z"/><circle class="b-2" cx="88" cy="48" r="8"/>' },
  { id:'space', s:'bg', r:'r', n:'Космос', d:'<rect style="fill:#0B0B1E" width="100" height="100"/><path style="fill:#fff;opacity:.85" d="M10 12h1v1h-1Z M30 6h1v1h-1Z M60 14h1v1h-1Z M90 8h1v1h-1Z M16 40h1v1h-1Z M84 44h1v1h-1Z M50 30h1v1h-1Z M6 70h1v1h-1Z M94 76h1v1h-1Z"/><circle class="b-3" style="fill:var(--cm);opacity:.85" cx="80" cy="24" r="9"/><ellipse cx="80" cy="24" rx="16" ry="4" style="fill:none;stroke:#FFD23F;stroke-width:1.6;opacity:.8" transform="rotate(-18 80 24)"/><circle style="fill:#B8BDC8" cx="16" cy="88" r="22"/><circle style="fill:#9EA3AE" cx="10" cy="80" r="4"/>' },
  { id:'sakura', s:'bg', r:'r', n:'Сакура', d:'<rect class="b-0" width="100" height="100"/><path style="fill:none;stroke:#5A3A30;stroke-width:3;stroke-linecap:round" d="M100 18 Q74 22 62 36 M78 22 Q72 10 64 8 M0 28 Q18 30 28 42"/>' + [[62,36],[66,30],[70,26],[64,10],[72,14],[84,20],[92,16],[28,42],[22,36],[14,32],[6,28]].map(([x, y], i) => `<circle style="fill:${i % 2 ? '#FFB7CE' : '#FF8FB2'}" cx="${x}" cy="${y}" r="${3 + i % 3}"/>`).join('') + '<path class="b-2" d="M0 82 Q50 74 100 82 V100 H0Z"/><path style="fill:#FFB7CE" d="M30 60l2 1-1 2z M52 50l2 1-1 2z M80 64l2 1-1 2z"/>' },
  { id:'storm', s:'bg', r:'r', n:'Гроза', d:'<rect class="b-dark" width="100" height="100"/><path style="fill:#2C2F3A" d="M-4 24 Q6 8 22 14 Q30 2 46 10 Q60 0 70 12 Q86 6 104 20 V30 H-4Z"/><path style="fill:#FFD23F" d="M60 28 L50 48 H58 L50 66 L70 42 H61 L68 28Z"/><path style="fill:none;stroke:#7CC8F2;stroke-width:1;opacity:.5" d="M10 40 l-4 10 M24 52 l-4 10 M84 38 l-4 10 M90 60 l-4 10 M36 70 l-4 10"/><path class="b-2" d="M0 84 H100 V100 H0Z"/>' },
  { id:'volcano', s:'bg', r:'e', n:'Вулкан', d:'<rect style="fill:#2A0F14" width="100" height="100"/><circle style="fill:#FF6A2E;opacity:.25" cx="56" cy="34" r="26"/><path style="fill:#1A0A0E" d="M10 100 L42 34 H70 L100 100Z"/><path style="fill:#FF6A2E" d="M46 34 H66 L62 46 L66 62 L58 52 L54 70 L52 48Z"/><path style="fill:#FFD23F;opacity:.8" d="M50 20 l2 -6 l2 6z M60 16 l2 -6 l2 6z M44 26 l2 -5 l2 5z"/>' },
  { id:'podium', s:'bg', r:'e', n:'Пьедестал', d:'<rect class="b-0" width="100" height="100"/><path style="fill:#fff;opacity:.08" d="M30 0 L44 70 H56 L70 0Z"/><rect class="b-2" x="34" y="62" width="32" height="38"/><rect class="b-1" x="4" y="72" width="30" height="28"/><rect class="b-1" x="66" y="78" width="30" height="22"/><text x="50" y="94" text-anchor="middle" style="font:700 12px sans-serif;fill:#F2C230">1</text><text x="19" y="94" text-anchor="middle" style="font:700 10px sans-serif;fill:#D3D8DF">2</text><text x="81" y="95" text-anchor="middle" style="font:700 10px sans-serif;fill:#C07A3E">3</text><path style="fill:#F2C230" d="M14 20h3v3h-3Z M80 14h3v3h-3Z M26 40h2v2h-2Z M72 34h2v2h-2Z"/><path style="fill:#FF5C8A" d="M40 10h3v3h-3Z M88 30h2v2h-2Z M8 46h2v2h-2Z"/>' },
  { id:'olympus', s:'bg', r:'l', n:'Олимп', d:'<rect style="fill:#2A2210" width="100" height="100"/>' + Array.from({ length:12 }, (_, i) => { const a = i * Math.PI / 6, d = .1; return `<path style="fill:#F2C230;opacity:.18" d="M50 46 L${(50 + 80 * Math.cos(a - d)).toFixed(1)} ${(46 + 80 * Math.sin(a - d)).toFixed(1)} L${(50 + 80 * Math.cos(a + d)).toFixed(1)} ${(46 + 80 * Math.sin(a + d)).toFixed(1)}Z"/>`; }).join('') + '<path style="fill:#F2E6C2" d="M14 40 L50 26 L86 40Z"/><rect style="fill:#F2E6C2" x="16" y="40" width="68" height="4"/>' + [20, 34, 48, 62, 76].map(x => `<rect style="fill:#F2E6C2" x="${x}" y="44" width="5" height="30"/>`).join('') + '<rect style="fill:#C8940C" x="12" y="74" width="76" height="5"/><path style="fill:#fff;opacity:.85" d="M-4 90 Q10 78 26 86 Q40 76 56 86 Q72 78 86 86 Q96 80 106 88 V100 H-4Z"/>' },
  /* back: drawn behind the body, origin at the middle of the torso */
  { id:'backpack', s:'back', r:'c', n:'Рюкзак', d:'<rect class="g-a" x="-30" y="-25" width="60" height="36" rx="12"/><path class="g-b" d="M-9 -29 Q0 -35 9 -29 L7 -25 Q0 -29 -7 -25Z"/><rect class="g-b" x="-30" y="-10" width="60" height="4"/>', f:'<path class="g-b" d="M-17 -9 Q-15 2 -16 13 L-12 13 Q-11 2 -13 -9Z M17 -9 Q15 2 16 13 L12 13 Q11 2 13 -9Z"/>' },
  { id:'yogamat', s:'back', r:'c', n:'Коврик для йоги', d:'<g transform="translate(0 -14) rotate(-22)"><rect class="g-a" x="-46" y="-6.5" width="92" height="13" rx="6.5"/><circle class="g-b" cx="46" cy="0" r="6.5"/><circle class="g-a" cx="46" cy="0" r="3.2"/><path class="g-sd" style="stroke-width:1.4" d="M-30 -6.5 V6.5 M28 -6.5 V6.5"/></g>', f:'<path class="g-b" d="M15 -11 L-13 12 L-10 14.5 L18 -8.5Z"/>' },
  { id:'skate', s:'back', r:'c', n:'Скейтборд', d:'<g transform="translate(26 -18) rotate(14)"><rect class="g-a" x="-7.5" y="-32" width="15" height="64" rx="7.5"/><path class="g-b" d="M-7.5 -23 h15 v5 h-15z M-7.5 18 h15 v5 h-15z"/><circle class="g-k" cx="-9.5" cy="-20.5" r="2.9"/><circle class="g-k" cx="9.5" cy="-20.5" r="2.9"/><circle class="g-k" cx="-9.5" cy="20.5" r="2.9"/><circle class="g-k" cx="9.5" cy="20.5" r="2.9"/></g>', f:'<path class="g-b" d="M13 -10 Q15 2 14 13 L10 13 Q11 2 9 -10Z"/>' },
  { id:'cape', s:'back', r:'r', n:'Плащ героя', d:'<path class="g-a" d="M-21 -17 Q-41 3 -38 23 L38 23 Q41 3 21 -17Z"/><path class="g-b" d="M-27 2 Q-30 14 -28 23 H-19 Q-21 12 -27 2Z M27 2 Q30 14 28 23 H19 Q21 12 27 2Z"/>', f:'<path style="fill:none;stroke:#C8940C;stroke-width:1.4" d="M-11 -9 Q0 -4 11 -9"/><circle class="g-gold" cx="-11" cy="-9" r="2.6"/><circle class="g-gold" cx="11" cy="-9" r="2.6"/>' },
  { id:'guitar', s:'back', r:'r', n:'Гитара', d:'<g transform="translate(-24 8) rotate(52)"><rect style="fill:#5A3A20" x="-2.3" y="-62" width="4.6" height="54" rx="1"/><rect style="fill:#2A1A0E" x="-3.8" y="-70" width="7.6" height="9" rx="1.6"/><path style="fill:#C98A4B" d="M0 -12 C-13 -12 -14 -1 -9 3 C-15 9 -13 22 0 22 C13 22 15 9 9 3 C14 -1 13 -12 0 -12Z"/><circle style="fill:#2A1A0E" cx="0" cy="3" r="3.4"/></g>', f:'<path style="fill:#5A3A20" d="M-17 11 L14 -12 L16.5 -9 L-14.5 14Z"/>' },
  { id:'jetpack', s:'back', r:'r', n:'Реактивный ранец', d:'<rect class="g-silver" x="-30" y="-20" width="12" height="30" rx="6"/><rect class="g-silver" x="18" y="-20" width="12" height="30" rx="6"/><rect class="g-a" x="-30" y="-10" width="12" height="5"/><rect class="g-a" x="18" y="-10" width="12" height="5"/><g transform="translate(-24 16)">' + FX('#FF6A2E', FLAME) + '</g><g transform="translate(24 16)">' + FX('#FF6A2E', FLAME) + '</g>' },
  { id:'angelwings', s:'back', r:'e', n:'Крылья ангела', d:mirW(WING, '', 'fill:#FFFFFF') + mirW('M-20 -3 Q-32 -8 -38 -2 M-20 3 Q-30 4 -33 9 M-18 8 Q-24 12 -24 15', '', 'fill:none;stroke:#C9D3DE;stroke-width:1.2;stroke-linecap:round') },
  { id:'batwings', s:'back', r:'e', mo:[9], n:'Крылья летучей мыши', d:mirW('M-12 -4 L-46 -18 Q-41 -8 -46 1 Q-38 -3 -36 8 Q-30 2 -26 11 Q-21 3 -13 6Z', '', 'fill:#2A2233') + mirW('M-14 -2 L-44 -15 M-14 0 L-38 -1 M-14 3 L-28 9', '', 'fill:none;stroke:#4A3A5A;stroke-width:1') },
  { id:'butterfly', s:'back', r:'e', n:'Крылья бабочки', d:mirW('M-8 -4 Q-30 -34 -44 -14 Q-42 2 -10 0Z', 'g-a') + mirW('M-8 2 Q-34 4 -34 20 Q-20 26 -8 6Z', 'g-b') + mirW('M-30 -16 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M-24 12 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0', 'g-w') },
  { id:'phoenix', s:'back', r:'l', n:'Огненные крылья', d:HALO(0, -2, 52, 26) + mirW(WING, '', 'fill:#FF6A2E') + mirW('M-14 -2 Q-34 -20 -40 -3 Q-34 0 -30 1 Q-34 8 -28 10 Q-22 8 -14 4Z', '', 'fill:#FFD23F') },
  { id:'goldcape', s:'back', r:'l', n:'Плащ чемпиона', d:HALO(0, 4, 40, 22) + '<path class="g-gold" d="M-18 -12 Q-35 6 -32 23 L32 23 Q35 6 18 -12Z"/><path class="g-gold2" d="M-32 23 Q-31 18 -29 15 L29 15 Q31 18 32 23Z M-24 2 Q-27 12 -25 15 H-18 Q-20 8 -24 2Z M24 2 Q27 12 25 15 H18 Q20 8 24 2Z"/><path class="g-hl" d="M-20 -6 Q-28 6 -27 12"/>', f:'<path style="fill:none;stroke:#C8940C;stroke-width:1.4" d="M-11 -9 Q0 -4 11 -9"/><circle class="g-gold" cx="-11" cy="-9" r="2.8"/><circle class="g-gold" cx="11" cy="-9" r="2.8"/>' },
  /* pet: a little friend at the feet, origin = its feet */
  { id:'duck', s:'pet', r:'c', n:'Утёнок', d:'<ellipse style="fill:#FFD23F" cx="1" cy="-6" rx="8" ry="6"/><circle style="fill:#FFD23F" cx="-3" cy="-14" r="5"/><path style="fill:#FF8A3D" d="M-8 -14 L-12 -12.5 L-8 -11.5Z"/><circle style="fill:#1C1D21" cx="-4.5" cy="-15" r="1"/><path style="fill:#F2B23A" d="M3 -8 Q8 -10 9 -5 Q5 -5 3 -8Z"/>' },
  { id:'dumbbuddy', s:'pet', r:'c', n:'Гантелька', d:'<rect class="g-b" x="-7" y="-10" width="14" height="4" rx="2"/><rect class="g-a" x="-11" y="-15" width="5" height="14" rx="2"/><rect class="g-a" x="6" y="-15" width="5" height="14" rx="2"/><circle style="fill:#fff" cx="-2.4" cy="-8" r="1.6"/><circle style="fill:#fff" cx="2.4" cy="-8" r="1.6"/><circle style="fill:#1C1D21" cx="-2.2" cy="-7.8" r=".8"/><circle style="fill:#1C1D21" cx="2.6" cy="-7.8" r=".8"/><path class="g-b" d="M-8 -1 v1.5 h3 M8 -1 v1.5 h-3" style="fill:none;stroke-width:1.4"/>' },
  { id:'ballbuddy', s:'pet', r:'c', n:'Мячик', d:'<circle class="g-a" cx="0" cy="-8" r="8"/><path class="g-sd" style="stroke-width:1" d="M-8 -8 Q0 -4 8 -8 M0 -16 Q-4 -8 0 0"/><circle style="fill:#fff" cx="-3" cy="-10" r="1.9"/><circle style="fill:#fff" cx="3" cy="-10" r="1.9"/><circle style="fill:#1C1D21" cx="-2.8" cy="-9.8" r="1"/><circle style="fill:#1C1D21" cx="3.2" cy="-9.8" r="1"/><path style="fill:none;stroke:#1C1D21;stroke-width:1;stroke-linecap:round" d="M-2 -6 Q0 -4.5 2 -6"/>' },
  { id:'snail', s:'pet', r:'c', n:'Улитка', d:'<path style="fill:#E8D9B0" d="M-11 0 Q-12 -4 -8 -4 H8 Q11 -4 11 0Z"/><path style="fill:#E8D9B0" d="M-9 -4 Q-11 -10 -8 -12 L-7 -4Z"/><circle style="fill:#1C1D21" cx="-8.2" cy="-12" r="1"/><circle class="g-a" cx="2" cy="-9" r="7.5"/><path class="g-sd" style="stroke-width:1.4" d="M2 -9 m0 0 a2.4 2.4 0 1 1 2.4 -2.4 a4.6 4.6 0 1 1 -6 -3"/>' },
  { id:'hamster', s:'pet', r:'r', n:'Хомяк', d:'<ellipse style="fill:#E3A462" cx="0" cy="-7" rx="9" ry="7.5"/><circle style="fill:#E3A462" cx="-6" cy="-13" r="2.6"/><circle style="fill:#E3A462" cx="6" cy="-13" r="2.6"/><ellipse style="fill:#FFF1DE" cx="0" cy="-5" rx="5.5" ry="4.5"/><circle style="fill:#1C1D21" cx="-3" cy="-9" r="1.1"/><circle style="fill:#1C1D21" cx="3" cy="-9" r="1.1"/><circle style="fill:#FF8FA3" cx="0" cy="-7" r=".9"/>' },
  { id:'parrot', s:'pet', r:'r', n:'Попугай', d:'<ellipse style="fill:#3EB86A" cx="0" cy="-9" rx="5.5" ry="8"/><circle style="fill:#3EB86A" cx="0" cy="-17" r="4.6"/><path style="fill:#F2B23A" d="M-3.4 -17 Q-6.5 -15 -4 -13 Q-3 -15 -2.4 -15.5Z"/><circle style="fill:#1C1D21" cx="-1" cy="-18" r="1"/><path style="fill:#E23B3B" d="M3 -12 Q8 -6 5 0 Q2 -5 1 -10Z"/><path style="fill:#2C8BD6" d="M-2 -1 L0 4 L2 -1Z"/>' },
  { id:'cactus', s:'pet', r:'r', n:'Кактус', d:'<path style="fill:#C8641A" d="M-6 -6 H6 L5 0 H-5Z"/><rect style="fill:#4FA35B" x="-3.5" y="-20" width="7" height="15" rx="3.5"/><path style="fill:#4FA35B" d="M-3.5 -12 h-3 a2 2 0 0 1 -2 -2 v-3 a1.4 1.4 0 0 1 2.8 0 v2 h2.2Z M3.5 -10 h3 a2 2 0 0 0 2 -2 v-4 a1.4 1.4 0 0 0 -2.8 0 v3 h-2.2Z"/><circle style="fill:#FF7AA8" cx="0" cy="-21" r="2.2"/><circle style="fill:#1C1D21" cx="-1.4" cy="-14" r=".8"/><circle style="fill:#1C1D21" cx="1.4" cy="-14" r=".8"/>' },
  { id:'robot', s:'pet', r:'e', n:'Робот-тренер', d:'<rect class="g-silver2" x="-6" y="-7" width="12" height="7" rx="2"/><rect class="g-silver" x="-8" y="-19" width="16" height="12" rx="3"/><rect style="fill:#121317" x="-6" y="-17" width="12" height="7" rx="2"/><rect class="g-cy" x="-4.4" y="-15" width="2.6" height="2.6" rx=".6"/><rect class="g-cy" x="1.8" y="-15" width="2.6" height="2.6" rx=".6"/><path class="g-silver2" d="M-.6 -19 v-3 h1.2 v3Z"/><circle class="g-a" cx="0" cy="-23" r="1.8"/>' },
  { id:'ghost', s:'pet', r:'e', n:'Привидение', d:'<path style="fill:#F4F6FA;opacity:.92" d="M-8 0 V-12 A8 8 0 0 1 8 -12 V0 L5 -2.6 L2.6 0 L0 -2.6 L-2.6 0 L-5 -2.6Z"/><circle style="fill:#1C1D21" cx="-3" cy="-12" r="1.4"/><circle style="fill:#1C1D21" cx="3" cy="-12" r="1.4"/><ellipse style="fill:#1C1D21" cx="0" cy="-8" rx="1.6" ry="2"/>' },
  { id:'starling', s:'pet', r:'l', n:'Звёздный дух', d:HALO(0, -11, 13, 13) + '<path class="g-gold" transform="translate(0 -11)" d="' + STAR5(10) + '"/><circle style="fill:#1C1D21" cx="-2.6" cy="-12" r="1.1"/><circle style="fill:#1C1D21" cx="2.6" cy="-12" r="1.1"/><path style="fill:none;stroke:#1C1D21;stroke-width:1;stroke-linecap:round" d="M-1.8 -9 Q0 -7.6 1.8 -9"/>' },
  { id:'phoenixling', s:'pet', r:'l', n:'Фениксёнок', d:HALO(0, -10, 13, 12) + FX('#FF6A2E', 'M-7 -2 Q-12 -10 -5 -14 Q-4 -20 1 -20 Q6 -20 6 -14 Q12 -12 8 -4 Q4 0 -7 -2Z') + FX('#FFD23F', 'M-6 -16 Q-9 -24 -4 -26 Q-4 -21 -2 -19Z M2 -19 Q2 -25 6 -27 Q7 -22 4 -18Z') + '<circle style="fill:#1C1D21" cx="2" cy="-15" r="1.1"/><path style="fill:#F2B23A" d="M6 -14 L9.5 -13 L6 -12Z"/>' },
  /* aura: particles around the character (p) and an optional layer behind it (bk) */
  { id:'sweat', s:'aura', r:'c', n:'Капли пота', p:FX('#7CC8F2', 'M0 -4 Q3 0 3 1.6 A3 3 0 0 1 -3 1.6 Q-3 0 0 -4Z') },
  { id:'notes', s:'aura', r:'c', n:'Ноты', p:'<path class="g-a" d="M-2.6 2.6 a2 1.6 0 1 0 .1 0Z M-.7 2.6 V-5 L3.4 -6 V-3.6 L-.7 -2.6"/>' },
  { id:'bubbles', s:'aura', r:'c', n:'Пузыри', p:'<circle class="g-sm" style="stroke-width:1.2" cx="0" cy="0" r="3.4"/><path class="g-hl" style="stroke-width:.9" d="M-1.6 -1.6 L-.6 -2.4"/>' },
  { id:'hearts', s:'aura', r:'r', n:'Сердечки', p:FX('#FF5C8A', HEART) },
  { id:'snowfx', s:'aura', r:'r', mo:[11, 0, 1], n:'Снежинки', p:'<path style="fill:none;stroke:#E8F4FF;stroke-width:1.1;stroke-linecap:round" d="M0 -4.5 V4.5 M-3.9 -2.25 L3.9 2.25 M-3.9 2.25 L3.9 -2.25"/>' },
  { id:'leaves', s:'aura', r:'r', mo:[8, 9, 10], n:'Листопад', p:FX('#F28A2E', 'M-4 3 Q-4 -4 4 -4 Q4 3 -4 3Z') + '<path style="fill:none;stroke:#A85A12;stroke-width:.7" d="M-4 3 L3 -3"/>' },
  { id:'flames', s:'aura', r:'e', n:'Пламя', p:FX('#FF6A2E', FLAME) + FX('#FFD23F', 'M0 -3 Q2 -.5 1.6 2 Q1.2 3.6 0 3.6 Q-1.2 3.6 -1.6 2 Q-2 -.5 0 -3Z') },
  { id:'bolts', s:'aura', r:'e', n:'Молнии', p:FX('#FFD23F', 'M1 -6 L-3 1 H0 L-1.5 6 L3.5 -1 H.5 L2 -6Z') },
  { id:'rainbow', s:'aura', r:'l', n:'Радуга', bk:['#FF5C5C', '#FFB020', '#FFE45C', '#3EDC8F', '#4CC3FF', '#A88BFF'].map((c, i) => `<path d="M${8 + i * 3.6} 74 A${42 - i * 3.6} ${42 - i * 3.6} 0 0 1 ${92 - i * 3.6} 74" style="fill:none;stroke:${c};stroke-width:3.6;opacity:.75"/>`).join(''), p:'<path class="g-gold" d="M0 -3.4 L.9 -.9 L3.4 0 L.9 .9 L0 3.4 L-.9 .9 L-3.4 0 L-.9 -.9Z"/>' },
  { id:'galaxy', s:'aura', r:'l', n:'Звёздный вихрь', bk:'<circle cx="50" cy="56" r="46" style="fill:#7A4CFF;opacity:.16"/><path d="M50 56 m-36 0 a36 22 -20 1 0 72 0 a36 22 -20 1 0 -72 0" style="fill:none;stroke:#B67CFF;stroke-width:1.6;opacity:.55"/>', p:'<path class="g-gold" d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z"/>' },
);
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const POOL = { c:ITEMS.filter(i => i.r === 'c'), r:ITEMS.filter(i => i.r === 'r'), e:ITEMS.filter(i => i.r === 'e'), l:ITEMS.filter(i => i.r === 'l') };
const inSeason = (it, ms = Date.now()) => !it.mo || it.mo.includes(new Date(ms).getMonth());
const AUR_POS = [[12, 24, 0], [89, 30, .7], [7, 54, 1.4], [93, 62, .35], [24, 9, 1.05], [79, 10, 1.75]];
function gearAt(kind, it) {
  const A = ANCH[kind] || ANCH.cat;
  if (it.s === 'head') return `<g transform="translate(${A.top[0]} ${A.top[1]}) scale(${(A.hr / 27).toFixed(3)})">${it.d}</g>`;
  if (it.s === 'eyes') return `<g transform="translate(${A.eye[0]} ${A.eye[1]}) scale(${(A.eye[2] / 11.5).toFixed(3)})">${it.d}</g>`;
  const p = it.s === 'hand' ? A.hand : it.at === 'waist' ? A.waist : A.neck, sc = it.s === 'hand' ? (A.hs || 1.15) : it.s === 'neck' && A.ns ? A.ns : 1;
  return `<g transform="translate(${p[0]} ${p[1]})${sc !== 1 ? ` scale(${sc})` : ''}">${it.d}</g>`;
}
const ABS = '<path class="g-abs" d="M-4.6 -4 h3.4 M1.2 -4 h3.4 M-4.6 0 h3.4 M1.2 0 h3.4 M-4.6 4 h3.4 M1.2 4 h3.4"/>';
const BAND = gold => `<path class="${gold ? 'g-gold' : 'g-b'}" d="M-24.5 8.5 Q0 3 24.5 8.5 L24.5 14.5 Q0 9 -24.5 14.5Z"/><path class="${gold ? 'g-gold2' : 'g-b'}" d="M22.5 10 L31 6 L30.5 13.2Z M22.5 12.5 L29.5 19.5 L25.5 20.5Z"/>`;
const gearItem = (g, s) => g && g[s] && ITEM[g[s]] && ITEM[g[s]].s === s ? ITEM[g[s]] : null;
/* o: { color, cls, still, label, stage (0..4, default 1 = as before 2.2), gear:{ head, eyes, neck, hand } } */
function charSVG(kind, mood = 'calm', o = {}) {
  const c = CHARS[kind] || CHARS.cat, A = ANCH[kind] || ANCH.cat, st = o.stage == null ? 1 : o.stage, g = o.gear || {};
  const { torso, head } = partsOf(kind), one = !torso, T = (one ? STAGE_T1 : STAGE_T)[st] || STAGE_T[1], hw = A.round ? '' : T.head;
  const hat = gearItem(g, 'head'), eyes = gearItem(g, 'eyes'), neck = gearItem(g, 'neck'), hand = gearItem(g, 'hand'), back = gearItem(g, 'back'), pet = gearItem(g, 'pet'), aura = gearItem(g, 'aura');
  const abs = st >= 3 ? `<g transform="translate(${A.abs[0]} ${A.abs[1]})">${ABS}</g>` : '';
  const band = st >= 3 && !hat ? `<g transform="translate(${A.top[0]} ${A.top[1]}) scale(${(A.hr / 27).toFixed(3)})">${BAND(st >= 4)}</g>` : '';
  const gc = st >= 6 ? '#F2C230' : 'var(--cm)', gid = 'au-' + hash(String(o.color || 'acc') + (st >= 6 ? 'g' : '')), glow = st >= 4 ? `<defs><radialGradient id="${gid}"><stop offset="0" style="stop-color:${gc};stop-opacity:.5"/><stop offset=".55" style="stop-color:${gc};stop-opacity:.18"/><stop offset="1" style="stop-color:${gc};stop-opacity:0"/></radialGradient></defs><circle class="g-aura" cx="50" cy="58" r="52" fill="url(#${gid})"/>${st >= 5 ? `<circle class="g-aura" cx="50" cy="57" r="47" style="fill:none;stroke:${gc};stroke-width:1.2;opacity:.45"/>` : ''}` : '';
  const sparks = (st >= 5 ? '<path class="c-spark" style="animation-delay:.4s" d="M20 84l1.2 2.8 2.8 1.2-2.8 1.2L20 92l-1.2-2.8L16 88l2.8-1.2z"/><path class="c-spark" style="animation-delay:1.1s" d="M70 4l1 2.3 2.3 1-2.3 1L70 10.6l-1-2.3-2.3-1 2.3-1z"/>' : '') + (st >= 4 ? '<path class="c-spark" d="M10 26l1.8 4.2 4.2 1.8-4.2 1.8L10 38l-1.8-4.2L4 32l4.2-1.8z"/><path class="c-spark" style="animation-delay:.7s" d="M90 46l1.4 3.2 3.2 1.4-3.2 1.4L90 55.2l-1.4-3.2-3.2-1.4 3.2-1.4z"/><path class="c-spark" style="animation-delay:1.3s" d="M84 6l1.2 2.8 2.8 1.2-2.8 1.2L84 14l-1.2-2.8L80 10l2.8-1.2z"/>' : '');
  const bf = A.bf || A.back, bfs = A.bfs || A.bs, backF = back && back.f ? `<g transform="translate(${bf[0]} ${bf[1]})${bfs ? ` scale(${bfs})` : ''}">${back.f}</g>` : '';
  const torsoG = one ? '' : `<g${T.torso ? ` transform="${T.torso}"` : ''}>${torso}${backF}${abs}${neck ? gearAt(kind, neck) : ''}${hand ? gearAt(kind, hand) : ''}</g>`;
  let fit = '';
  if (hat) { const sc = (one ? [.8, 1, 1.03, 1.05, 1.05, 1.05, 1.05] : [.86, 1, 1.03, 1.05, 1.05, 1.05, 1.05])[st] || 1, top = A.top[1] - (st === 0 && !one ? 2 : 0) + (hat.t == null ? -15 : hat.t) * A.hr / 27, y = 97 - (97 - top) * sc; if (y < 2) fit = tfm(+(95 / (97 - y)).toFixed(3), +(95 / (97 - y)).toFixed(3)); }
  const headG = `<g${hw ? ` transform="${hw}"` : ''}>${head}${one ? backF : ''}${charFace(c.face, mood)}${one ? abs : ''}${band}${one && neck ? gearAt(kind, neck) : ''}${eyes ? gearAt(kind, eyes) : ''}${hat ? gearAt(kind, hat) : ''}${one && hand ? gearAt(kind, hand) : ''}</g>`;
  const fx = mood === 'sleepy' ? '<text class="c-z" x="76" y="20">z</text><text class="c-z c-z2" x="85" y="10">z</text>'
    : mood === 'fire' ? '<path class="c-spark" d="M84 8l2.4 5.6 5.6 2.4-5.6 2.4L84 24l-2.4-5.6-5.6-2.4 5.6-2.4z"/><path class="c-spark" style="animation-delay:.6s" d="M12 58l1.6 3.8 3.8 1.6-3.8 1.6L12 68.8l-1.6-3.8-3.8-1.6 3.8-1.6z"/>' : '';
  const style = o.color ? ` style="--cm:${o.color}"` : '';
  const bt = one ? hw : T.torso, backG = back ? `<g${bt ? ` transform="${bt}"` : ''}><g transform="translate(${A.back[0]} ${A.back[1]})${A.bs ? ` scale(${A.bs})` : ''}">${back.d}</g></g>` : '';
  const auraBk = aura && aura.bk ? aura.bk : '', auraP = aura && aura.p ? AUR_POS.map(([x, y, dl]) => `<g transform="translate(${x} ${y})"><g class="g-pt" style="animation-delay:${dl}s">${aura.p}</g></g>`).join('') : '';
  const petG = pet ? `<g transform="translate(15 97) scale(1.3)"><g class="g-pet">${pet.d}</g></g>` : '';
  return `<svg class="ch m-${mood} st-${st}${o.cls ? ' ' + o.cls : ''}${o.still ? ' still' : ''}" viewBox="0 0 100 100"${style}${o.label ? ` role="img" aria-label="${esc(o.label)}"` : ' aria-hidden="true"'}>${glow}${auraBk}<g class="c-hop"><g class="c-all"><g${T.all ? ` transform="${T.all}"` : ''}>${fit ? `<g transform="${fit}">` : ''}${backG}${c.back}${torsoG}${headG}${fit ? '</g>' : ''}</g></g></g>${petG}${auraP}${sparks}${fx}</svg>`;
}
const bgSVG = (id, color) => { const it = ITEM[id]; return it && it.s === 'bg' ? `<svg class="chbg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"${color ? ` style="--cm:${color}"` : ''} aria-hidden="true">${it.d}</svg>` : ''; };
/* character in a framed cell, optionally on a background */
const mateCell = (kind, mood, o = {}, cls = '') => `<span class="mate${cls ? ' ' + cls : ''}${o.gear && gearItem({ bg:o.gear.bg }, 'bg') ? ' has-bg' : ''}">${o.gear && o.gear.bg ? bgSVG(o.gear.bg, o.color) : ''}${charSVG(kind, mood, o)}</span>`;
const THUMB_VB = { head:'-33 -25 66 46', eyes:'-28 -13 56 26', neck:'-27 -8 54 32', hand:'-18 -30 36 38', back:'-48 -38 96 64', pet:'-15 -29 30 31', bg:'0 18 100 72' };
function thumbSVG(id, color, locked) {
  const it = ITEM[id]; if (!it) return '';
  if (it.s === 'bg') return `<svg class="chbg thumb bgthumb${locked ? ' sil' : ''}" viewBox="${THUMB_VB.bg}" preserveAspectRatio="xMidYMid slice"${color ? ` style="--cm:${color}"` : ''} aria-hidden="true">${it.d}</svg>`;
  if (it.s === 'aura') { const pts = it.bk ? [[22, 28], [78, 22], [86, 60]] : [[-9, 3], [0, -4], [9, 2]]; return `<svg class="ch still thumb${locked ? ' sil' : ''}" viewBox="${it.bk ? '0 10 100 70' : '-16 -11 32 21'}"${color ? ` style="--cm:${color}"` : ''} aria-hidden="true">${it.bk || ''}${it.p ? pts.map(([x, y]) => `<g transform="translate(${x} ${y})${it.bk ? ' scale(2.2)' : ''}">${it.p}</g>`).join('') : ''}</svg>`; }
  const vbx = it.at === 'waist' ? '-28 -14 56 30' : THUMB_VB[it.s];
  return `<svg class="ch still thumb${locked ? ' sil' : ''}" viewBox="${vbx}"${color ? ` style="--cm:${color}"` : ''} aria-hidden="true">${it.d}${it.f || ''}</svg>`;
}
function chestSVG(kind = 'std', open = false, rar = 'c', cls = '') {
  const gold = kind === 'gold', body = gold ? 'k-gold' : 'k-body', band = gold ? 'k-gold2' : 'k-band';
  const lidClosed = `<g class="k-lidc"><path class="${body}" d="M18 53 V41 Q18 22 60 22 Q102 22 102 41 V53Z"/><path class="${band}" d="M31 24.5 h9 V53 h-9Z M80 24.5 h9 V53 h-9Z"/></g>`;
  const lidOpen = `<g class="k-lid"><path class="k-inner" d="M21 51 L29 15 Q60 9 91 15 L99 51Z"/><path class="${band}" style="opacity:.35" d="M33 50 L37 15 h7 L41 50Z M79 50 L76 15 h7 L87 50Z"/><path class="${body}" d="M29 15 Q60 9 91 15 L90.5 8.5 Q60 2 29.5 8.5Z"/><path class="${band}" d="M37 13.6 L37.4 6.8 h7 L44 12.4Z M76 12.4 L75.6 6.8 h7 L83 13.6Z"/></g>`;
  const rc = RAR[rar] ? RAR[rar].col : RAR.c.col;
  const burst = open ? `<g class="k-burst" style="--rc:${rc}"><circle cx="60" cy="40" r="44" class="k-glow"/><g class="k-rays">${Array.from({ length:12 }, (_, i) => { const a = i * 30 * Math.PI / 180, d = 4 * Math.PI / 180; return `<path d="M60 40 L${(60 + 70 * Math.cos(a - d)).toFixed(1)} ${(40 + 70 * Math.sin(a - d)).toFixed(1)} L${(60 + 70 * Math.cos(a + d)).toFixed(1)} ${(40 + 70 * Math.sin(a + d)).toFixed(1)}Z"/>`; }).join('')}</g></g>` : '';
  return `<svg class="chest${open ? ' open' : ''}${gold ? ' gold' : ''}${cls ? ' ' + cls : ''}" viewBox="0 0 120 100" aria-hidden="true">${burst}<ellipse class="k-shadow" cx="60" cy="92" rx="42" ry="5"/>${open ? lidOpen : ''}<rect class="${body}" x="18" y="50" width="84" height="40" rx="6"/>${open ? `<ellipse class="k-light" style="--rc:${rc}" cx="60" cy="52" rx="38" ry="5"/>` : ''}<rect class="k-dark" x="18" y="80" width="84" height="10" rx="5" style="opacity:.35"/><path class="${band}" d="M31 50 h9 V90 h-9Z M80 50 h9 V90 h-9Z"/><rect class="${band}" x="15" y="48" width="90" height="7" rx="2.5"/>${open ? '' : lidClosed + `<rect class="k-seam" style="--rc:${rc}" x="19" y="51" width="82" height="3.2" rx="1.6"/>`}<rect class="k-lock" x="52" y="${open ? 51 : 45}" width="16" height="17" rx="3.5"/><path class="k-key" d="M60 ${open ? 56 : 50} a2.6 2.6 0 1 1 .01 0Z M58.8 ${open ? 58 : 52} h2.4 v4 h-2.4Z"/></svg>`;
}

const charOf = p => (p && CHARS[p.char]) ? p.char : 'cat';
function moodOf(list, goal, live) {
  const now = Date.now(), ws = weekStart(now), n = (list || []).filter(w => w.start >= ws).length, last = (list || [])[0];
  if (live) return 'fire';
  if (!last) return 'calm';
  if ((now - last.start) / DAY > 6) return 'sleepy';
  if (n >= (goal || 3)) return 'fire';
  return dayKey(last.start) === dayKey(now) || n > 0 ? 'happy' : 'calm';
}

/* ================= profiles ================= */
const COLORS = {
  lime:['#5C9A00','#C5F23A','#0F1A00','#132000','Лайм'],
  green:['#12935C','#3EDC8F','#FFFFFF','#04170D','Зелёный'],
  mint:['#0F8F6B','#6EE7B7','#FFFFFF','#022C22','Мятный'],
  teal:['#0B8A86','#2ED3CC','#FFFFFF','#00201E','Бирюзовый'],
  sky:['#0B7FC0','#4CC3FF','#FFFFFF','#00192B','Голубой'],
  blue:['#2450E8','#6F8BFF','#FFFFFF','#050A1F','Синий'],
  violet:['#6C3CE0','#A88BFF','#FFFFFF','#0E0624','Фиолетовый'],
  fuchsia:['#B21FB8','#F07CFF','#FFFFFF','#2A0530','Фуксия'],
  pink:['#D02F74','#FF6FAE','#FFFFFF','#240414','Розовый'],
  red:['#D42A3C','#FF4D5E','#FFFFFF','#1A0306','Красный'],
  coral:['#D4472F','#FF8A70','#FFFFFF','#2A0A04','Коралловый'],
  orange:['#D9530C','#FF7A2E','#FFFFFF','#1F0B00','Оранжевый'],
  amber:['#B86E00','#FFB020','#FFFFFF','#241500','Янтарный'],
  yellow:['#E9B300','#FFD23F','#1A1400','#1A1400','Жёлтый'],
  sand:['#8C6E46','#E3C79A','#FFFFFF','#241A0C','Песочный'],
  mono:['#1E1F22','#F1F1EE','#FFFFFF','#0D0E10','Графит'],
};
const profiles = () => (S.meta && Array.isArray(S.meta.profiles) && S.meta.profiles.length) ? S.meta.profiles : [{ id:'main', name:'', color:'red' }];
const curProf = () => profiles().find(p => p.id === S.pid) || profiles()[0];
const pname = p => (p && p.name) || 'Я';
const lookOf = () => (S.meta && S.meta.look) || 'noir';
const NOIR_ACC = { bone:['#1E1F22','#E9E7E2','#FFFFFF','#0B0B0C','Кость'], blood:['#8E2F2A','#C4564F','#FFFFFF','#1A0807','Кровь'], brass:['#7A6430','#C2A86C','#FFFFFF','#16110A','Латунь'], steel:['#44607F','#8DA6C4','#FFFFFF','#0A1118','Сталь'], moss:['#476B44','#8DB08A','#FFFFFF','#0A140A','Мох'], violet:['#5B4A7E','#A593C8','#FFFFFF','#100C18','Аметист'], ash:['#55534F','#8C8A85','#FFFFFF','#0E0E0D','Пепел'] };
const NC = {};
const noirC = k => NC[k] || (NC[k] = (() => { const c = COLORS[k] || COLORS.red, m = h => { const n = parseInt(h.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, y = .3 * r + .59 * g + .11 * b, f = v => Math.round(y + (v - y) * .3).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }; return [m(c[0]), m(c[1]), c[2], c[3], c[4]]; })());
const col = p => lookOf() === 'noir' ? noirC(p && p.color) : (COLORS[p && p.color] || COLORS.red);
const isLight = () => { const t = document.documentElement.getAttribute('data-theme'); if (t) return t === 'light'; try { return matchMedia('(prefers-color-scheme: light)').matches; } catch (e) { return false; } };
const pcolor = p => col(p)[isLight() ? 0 : 1];
const ava = (p, cls = '') => `<span class="ava ${cls}" style="--pc:${col(p)[0]};--pci:${col(p)[2]}" aria-hidden="true">${esc((pname(p)[0] || '?').toUpperCase())}</span>`;
function applyAccent(colorKey) { const c = lookOf() === 'noir' ? (NOIR_ACC[(S.meta && S.meta.noirAcc)] || NOIR_ACC.bone) : (COLORS[colorKey || curProf().color] || COLORS.red); const st = document.documentElement.style; st.setProperty('--acc-l', c[0]); st.setProperty('--acc-d', c[1]); st.setProperty('--acc-ink-l', c[2]); st.setProperty('--acc-ink-d', c[3]); }
const nextColor = () => { const used = new Set(profiles().map(p => p.color)); return ['pink', 'lime', 'sky', 'orange', 'violet', 'mint', 'coral', 'blue', 'amber', 'fuchsia', 'teal', 'green', 'yellow', 'red', 'sand', 'mono'].find(k => !used.has(k)) || 'pink'; };
function applyTheme() {
  const t0 = (S.meta && S.meta.theme) || 'auto', t = t0 === 'auto' && lookOf() === 'noir' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t0, r = document.documentElement;
  const set = (n, v) => { if (v == null) { if (r.hasAttribute(n)) r.removeAttribute(n); } else if (r.getAttribute(n) !== v) r.setAttribute(n, v); }; // an unchanged attribute must not restyle the page
  set('data-look', lookOf()); set('data-oled', S.meta && S.meta.oled ? '1' : null); set('data-theme', t === 'auto' ? null : t);
  if (!applyTheme.raf) applyTheme.raf = requestAnimationFrame(() => { applyTheme.raf = 0; const bg = getComputedStyle(r).getPropertyValue('--bg').trim(); const m = $('meta[name="theme-color"]'); if (m && bg) m.setAttribute('content', bg); });
}

try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (lookOf() === 'noir' && ((S.meta && S.meta.theme) || 'auto') === 'auto') { applyTheme(); render(); } }); } catch (e) { /* old browser */ }

/* ================= exercise library ================= */
const MUSCLES = { chest:'Грудь', back:'Спина', legs:'Ноги', glutes:'Ягодицы', shoulders:'Плечи', arms:'Руки', core:'Кор', cardio:'Кардио', stretch:'Растяжка' };
const EQUIP = { barbell:'штанга', dumbbell:'гантели', machine:'тренажёр', cable:'блок', smith:'Смит', kettlebell:'гиря', band:'резинка', body:'свой вес', other:'другое' };
const KINDS = {
  wr:     { label:'Вес и повторы', f:[['w','кг','decimal'],['r','повт','numeric']] },
  bw:     { label:'Свой вес',      f:[['w','+кг','decimal'],['r','повт','numeric']] },
  time:   { label:'На время',      f:[['w','+кг','decimal'],['t','сек','numeric']] },
  cardio: { label:'Кардио',        f:[['d','км','decimal'],['t','мин','decimal']] },
};
/* ================= 2.7: real anatomy (34 muscles) and a big exercise library ================= */
const MUS = {
  neck:['Шея','shoulders'], traps_up:['Трапеция, верх','back'], traps_mid:['Трапеция, середина','back'], traps_low:['Трапеция, низ','back'],
  delt_front:['Передняя дельта','shoulders'], delt_side:['Средняя дельта','shoulders'], delt_rear:['Задняя дельта','shoulders'],
  pec_up:['Грудь, верх','chest'], pec:['Большая грудная','chest'], serratus:['Зубчатая','core'],
  biceps:['Бицепс','arms'], brachiorad:['Плечелучевая','arms'], forearm_f:['Сгибатели предплечья','arms'], forearm_e:['Разгибатели предплечья','arms'],
  triceps_long:['Трицепс, длинная головка','arms'], triceps_lat:['Трицепс, латеральная головка','arms'],
  abs_up:['Пресс, верх','core'], abs_low:['Пресс, низ','core'], obliques:['Косые мышцы','core'],
  lats:['Широчайшие','back'], teres:['Большая круглая','back'], rotator:['Подостная (манжета плеча)','back'], erectors:['Разгибатели спины','back'],
  glute_max:['Большая ягодичная','glutes'], glute_med:['Средняя ягодичная','glutes'], adductors:['Приводящие','legs'],
  rect_fem:['Прямая мышца бедра','legs'], vast_lat:['Латеральная широкая (квадрицепс)','legs'], vast_med:['Медиальная широкая (квадрицепс)','legs'],
  biceps_fem:['Бицепс бедра','legs'], semitend:['Полусухожильная и полуперепончатая','legs'], gastro:['Икроножная','legs'], soleus:['Камбаловидная','legs'], tibialis:['Передняя большеберцовая','legs'],
};
const MUS_BIG = new Set(['pec', 'pec_up', 'lats', 'glute_max', 'rect_fem', 'vast_lat', 'vast_med', 'biceps_fem', 'semitend', 'erectors', 'adductors', 'traps_mid']);
const MUS_ALIAS = { quads:['rect_fem', 'vast_lat', 'vast_med'], hams:['biceps_fem', 'semitend'], abs:['abs_up', 'abs_low'], tri:['triceps_lat', 'triceps_long'], traps:['traps_up', 'traps_mid', 'traps_low'], calves:['gastro', 'soleus'], delts:['delt_front', 'delt_side', 'delt_rear'], glutes:['glute_max', 'glute_med'], chest:['pec', 'pec_up'] };
const musParse = s => { const o = {}; String(s || '').trim().split(/\s+/).forEach((t, i, a) => { if (i % 2) return; const v = +a[i + 1] || 1; (MUS_ALIAS[t] || [t]).forEach(m => { if (MUS[m]) o[m] = Math.max(o[m] || 0, v); }); }); return o; };
const MUS_DEF = { chest:'pec 1 pec_up .6 delt_front .4 tri .3', back:'lats 1 teres .6 traps_mid .5 rotator .4 delt_rear .4 biceps .4', legs:'quads 1 glute_max .5 adductors .4', glutes:'glute_max 1 glute_med .6 hams .4',
  shoulders:'delt_front .8 delt_side 1 delt_rear .5 traps_up .4', arms:'biceps 1 brachiorad .5 forearm_f .4', core:'abs 1 obliques .6', cardio:'quads .3 calves .3 glute_max .2', stretch:'' };
/* id, name, group, equipment, kind, muscles (weight 1 = main), search synonyms, technique (cue | cue | cue) */
const EXL = [];
const X = (id, name, muscle, equip, kind, mus, syn = '', tech = '') => EXL.push({ id, name, muscle, equip, kind, mus, syn, tech });
/* chest */
X('bench', 'Жим штанги лёжа', 'chest', 'barbell', 'wr', 'pec 1 pec_up .6 delt_front .5 tri .5 serratus .2', 'жим лежа грудь bench');
X('incline-bench', 'Жим штанги на наклонной', 'chest', 'barbell', 'wr', 'pec_up 1 pec .6 delt_front .6 tri .4', 'наклонная верх груди');
X('db-bench', 'Жим гантелей лёжа', 'chest', 'dumbbell', 'wr', 'pec 1 pec_up .5 delt_front .5 tri .4', 'жим лежа гантели');
X('incline-db', 'Жим гантелей на наклонной', 'chest', 'dumbbell', 'wr', 'pec_up 1 pec .6 delt_front .6 tri .4', 'наклонная верх груди');
X('fly', 'Разведение гантелей лёжа', 'chest', 'dumbbell', 'wr', 'pec 1 pec_up .5 delt_front .3', 'разводка');
X('crossover', 'Сведение в кроссовере', 'chest', 'cable', 'wr', 'pec 1 pec_up .4 delt_front .3', 'кроссовер сведение рук');
X('chest-press', 'Жим в тренажёре', 'chest', 'machine', 'wr', 'pec 1 pec_up .5 delt_front .5 tri .4', 'хаммер');
X('dips', 'Отжимания на брусьях', 'chest', 'body', 'bw', 'pec 1 tri .8 delt_front .6', 'брусья');
X('pushup', 'Отжимания от пола', 'chest', 'body', 'bw', 'pec 1 delt_front .5 tri .5 abs .3 serratus .3', 'отжимания');
X('decline-bench', 'Жим штанги головой вниз', 'chest', 'barbell', 'wr', 'pec 1 tri .5 delt_front .3', 'низ груди отрицательный наклон', 'Ноги зафиксированы валиками, лопатки сведены.|Гриф опускайте на низ груди.|Не отрывайте таз и не задерживайте дыхание надолго.');
X('smith-bench', 'Жим лёжа в Смите', 'chest', 'smith', 'wr', 'pec 1 pec_up .5 delt_front .5 tri .5', 'смит жим лежа', 'Скамья так, чтобы гриф опускался на низ груди.|Лопатки сведены, ноги упираются в пол.|Выжимайте вверх без щелчка в локтях.');
X('smith-incline', 'Жим на наклонной в Смите', 'chest', 'smith', 'wr', 'pec_up 1 pec .6 delt_front .6 tri .4', 'смит наклонная верх груди', 'Наклон скамьи 30–45°.|Гриф опускается к верху груди.|Локти под грифом, не разводите на 90°.');
X('db-decline', 'Жим гантелей головой вниз', 'chest', 'dumbbell', 'wr', 'pec 1 tri .4 delt_front .3', 'низ груди', 'Наклон скамьи 15–30° вниз.|Опускайте гантели к низу груди под контролем.|Не стучите гантелями вверху.');
X('incline-fly', 'Разведение гантелей на наклонной', 'chest', 'dumbbell', 'wr', 'pec_up 1 pec .6 delt_front .3', 'разводка наклонная', 'Локти слегка согнуты и неподвижны.|Опускайте до растяжения в верхе груди.|Сводите руки по дуге, без касания гантелей.');
X('pec-deck', 'Бабочка (пек-дек)', 'chest', 'machine', 'wr', 'pec 1 pec_up .5 delt_front .3', 'баттерфляй тренажёр', 'Ручки на уровне груди, спина прижата.|Сводите руки, сжимая грудь, пауза секунда.|Разводите медленно до лёгкого растяжения.');
X('low-cable-fly', 'Сведение рук снизу вверх в кроссовере', 'chest', 'cable', 'wr', 'pec_up 1 pec .5 delt_front .4', 'кроссовер снизу', 'Блоки внизу, корпус чуть наклонён вперёд.|Сводите руки вверх перед лицом по дуге.|Локти мягкие, без рывков.');
X('high-cable-fly', 'Сведение рук сверху вниз в кроссовере', 'chest', 'cable', 'wr', 'pec 1 pec_up .3 delt_front .3', 'кроссовер сверху низ груди', 'Блоки вверху, шаг вперёд.|Сводите руки вниз к поясу.|Возвращайте медленно, грудь раскрыта.');
X('incline-machine', 'Жим на наклонной в тренажёре', 'chest', 'machine', 'wr', 'pec_up 1 pec .6 delt_front .5 tri .4', 'хаммер наклонный верх груди', 'Ручки на уровне верха груди.|Лопатки прижаты к спинке.|Не выпрямляйте локти до щелчка.');
X('pullover', 'Пуловер с гантелью', 'chest', 'dumbbell', 'wr', 'pec 1 lats .7 serratus .5 triceps_long .4', 'пуловер', 'Лёжа поперёк или вдоль скамьи, гантель над грудью.|Опускайте за голову с чуть согнутыми локтями.|Возвращайте до уровня глаз, таз не поднимайте.');
X('svend', 'Жим Свенда', 'chest', 'other', 'wr', 'pec 1 pec_up .5 delt_front .4', 'блин сжатие', 'Сожмите блин ладонями у груди.|Выжимайте вперёд, не ослабляя сжатия.|Возвращайте медленно.');
X('floor-press', 'Жим лёжа с пола', 'chest', 'barbell', 'wr', 'pec 1 tri .7 delt_front .4', 'жим с пола', 'Лёжа на полу, колени согнуты.|Опускайте, пока плечи не коснутся пола, пауза.|Выжимайте без отскока.');
X('wide-pushup', 'Отжимания широким хватом', 'chest', 'body', 'bw', 'pec 1 delt_front .5 tri .3 abs .3', 'отжимания широкие', 'Ладони шире плеч, тело прямое.|Опускайтесь до почти касания пола.|Пресс и ягодицы напряжены.');
X('incline-pushup', 'Отжимания от опоры', 'chest', 'body', 'bw', 'pec 1 delt_front .4 tri .4', 'отжимания от скамьи легкие', 'Руки на скамье или столе — так легче.|Тело — прямая линия.|Чем ниже опора, тем сложнее.');
X('decline-pushup', 'Отжимания с ногами на возвышении', 'chest', 'body', 'bw', 'pec_up 1 delt_front .6 tri .5 abs .3', 'отжимания ноги на скамье', 'Ноги на скамье, ладони чуть шире плеч.|Не проваливайте поясницу.|Опускайтесь грудью к полу.');
X('assist-dips', 'Отжимания в гравитроне', 'chest', 'machine', 'wr', 'pec 1 tri .8 delt_front .5', 'гравитрон брусья', 'Подберите противовес на 6–12 повторов.|Корпус чуть вперёд, локти назад.|Опускайтесь без боли в плечах.');
/* back */
X('deadlift', 'Становая тяга', 'back', 'barbell', 'wr', 'erectors 1 glute_max .9 hams .8 quads .5 traps_up .5 lats .4 forearm_f .5 adductors .4', 'становая тяга deadlift');
X('pullup', 'Подтягивания', 'back', 'body', 'bw', 'lats 1 teres .7 biceps .6 traps_low .5 brachiorad .4 delt_rear .3', 'турник подтягивания');
X('assist-pullup', 'Подтягивания в гравитроне', 'back', 'machine', 'wr', 'lats 1 teres .6 biceps .6 traps_low .4', 'гравитрон турник');
X('row', 'Тяга штанги в наклоне', 'back', 'barbell', 'wr', 'lats 1 traps_mid .8 teres .6 delt_rear .5 rotator .4 biceps .4 erectors .4', 'тяга в наклоне');
X('db-row', 'Тяга гантели одной рукой', 'back', 'dumbbell', 'wr', 'lats 1 teres .6 traps_mid .5 delt_rear .4 biceps .4', 'тяга гантели');
X('lat-pulldown', 'Тяга верхнего блока', 'back', 'cable', 'wr', 'lats 1 teres .7 biceps .5 traps_low .4 delt_rear .3', 'верхний блок');
X('cable-row', 'Тяга горизонтального блока', 'back', 'cable', 'wr', 'lats 1 traps_mid .8 delt_rear .5 rotator .4 biceps .4', 'нижний блок горизонтальная тяга');
X('t-row', 'Тяга Т-грифа', 'back', 'barbell', 'wr', 'lats 1 traps_mid .8 delt_rear .5 biceps .4 erectors .4', 'т гриф');
X('hyperext', 'Гиперэкстензия', 'back', 'body', 'bw', 'erectors 1 glute_max .6 hams .5', 'гиперэкстензия поясница');
X('chinup', 'Подтягивания обратным хватом', 'back', 'body', 'bw', 'lats 1 biceps .8 teres .5 brachiorad .4', 'турник обратный хват', 'Ладони к себе, хват на ширине плеч.|Тяните грудь к перекладине.|Опускайтесь до полного виса.');
X('neutral-pullup', 'Подтягивания параллельным хватом', 'back', 'body', 'bw', 'lats 1 biceps .6 brachiorad .5 teres .5', 'турник параллельный', 'Ладони смотрят друг на друга.|Локти к рёбрам, грудь вперёд.|Без раскачки.');
X('wide-pulldown', 'Тяга верхнего блока широким хватом', 'back', 'cable', 'wr', 'lats 1 teres .7 delt_rear .3 biceps .4', 'широкий хват верхний блок', 'Хват заметно шире плеч.|Тяните к верху груди, сводя лопатки.|Не тяните за голову.');
X('close-pulldown', 'Тяга верхнего блока узким хватом', 'back', 'cable', 'wr', 'lats 1 biceps .6 teres .5', 'узкий хват верхний блок', 'V-рукоять, локти вдоль корпуса.|Тяните к груди, плечи вниз.|Возвращайте до растяжения широчайших.');
X('reverse-pulldown', 'Тяга верхнего блока обратным хватом', 'back', 'cable', 'wr', 'lats 1 biceps .7 teres .4', 'обратный хват блок', 'Ладони к себе, хват на ширине плеч.|Тяните к груди, локти вниз.|Не отклоняйтесь сильно назад.');
X('straight-pulldown', 'Пуловер на блоке прямыми руками', 'back', 'cable', 'wr', 'lats 1 teres .7 triceps_long .3', 'пуловер блок', 'Руки почти прямые, лёгкий наклон корпуса.|Опускайте рукоять к бёдрам по дуге.|Чувствуйте широчайшие, а не трицепс.');
X('pendlay-row', 'Тяга Пендлея', 'back', 'barbell', 'wr', 'lats 1 traps_mid .8 rotator .5 delt_rear .5 biceps .4 erectors .5', 'пендлей тяга с пола', 'Корпус параллелен полу, спина прямая.|Каждый повтор — с пола, рывком к низу груди.|Опускайте гриф на пол под контролем.');
X('yates-row', 'Тяга штанги обратным хватом', 'back', 'barbell', 'wr', 'lats 1 biceps .6 traps_mid .6 erectors .4', 'йейтс тяга', 'Наклон 30–45°, хват снизу.|Тяните к поясу, локти вдоль корпуса.|Не помогайте корпусом.');
X('seal-row', 'Тяга лёжа на скамье', 'back', 'barbell', 'wr', 'traps_mid 1 lats .8 delt_rear .6 rotator .4 biceps .4', 'тюлень тяга лежа', 'Лёжа на высокой скамье, грудь прижата.|Тяните к скамье, сводя лопатки.|Без рывков корпусом.');
X('chest-row', 'Тяга гантелей лёжа на наклонной', 'back', 'dumbbell', 'wr', 'traps_mid 1 lats .8 delt_rear .6 biceps .4', 'тяга лежа гантели наклонная', 'Грудь на скамье 30–45°.|Тяните гантели к поясу, сводя лопатки.|Плечи не поднимайте к ушам.');
X('machine-row', 'Тяга в рычажном тренажёре', 'back', 'machine', 'wr', 'lats 1 traps_mid .8 delt_rear .4 biceps .4', 'хаммер тяга', 'Грудь к упору, спина прямая.|Тяните, сводя лопатки в конце.|Возвращайте медленно.');
X('high-row', 'Тяга сверху в тренажёре', 'back', 'machine', 'wr', 'lats 1 teres .7 biceps .4', 'тяга сверху хаммер', 'Бёдра под валиками.|Тяните ручки вниз к груди.|Плечи опущены.');
X('meadows-row', 'Тяга Мидоуса', 'back', 'barbell', 'wr', 'lats 1 teres .6 delt_rear .5 biceps .4', 'мидоус', 'Встаньте сбоку от конца грифа, ближняя нога впереди.|Тяните конец грифа к бедру.|Спина ровная, без рывков.');
X('single-cable-row', 'Тяга одной рукой в блоке', 'back', 'cable', 'wr', 'lats 1 traps_mid .5 teres .5 biceps .4', 'тяга одной рукой блок', 'Небольшой разворот корпуса допустим.|Тяните локоть назад к поясу.|Плечо не поднимайте.');
X('rack-pull', 'Тяга с плинтов', 'back', 'barbell', 'wr', 'erectors 1 traps_up .8 glute_max .6 hams .4 forearm_f .5', 'тяга с плинтов', 'Гриф на уровне коленей.|Спина нейтральная, тяните до полного выпрямления.|Не откидывайтесь назад наверху.');
X('sumo-deadlift', 'Становая тяга сумо', 'back', 'barbell', 'wr', 'glute_max 1 adductors .9 quads .6 erectors .7 traps_up .4 hams .5', 'сумо становая', 'Широкая постановка, носки врозь, хват между ног.|Колени разводите по носкам, грудь вперёд.|Толкайте пол в стороны и вверх.');
X('trap-deadlift', 'Тяга с трэп-грифом', 'back', 'barbell', 'wr', 'glute_max 1 quads .8 erectors .7 traps_up .5 hams .5', 'трэп гриф шестиугольный', 'Встаньте в центр грифа.|Спина ровная, таз чуть выше коленей.|Встаньте, толкая пол ногами.');
X('good-morning', 'Гуд-монинг', 'back', 'barbell', 'wr', 'erectors 1 hams .9 glute_max .7', 'наклоны со штангой гудморнинг', 'Гриф на трапециях, колени чуть согнуты.|Таз назад, корпус до почти параллели.|Спина прямая, небольшой вес.');
X('inverted-row', 'Австралийские подтягивания', 'back', 'body', 'bw', 'lats 1 traps_mid .8 delt_rear .5 biceps .5', 'австралийские низкая перекладина', 'Тело прямое, пятки на полу.|Тяните грудь к перекладине.|Чем ниже перекладина, тем сложнее.');
X('reverse-hyper', 'Обратная гиперэкстензия', 'back', 'body', 'bw', 'glute_max 1 erectors .7 hams .6', 'обратная гиперэкстензия', 'Лёжа животом на скамье, ноги свисают.|Поднимайте прямые ноги до линии корпуса.|Без маха и переразгибания.');
X('superman', 'Супермен', 'back', 'body', 'bw', 'erectors 1 glute_max .5 traps_low .3', 'лодочка на животе', 'Лёжа на животе, руки вперёд.|Поднимите руки и ноги, задержитесь на 2 секунды.|Шея продолжает линию спины.');
/* legs */
X('squat', 'Приседания со штангой', 'legs', 'barbell', 'wr', 'quads 1 glute_max .8 adductors .6 erectors .4 hams .3 abs .3', 'присед приседания squat');
X('front-squat', 'Фронтальные приседания', 'legs', 'barbell', 'wr', 'quads 1 glute_max .6 abs .5 erectors .4', 'фронтальный присед');
X('goblet', 'Гоблет-присед', 'legs', 'dumbbell', 'wr', 'quads 1 glute_max .6 adductors .5 abs .3', 'гоблет присед с гантелью');
X('leg-press', 'Жим ногами', 'legs', 'machine', 'wr', 'quads 1 glute_max .6 adductors .5', 'платформа жим ногами');
X('rdl', 'Румынская тяга', 'legs', 'barbell', 'wr', 'hams 1 glute_max .8 erectors .6 adductors .3', 'румынка');
X('lunge', 'Выпады с гантелями', 'legs', 'dumbbell', 'wr', 'quads 1 glute_max .8 adductors .4 glute_med .3', 'выпады');
X('bulgarian', 'Болгарские сплит-приседания', 'legs', 'dumbbell', 'wr', 'quads 1 glute_max .9 glute_med .4 adductors .4', 'болгарские');
X('leg-ext', 'Разгибания ног', 'legs', 'machine', 'wr', 'quads 1', 'разгибание ног квадрицепс');
X('leg-curl', 'Сгибания ног', 'legs', 'machine', 'wr', 'hams 1 gastro .3', 'сгибание ног бицепс бедра');
X('calf', 'Подъёмы на носки', 'legs', 'machine', 'wr', 'gastro 1 soleus .6', 'икры носки');
X('hip-add', 'Сведение ног в тренажёре', 'legs', 'machine', 'wr', 'adductors 1', 'сведение ног внутренняя поверхность');
X('hack-squat', 'Гакк-присед', 'legs', 'machine', 'wr', 'quads 1 glute_max .5 adductors .4', 'гак присед', 'Спина прижата, стопы на ширине плеч.|Опускайтесь до параллели или ниже.|Колени по линии носков.');
X('smith-squat', 'Приседания в Смите', 'legs', 'smith', 'wr', 'quads 1 glute_max .6 adductors .4', 'смит присед', 'Стопы чуть впереди грифа.|Опускайтесь с ровной спиной.|Вставайте всей стопой.');
X('box-squat', 'Присед на бокс', 'legs', 'barbell', 'wr', 'glute_max .9 quads .9 adductors .5 hams .4', 'присед на тумбу', 'Садитесь назад на бокс, не плюхаясь.|Секунда паузы, корпус напряжён.|Вставайте мощно, толкая пол.');
X('zercher', 'Присед Зерхера', 'legs', 'barbell', 'wr', 'quads 1 glute_max .7 abs .5 erectors .5 biceps .3', 'зерхер', 'Гриф в сгибах локтей, локти вниз.|Корпус прямой, садитесь между ног.|Начните с лёгкого веса и подкладки.');
X('pistol', 'Пистолетик', 'legs', 'body', 'bw', 'quads 1 glute_max .7 glute_med .5 abs .3', 'пистолет присед на одной ноге', 'Опорная нога вся стопа на полу.|Свободная нога вперёд, руки для баланса.|Можно держаться за опору на старте.');
X('sissy', 'Сисси-присед', 'legs', 'body', 'bw', 'rect_fem 1 vast_med .8 vast_lat .7', 'сисси', 'Держитесь за опору, вставайте на носки.|Колени вперёд, корпус отклоняется назад.|Амплитуда — без боли в коленях.');
X('split-squat', 'Сплит-присед', 'legs', 'dumbbell', 'wr', 'quads 1 glute_max .7 adductors .4', 'сплит присед', 'Ноги в широком шаге, обе стопы на полу.|Опускайтесь вертикально вниз.|Толкайтесь передней пяткой.');
X('walk-lunge', 'Выпады в ходьбе', 'legs', 'dumbbell', 'wr', 'quads 1 glute_max .8 adductors .4 glute_med .4', 'выпады шагом', 'Длинный шаг, корпус прямой.|Заднее колено почти касается пола.|Шагайте плавно, без рывков.');
X('reverse-lunge', 'Обратные выпады', 'legs', 'dumbbell', 'wr', 'glute_max .9 quads .9 adductors .4', 'выпады назад', 'Шаг назад, опускайтесь до 90°.|Вес на передней ноге.|Возвращайтесь, толкаясь пяткой.');
X('lying-leg-curl', 'Сгибания ног лёжа', 'legs', 'machine', 'wr', 'hams 1 gastro .3', 'сгибание ног лежа бицепс бедра', 'Совместите колени с осью тренажёра, валик над пятками.|Сгибайте ноги без рывков, не отрывая таз.|Плавно вернитесь в исходное положение.');
X('seated-leg-curl', 'Сгибания ног сидя', 'legs', 'machine', 'wr', 'hams 1 gastro .3', 'сгибание ног сидя', 'Валик над пятками, бёдра прижаты.|Сгибайте до упора, пауза.|Возвращайте медленно.');
X('nordic', 'Скандинавские сгибания', 'legs', 'body', 'bw', 'hams 1 gastro .3', 'нордические', 'Колени на мягком, пятки зафиксированы.|Опускайтесь вперёд как можно медленнее.|Ловите себя руками и возвращайтесь.');
X('stiff-deadlift', 'Становая тяга на прямых ногах', 'legs', 'barbell', 'wr', 'hams 1 erectors .7 glute_max .6', 'мертвая тяга прямые ноги', 'Ноги почти прямые.|Наклоняйтесь с прямой спиной до растяжения бёдер.|Не округляйте поясницу.');
X('db-rdl', 'Румынская тяга с гантелями', 'legs', 'dumbbell', 'wr', 'hams 1 glute_max .7 erectors .5', 'румынская гантели', 'Гантели скользят по бёдрам.|Таз назад, спина прямая.|Растяжение в задней поверхности бедра.');
X('single-rdl', 'Румынская тяга на одной ноге', 'legs', 'dumbbell', 'wr', 'hams 1 glute_max .8 glute_med .6 erectors .4', 'румынская на одной ноге', 'Опорная нога чуть согнута.|Корпус и свободная нога — одна линия.|Таз не разворачивайте в сторону.');
X('smith-calf', 'Подъёмы на носки стоя в Смите', 'legs', 'smith', 'wr', 'gastro 1 soleus .6', 'икры стоя смит', 'Установите ограничители и положите гриф на трапеции.|Плавно поднимитесь на носки, задержитесь вверху.|Опускайте пятки медленно, без пружинящих движений.');
X('seated-calf', 'Подъёмы на носки сидя', 'legs', 'machine', 'wr', 'soleus 1 gastro .5', 'икры сидя', 'Валик на бёдрах у колен.|Полная амплитуда и пауза вверху.|Без пружинящих отскоков.');
X('press-calf', 'Носки в жиме ногами', 'legs', 'machine', 'wr', 'gastro 1 soleus .6', 'икры в платформе', 'Носки на краю платформы, колени почти прямые.|Полная амплитуда.|Не выпрямляйте колени до щелчка.');
X('tib-raise', 'Подъёмы носков', 'legs', 'body', 'bw', 'tibialis 1', 'тибиальные голень', 'Спиной к стене, пятки на полу.|Поднимайте носки максимально вверх.|Медленно опускайте.');
X('wall-sit', 'Стульчик у стены', 'legs', 'body', 'time', 'quads 1 glute_max .4', 'стульчик статика', 'Спина прижата к стене, колени 90°.|Колени над стопами.|Дышите ровно.');
X('jump-squat', 'Прыжки из приседа', 'legs', 'body', 'bw', 'quads 1 glute_max .7 calves .6', 'выпрыгивания', 'Мягкое приземление на всю стопу.|Колени по линии носков.|Сразу в следующий присед.');
X('box-jump', 'Запрыгивания на тумбу', 'legs', 'body', 'bw', 'quads 1 glute_max .7 calves .7', 'прыжки на тумбу', 'Мах руками и мощный прыжок.|Приземляйтесь мягко в полуприсед.|Спрыгивайте шагом, а не прыжком.');
X('copenhagen', 'Копенгагенская планка', 'legs', 'body', 'time', 'adductors 1 obliques .6', 'копенгаген приводящие', 'Боковая планка, верхняя нога на скамье.|Таз поднят, тело прямое.|Начните с опоры на колено.');
X('belt-squat', 'Присед с поясом', 'legs', 'machine', 'wr', 'quads 1 glute_max .7 adductors .5', 'пояс присед', 'Вес на поясе — спина разгружена.|Садитесь глубоко, корпус прямой.|Колени по линии носков.');
/* glutes */
X('hip-thrust', 'Ягодичный мост со штангой', 'glutes', 'barbell', 'wr', 'glute_max 1 hams .4 glute_med .4 quads .3', 'ягодичный мост хип траст');
X('glute-bridge', 'Ягодичный мостик', 'glutes', 'body', 'bw', 'glute_max 1 hams .4', 'мостик');
X('glute-kick', 'Отведение ноги назад в кроссовере', 'glutes', 'cable', 'wr', 'glute_max 1 hams .3', 'отведение назад');
X('hip-abd', 'Разведение ног в тренажёре', 'glutes', 'machine', 'wr', 'glute_med 1 glute_max .4', 'разведение ног');
X('step-up', 'Зашагивания на тумбу', 'glutes', 'dumbbell', 'wr', 'glute_max 1 quads .8 glute_med .4', 'зашагивания степ');
X('single-thrust', 'Ягодичный мост на одной ноге', 'glutes', 'body', 'bw', 'glute_max 1 glute_med .6 hams .4', 'мост на одной ноге', 'Лопатки на скамье, одна нога на полу.|Таз поднимайте ровно, без перекоса.|Пауза наверху.');
X('machine-thrust', 'Ягодичный мост в тренажёре', 'glutes', 'machine', 'wr', 'glute_max 1 hams .3', 'мост тренажер', 'Валик на сгибе бёдер.|Поднимайте таз до прямой линии.|Сжимайте ягодицы, без прогиба.');
X('frog-pump', 'Лягушка', 'glutes', 'body', 'bw', 'glute_max 1', 'фрог памп', 'Стопы вместе, колени в стороны.|Поднимайте таз, сжимая ягодицы.|Быстрые повторы с паузой вверху.');
X('donkey-kick', 'Отведение ноги назад на четвереньках', 'glutes', 'body', 'bw', 'glute_max 1 hams .4', 'махи ногой назад', 'Колено под тазом, спина ровная.|Пяткой вверх, не прогибая поясницу.|Медленно возвращайте.');
X('fire-hydrant', 'Отведение ноги в сторону на четвереньках', 'glutes', 'body', 'bw', 'glute_med 1 glute_max .4', 'пожарный гидрант', 'Колено согнуто, корпус неподвижен.|Поднимайте колено в сторону.|Без поворота корпуса.');
X('side-abd', 'Отведение ноги лёжа на боку', 'glutes', 'body', 'bw', 'glute_med 1', 'махи в сторону лежа', 'Лёжа на боку, тело прямое.|Поднимайте прямую ногу чуть назад.|Носок смотрит вперёд.');
X('band-walk', 'Шаги с резинкой в стороны', 'glutes', 'band', 'bw', 'glute_med 1 glute_max .4', 'резинка шаги', 'Резинка над коленями или на стопах.|Полуприсед, шаги в сторону.|Колени не сводите внутрь.');
X('cable-abd', 'Отведение ноги в сторону в кроссовере', 'glutes', 'cable', 'wr', 'glute_med 1 glute_max .3', 'отведение в сторону блок', 'Манжета на щиколотке.|Отводите ногу в сторону без наклона корпуса.|Медленно возвращайте.');
X('kb-swing', 'Махи гирей', 'glutes', 'kettlebell', 'wr', 'glute_max 1 hams .8 erectors .6 delt_front .3 forearm_f .4', 'свинг гиря', 'Движение тазом, а не руками.|Спина прямая, гиря между ног.|Вверху сжимайте ягодицы, гиря до уровня груди.');
X('pull-through', 'Протяжка блока между ног', 'glutes', 'cable', 'wr', 'glute_max 1 hams .7 erectors .3', 'протяжка', 'Спиной к блоку, канат между ног.|Таз назад, затем мощно вперёд.|Спина прямая.');
X('glute-hyper', 'Гиперэкстензия на ягодицы', 'glutes', 'body', 'bw', 'glute_max 1 hams .6 erectors .4', 'гиперэкстензия ягодицы', 'Слегка округлите спину и разверните носки.|Поднимайтесь за счёт ягодиц.|Не переразгибайтесь вверху.');
X('plie', 'Плие с гантелью', 'glutes', 'dumbbell', 'wr', 'adductors 1 glute_max .8 quads .7', 'сумо присед с гантелью плие', 'Широкая стойка, носки врозь.|Колени по направлению носков.|Корпус вертикальный.');
/* shoulders */
X('ohp', 'Жим штанги стоя', 'shoulders', 'barbell', 'wr', 'delt_front 1 delt_side .6 tri .6 traps_up .4 abs .3', 'армейский жим');
X('db-press', 'Жим гантелей сидя', 'shoulders', 'dumbbell', 'wr', 'delt_front 1 delt_side .6 tri .5', 'жим гантелей на плечи');
X('lateral', 'Махи гантелями в стороны', 'shoulders', 'dumbbell', 'wr', 'delt_side 1 traps_up .3', 'махи в стороны средняя дельта');
X('rear-delt', 'Разведения в наклоне', 'shoulders', 'dumbbell', 'wr', 'delt_rear 1 traps_mid .5 rotator .5', 'задняя дельта разведения');
X('face-pull', 'Тяга каната к лицу', 'shoulders', 'cable', 'wr', 'delt_rear 1 rotator .7 traps_mid .6', 'фейс пулл');
X('shrug', 'Шраги', 'shoulders', 'dumbbell', 'wr', 'traps_up 1 forearm_f .3', 'шраги трапеция');
X('arnold', 'Жим Арнольда', 'shoulders', 'dumbbell', 'wr', 'delt_front 1 delt_side .7 tri .4', 'арнольд', 'Старт: гантели у груди, ладони к себе.|Выжимая, разворачивайте ладони вперёд.|Опускайте тем же путём.');
X('machine-ohp', 'Жим в тренажёре на плечи', 'shoulders', 'machine', 'wr', 'delt_front 1 delt_side .6 tri .5', 'жим на плечи тренажер', 'Ручки на уровне плеч.|Спина прижата к спинке.|Не выпрямляйте локти до щелчка.');
X('smith-ohp', 'Жим сидя в Смите', 'shoulders', 'smith', 'wr', 'delt_front 1 delt_side .5 tri .5', 'смит жим сидя', 'Скамья под грифом, спинка вертикальна.|Опускайте гриф к подбородку.|Выжимайте вверх без прогиба.');
X('push-press', 'Жимовой швунг', 'shoulders', 'barbell', 'wr', 'delt_front 1 tri .6 quads .4 glute_max .3 traps_up .4', 'швунг', 'Короткий подсед и толчок ногами.|Сразу выжмите гриф вверх.|Пресс напряжён, без прогиба.');
X('landmine-press', 'Жим штанги одним концом', 'shoulders', 'barbell', 'wr', 'delt_front 1 pec_up .5 tri .4 serratus .4', 'лэндмайн', 'Конец грифа у плеча.|Выжимайте вверх и вперёд.|Корпус неподвижен.');
X('front-raise', 'Подъёмы гантелей перед собой', 'shoulders', 'dumbbell', 'wr', 'delt_front 1 pec_up .3', 'передняя дельта подъемы', 'Локти чуть согнуты.|Поднимайте до уровня плеч.|Без раскачки корпусом.');
X('cable-lateral', 'Махи в сторону на блоке', 'shoulders', 'cable', 'wr', 'delt_side 1', 'махи блок', 'Блок внизу, рукоять у противоположного бедра.|Поднимайте руку в сторону до плеча.|Медленно опускайте.');
X('machine-lateral', 'Махи в тренажёре', 'shoulders', 'machine', 'wr', 'delt_side 1 traps_up .2', 'махи тренажер', 'Ось тренажёра на уровне плеча.|Поднимайте локти в стороны.|Без рывков.');
X('upright-row', 'Тяга штанги к подбородку', 'shoulders', 'barbell', 'wr', 'delt_side 1 traps_up .8 biceps .3', 'протяжка к подбородку', 'Хват шире плеч — бережнее для плеч.|Тяните локтями вверх до уровня плеч.|Без боли в плечах.');
X('reverse-pec-deck', 'Обратная бабочка', 'shoulders', 'machine', 'wr', 'delt_rear 1 traps_mid .6 rotator .5', 'задняя дельта тренажер', 'Грудь к спинке, руки прямые.|Разводите руки назад до линии тела.|Пауза и медленный возврат.');
X('cable-rear-delt', 'Разведения на блоке на заднюю дельту', 'shoulders', 'cable', 'wr', 'delt_rear 1 rotator .5 traps_mid .4', 'задняя дельта блок', 'Тросы крест-накрест на уровне плеч.|Разводите руки в стороны и назад.|Без участия корпуса.');
X('barbell-shrug', 'Шраги со штангой', 'shoulders', 'barbell', 'wr', 'traps_up 1 forearm_f .4', 'шраги штанга', 'Руки прямые, плечи вверх.|Пауза вверху.|Не вращайте плечами.');
X('ext-rotation', 'Наружная ротация плеча', 'shoulders', 'cable', 'wr', 'rotator 1 delt_rear .4', 'ротатор манжета', 'Локоть прижат к боку, угол 90°.|Разворачивайте предплечье наружу.|Лёгкий вес, медленно.');
X('y-raise', 'Y-подъёмы лёжа', 'shoulders', 'dumbbell', 'wr', 'traps_low 1 delt_rear .6 rotator .4', 'y подъемы', 'Лёжа грудью на наклонной скамье.|Поднимайте руки буквой Y.|Лёгкие гантели, пауза вверху.');
X('hspu', 'Отжимания в стойке на руках', 'shoulders', 'body', 'bw', 'delt_front 1 tri .8 traps_up .5', 'стойка на руках отжимания', 'Начните у стены.|Голова опускается в треугольник между руками.|Пресс напряжён.');
X('pike-pushup', 'Отжимания «пайк»', 'shoulders', 'body', 'bw', 'delt_front 1 tri .6 traps_up .3', 'пайк отжимания', 'Таз высоко, тело — перевёрнутая V.|Опускайте голову к полу между руками.|Локти назад, а не в стороны.');
X('band-pull-apart', 'Разведение резинки', 'shoulders', 'band', 'bw', 'delt_rear 1 traps_mid .7 rotator .5', 'резинка разведение', 'Руки прямые перед собой.|Разводите резинку до груди.|Сводите лопатки.');
/* arms */
X('curl', 'Подъём штанги на бицепс', 'arms', 'barbell', 'wr', 'biceps 1 brachiorad .4 forearm_f .3', 'бицепс штанга бицуха');
X('db-curl', 'Сгибания с гантелями', 'arms', 'dumbbell', 'wr', 'biceps 1 brachiorad .4', 'бицепс гантели бицуха');
X('hammer', 'Молотки', 'arms', 'dumbbell', 'wr', 'brachiorad 1 biceps .7 forearm_f .3', 'молоток');
X('triceps-push', 'Разгибания на блоке', 'arms', 'cable', 'wr', 'triceps_lat 1 triceps_long .6', 'трицепс блок трицуха');
X('skull', 'Французский жим', 'arms', 'barbell', 'wr', 'triceps_long 1 triceps_lat .7', 'французский жим трицепс');
X('cg-bench', 'Жим узким хватом', 'arms', 'barbell', 'wr', 'tri 1 pec .5 delt_front .3', 'узкий жим трицепс');
X('ez-curl', 'Подъём EZ-грифа на бицепс', 'arms', 'barbell', 'wr', 'biceps 1 brachiorad .5', 'изогнутый гриф бицепс', 'Локти прижаты к корпусу.|Без раскачки.|Медленно опускайте.');
X('preacher', 'Сгибания на скамье Скотта', 'arms', 'barbell', 'wr', 'biceps 1 brachiorad .3', 'скотт бицепс', 'Подмышки на краю подставки.|Опускайте почти до прямых рук.|Без рывка внизу.');
X('incline-curl', 'Сгибания на наклонной скамье', 'arms', 'dumbbell', 'wr', 'biceps 1', 'наклонные сгибания бицепс', 'Скамья 45–60°, руки свисают.|Локти не уходят вперёд.|Полная амплитуда.');
X('concentration', 'Концентрированные сгибания', 'arms', 'dumbbell', 'wr', 'biceps 1', 'концентрированный бицепс', 'Локоть упирается во внутреннюю часть бедра.|Сгибайте только в локте.|Пауза вверху.');
X('cable-curl', 'Сгибания на нижнем блоке', 'arms', 'cable', 'wr', 'biceps 1 brachiorad .3', 'бицепс блок', 'Локти прижаты.|Постоянное натяжение.|Медленно опускайте.');
X('spider-curl', 'Сгибания «паук»', 'arms', 'dumbbell', 'wr', 'biceps 1', 'паук бицепс', 'Грудью на наклонной скамье, руки вниз.|Сгибайте до сокращения бицепса.|Без участия плеч.');
X('reverse-curl', 'Сгибания обратным хватом', 'arms', 'barbell', 'wr', 'brachiorad 1 forearm_e .6 biceps .5', 'обратный хват предплечья', 'Хват сверху.|Локти прижаты.|Запястья ровные.');
X('machine-curl', 'Сгибания в тренажёре', 'arms', 'machine', 'wr', 'biceps 1', 'бицепс тренажер', 'Ось тренажёра на уровне локтя.|Сгибайте до упора.|Медленно возвращайте.');
X('rope-pushdown', 'Разгибания с канатом', 'arms', 'cable', 'wr', 'triceps_lat 1 triceps_long .6', 'канат трицепс', 'Локти прижаты к бокам.|Внизу разведите концы каната.|Возвращайте до 90°.');
X('overhead-ext', 'Французский жим гантелью из-за головы', 'arms', 'dumbbell', 'wr', 'triceps_long 1 triceps_lat .5', 'из-за головы трицепс', 'Локти смотрят вверх.|Опускайте гантель за голову.|Не прогибайтесь в пояснице.');
X('cable-overhead', 'Разгибания из-за головы на блоке', 'arms', 'cable', 'wr', 'triceps_long 1 triceps_lat .5', 'трицепс из-за головы блок', 'Спиной к блоку, канат за головой.|Разгибайте руки вперёд и вверх.|Локти не расходятся.');
X('kickback', 'Разгибание руки в наклоне', 'arms', 'dumbbell', 'wr', 'triceps_lat 1 triceps_long .7', 'кикбэк трицепс', 'Плечо параллельно полу и неподвижно.|Разгибайте до прямой руки.|Пауза вверху.');
X('bench-dips', 'Обратные отжимания от скамьи', 'arms', 'body', 'bw', 'tri 1 delt_front .4 pec .3', 'обратные отжимания', 'Руки на скамье за спиной.|Опускайтесь до 90° в локтях.|Плечи вниз, без боли.');
X('machine-triceps', 'Разгибания в тренажёре', 'arms', 'machine', 'wr', 'tri 1', 'трицепс тренажер', 'Локти на подушке.|Разгибайте до конца.|Медленно возвращайте.');
X('diamond-pushup', 'Алмазные отжимания', 'arms', 'body', 'bw', 'tri 1 pec .6 delt_front .4', 'узкие отжимания трицепс', 'Ладони вместе под грудью.|Локти вдоль корпуса.|Тело прямое.');
X('wrist-curl', 'Сгибания кистей', 'arms', 'barbell', 'wr', 'forearm_f 1', 'предплечья кисти', 'Предплечья на скамье, кисти свисают.|Сгибайте только кисти.|Полная амплитуда.');
X('reverse-wrist', 'Разгибания кистей', 'arms', 'barbell', 'wr', 'forearm_e 1', 'предплечья разгибатели', 'Хват сверху, предплечья на скамье.|Поднимайте кисти вверх.|Лёгкий вес.');
X('farmer', 'Прогулка фермера', 'arms', 'dumbbell', 'time', 'forearm_f 1 traps_up .8 abs .4 obliques .4 glute_med .3', 'фермер хват', 'Тяжёлые гантели в руках, плечи вниз.|Короткие быстрые шаги.|Корпус прямой.');
X('dead-hang', 'Вис на перекладине', 'arms', 'body', 'time', 'forearm_f 1 lats .3', 'вис турник хват', 'Активные плечи — чуть опустите их.|Дышите ровно.|Хват полный.');
/* core */
X('plank', 'Планка', 'core', 'body', 'time', 'abs 1 obliques .5 delt_front .3', 'планка');
X('crunch', 'Скручивания', 'core', 'body', 'bw', 'abs_up 1 abs_low .5 obliques .3', 'пресс скручивания');
X('leg-raise', 'Подъём ног в висе', 'core', 'body', 'bw', 'abs_low 1 abs_up .5 obliques .4 forearm_f .3', 'подъем ног пресс');
X('ab-wheel', 'Ролик для пресса', 'core', 'body', 'bw', 'abs 1 lats .4 obliques .4', 'ролик колесо');
X('side-plank', 'Боковая планка', 'core', 'body', 'time', 'obliques 1 glute_med .4 abs .3', 'боковая планка', 'Локоть под плечом, тело прямое.|Таз не опускайте.|Дышите ровно.');
X('hollow', 'Лодочка на спине', 'core', 'body', 'time', 'abs 1 rect_fem .3', 'холлоу лодочка', 'Поясница прижата к полу.|Руки и ноги вытянуты над полом.|Сложно — согните колени.');
X('dead-bug', 'Мёртвый жук', 'core', 'body', 'bw', 'abs_low 1 abs_up .6 obliques .3', 'мертвый жук', 'Поясница прижата к полу.|Опускайте противоположные руку и ногу.|Медленно и подконтрольно.');
X('bicycle', 'Велосипед', 'core', 'body', 'bw', 'obliques 1 abs .7', 'велосипед пресс', 'Локоть к противоположному колену.|Без рывков шеей.|Поясница прижата.');
X('russian-twist', 'Русские скручивания', 'core', 'body', 'bw', 'obliques 1 abs_up .5', 'русский твист', 'Корпус отклонён, спина прямая.|Поворачивайте плечи, а не только руки.|Можно с гантелью или блином.');
X('cable-crunch', 'Скручивания на блоке', 'core', 'cable', 'wr', 'abs_up 1 abs_low .6 obliques .3', 'молитва пресс блок', 'На коленях спиной к блоку, канат у головы.|Скручивайтесь, приближая локти к бёдрам.|Двигается корпус, не руки.');
X('hanging-knee', 'Подъём коленей в висе', 'core', 'body', 'bw', 'abs_low 1 obliques .4 forearm_f .3', 'колени в висе', 'Без раскачки.|Подкручивайте таз вверху.|Опускайте медленно.');
X('reverse-crunch', 'Обратные скручивания', 'core', 'body', 'bw', 'abs_low 1 abs_up .4', 'обратные скручивания', 'Лёжа, колени к груди.|Отрывайте таз от пола.|Медленно опускайте.');
X('v-up', 'Складка', 'core', 'body', 'bw', 'abs 1 rect_fem .4', 'складка v-up', 'Одновременно поднимайте руки и ноги.|Касайтесь носков.|Опускайтесь под контролем.');
X('pallof', 'Жим Паллофа', 'core', 'cable', 'wr', 'obliques 1 abs .5 glute_med .3', 'паллоф антиротация', 'Боком к блоку, рукоять у груди.|Выжмите вперёд и удерживайте.|Не давайте корпусу повернуться.');
X('woodchop', 'Дровосек на блоке', 'core', 'cable', 'wr', 'obliques 1 abs .5 delt_front .3', 'дровосек', 'Тяните рукоять по диагонали.|Поворот корпуса с опорой на ноги.|Руки почти прямые.');
X('mountain-climber', 'Скалолаз', 'core', 'body', 'time', 'abs 1 delt_front .4 rect_fem .4', 'скалолаз', 'Упор лёжа, тело прямое.|Колени поочерёдно к груди.|Таз не поднимайте.');
X('bird-dog', 'Птица-собака', 'core', 'body', 'bw', 'erectors 1 glute_max .5 abs .4', 'птица собака', 'На четвереньках, спина ровная.|Вытягивайте противоположные руку и ногу.|Пауза 2 секунды.');
X('decline-crunch', 'Скручивания на наклонной скамье', 'core', 'body', 'bw', 'abs_up 1 abs_low .5', 'наклонная пресс', 'Ноги зафиксированы.|Скручивайтесь, а не садитесь рывком.|Можно с блином у груди.');
X('l-sit', 'Уголок', 'core', 'body', 'time', 'abs_low 1 rect_fem .6 tri .3', 'уголок', 'Упор на брусьях или полу.|Ноги прямые параллельно полу.|Плечи опущены.');
X('turkish-getup', 'Турецкий подъём', 'core', 'kettlebell', 'wr', 'obliques .8 delt_front .8 glute_max .5 abs .6 rotator .4', 'турецкий подъем гиря', 'Взгляд на гирю всё движение.|Каждая фаза медленно и чётко.|Начните с лёгкой гири.');
/* full body and kettlebell */
X('thruster', 'Трастер', 'legs', 'barbell', 'wr', 'quads 1 delt_front .8 glute_max .6 tri .4', 'трастер присед жим', 'Фронтальный присед и сразу жим вверх.|Толчок ногами помогает жиму.|Корпус прямой.');
X('power-clean', 'Силовое взятие на грудь', 'back', 'barbell', 'wr', 'glute_max .9 hams .7 traps_up .8 quads .6 erectors .6', 'взятие на грудь', 'Старт как в становой.|Взрывное разгибание ног и таза, гриф близко.|Подсед под гриф, локти вперёд.');
X('kb-clean', 'Взятие гири на грудь', 'legs', 'kettlebell', 'wr', 'glute_max .8 hams .6 traps_up .5 forearm_f .4', 'гиря взятие', 'Движение тазом, как в махе.|Гиря мягко ложится на предплечье.|Без удара по руке.');
X('kb-snatch', 'Рывок гири', 'shoulders', 'kettlebell', 'wr', 'glute_max .8 delt_front .6 traps_up .5 hams .5', 'рывок гиря', 'Мах и протяжка вверх одним движением.|Вверху рука прямая.|Опускайте через мах.');
X('wall-ball', 'Броски мяча в стену', 'legs', 'other', 'bw', 'quads 1 delt_front .6 glute_max .5', 'мяч в стену', 'Присед с мячом у груди.|Выталкивайте мяч вверх в цель.|Ловите и сразу в присед.');
X('burpee', 'Бёрпи', 'cardio', 'body', 'bw', 'quads .6 pec .5 delt_front .4 abs .4', 'берпи', 'Присед, упор лёжа, отжимание.|Прыжок с хлопком вверху.|Держите темп, а не скорость.');
/* cardio */
X('run', 'Бег', 'cardio', 'other', 'cardio', 'quads .4 calves .5 glute_max .3 hams .3', 'бег пробежка');
X('treadmill', 'Беговая дорожка', 'cardio', 'machine', 'cardio', 'quads .4 calves .5 glute_max .3', 'дорожка');
X('bike', 'Велотренажёр', 'cardio', 'machine', 'cardio', 'quads .5 calves .3 glute_max .2', 'велосипед вело');
X('ellipse', 'Эллипс', 'cardio', 'machine', 'cardio', 'quads .4 glute_max .3 calves .3', 'эллипсоид орбитрек');
X('row-erg', 'Гребной тренажёр', 'cardio', 'machine', 'cardio', 'lats .4 quads .4 erectors .3 biceps .2', 'гребля');
X('stairs', 'Степпер', 'cardio', 'machine', 'cardio', 'quads .4 glute_max .4 calves .4', 'лестница степпер');
X('walk', 'Ходьба', 'cardio', 'other', 'cardio', 'calves .3 quads .2', 'шаги прогулка');
X('jump-rope', 'Скакалка', 'cardio', 'other', 'time', 'calves .6 delt_side .2', 'скакалка');
X('jumping-jack', 'Прыжки «звёздочка»', 'cardio', 'body', 'time', 'calves .5 delt_side .3', 'джампинг джек', 'Прыжок: ноги в стороны, руки вверх.|Мягко на носки.|Ровный темп.');
X('air-bike', 'Эйр-байк', 'cardio', 'machine', 'cardio', 'quads .5 delt_front .3 tri .2', 'аирбайк', 'Работают и руки, и ноги.|Интервалы: 20 секунд быстро, 40 легко.|Седло как на велотренажёре.');
X('ski-erg', 'Лыжный тренажёр', 'cardio', 'machine', 'cardio', 'lats .6 tri .4 abs .4', 'лыжи скиэрг', 'Тяните руками и корпусом вниз.|Колени чуть сгибаются.|Ровное дыхание.');
X('swim', 'Плавание', 'cardio', 'other', 'cardio', 'lats .6 delt_front .4 delt_side .4', 'бассейн', 'Ровное дыхание на каждые 2–3 гребка.|Тело вытянуто.|Начните с 20–30 минут.');
X('sprint', 'Спринт', 'cardio', 'other', 'cardio', 'quads .6 hams .6 glute_max .5 calves .5', 'ускорения', 'Хорошая разминка обязательна.|Короткие отрезки 10–20 секунд.|Полный отдых между повторами.');
X('battle-ropes', 'Канаты', 'cardio', 'other', 'time', 'delt_front .7 abs .4 forearm_f .4', 'боевые канаты', 'Полуприсед, корпус прямой.|Волны руками в ритме.|Интервалы 20–30 секунд.');
X('sled-push', 'Толкание саней', 'cardio', 'other', 'time', 'quads .8 glute_max .6 calves .5', 'сани толкание', 'Наклон корпуса, руки прямые.|Короткие мощные шаги.|Спина прямая.');
X('incline-walk', 'Ходьба в гору на дорожке', 'cardio', 'machine', 'cardio', 'glute_max .4 calves .5 hams .3', 'ходьба в горку наклон', 'Наклон 8–12%, не держитесь за поручни.|Шаг ровный, корпус прямой.|30–45 минут — мягкое кардио.');
X('boxing', 'Работа на мешке', 'cardio', 'other', 'time', 'delt_front .5 obliques .4 pec .3', 'бокс груша мешок', 'Руки у лица, удары с поворотом корпуса.|Дышите на каждом ударе.|Раунды по 2–3 минуты.');
/* stretching and mobility: no load on recovery */
X('stretch-hams', 'Растяжка задней поверхности бедра', 'stretch', 'body', 'time', '', 'растяжка бицепс бедра', 'Наклон к прямой ноге с ровной спиной.|Тянитесь грудью, а не головой.|30–60 секунд без пружин.');
X('stretch-quad', 'Растяжка передней поверхности бедра', 'stretch', 'body', 'time', '', 'растяжка квадрицепс', 'Пятку к ягодице, колени рядом.|Таз чуть вперёд.|30–60 секунд на каждую ногу.');
X('stretch-hip', 'Растяжка сгибателей бедра', 'stretch', 'body', 'time', '', 'выпад растяжка таз', 'Глубокий выпад, заднее колено на полу.|Таз вперёд и вниз.|Ягодица задней ноги напряжена.');
X('stretch-chest', 'Растяжка грудных у стены', 'stretch', 'body', 'time', '', 'растяжка груди', 'Предплечье на стене, локоть на уровне плеча.|Поворачивайте корпус от стены.|Без боли в плече.');
X('stretch-shoulder', 'Растяжка плеч', 'stretch', 'body', 'time', '', 'растяжка плечи', 'Прямую руку прижмите к груди другой рукой.|Плечо опущено.|30 секунд на каждую.');
X('child-pose', 'Поза ребёнка', 'stretch', 'body', 'time', '', 'поза ребенка спина', 'Таз к пяткам, руки вперёд.|Дышите животом.|Расслабьте спину.');
X('stretch-calf', 'Растяжка икр', 'stretch', 'body', 'time', '', 'растяжка икры', 'Руки в стену, задняя нога прямая.|Пятка прижата к полу.|30–60 секунд.');
X('pigeon', 'Поза голубя', 'stretch', 'body', 'time', '', 'голубь ягодицы растяжка', 'Переднее колено согнуто, голень поперёк.|Таз ровно.|Наклоняйтесь вперёд для глубины.');
X('cat-cow', 'Кошка-корова', 'stretch', 'body', 'time', '', 'кошка мобильность спины', 'На четвереньках.|На вдохе прогиб, на выдохе округление.|Медленно, 8–10 раз.');
X('foam-roll', 'Массажный ролик', 'stretch', 'other', 'time', '', 'мфр ролл', 'Медленно прокатывайте мышцу 30–60 секунд.|Задерживайтесь на болезненных точках.|Не катайте суставы и поясницу.');
X('neck-curl', 'Сгибания шеи лёжа', 'shoulders', 'other', 'wr', 'neck 1', 'шея', 'Лёжа на спине, голова за краем скамьи, блин на лбу через полотенце.|Медленно поднимайте подбородок к груди.|Лёгкий вес, без рывков.');
X('neck-ext', 'Разгибания шеи лёжа', 'shoulders', 'other', 'wr', 'neck 1 traps_up .4', 'шея задняя', 'Лёжа на животе, голова за краем скамьи, блин на затылке через полотенце.|Медленно поднимайте голову до линии корпуса.|Лёгкий вес.');
X('cobra', 'Кобра', 'stretch', 'body', 'time', '', 'кобра растяжка пресса', 'Лёжа на животе, ладони под плечами.|Поднимайте грудь, таз на полу.|Плечи опущены.');
const BUILTIN = EXL.map(e => ({ id:e.id, name:e.name, muscle:e.muscle, equip:e.equip, kind:e.kind }));
const EXMAP = Object.fromEntries(BUILTIN.map(e => [e.id, e]));
let RCUSTOM = {};
const exById = id => EXMAP[id] || (S.profile.custom || []).find(e => e.id === id) || RCUSTOM[id] || { id, name:'Упражнение', muscle:'core', equip:'other', kind:'wr' };
const allExercises = () => [...BUILTIN, ...(S.profile.custom || [])];
const FEELS = [[1,'Легко'],[2,'Нормально'],[3,'Тяжело'],[4,'На пределе']];
const PERIODS = { '28':{ l:'4 недели', d:28 }, '90':{ l:'3 месяца', d:90 }, '365':{ l:'Год', d:365 }, 'all':{ l:'Всё время', d:0 } };
const VIEWS = ['nutrition','insights','today','path','log','progress','hero','more','chat','body','supp','coach'];
const TABS = [['today','Сегодня','today'],['path','Путь','repeat'],['log','Тренировки','log'],['hero','Герой','shield'],['more','Ещё','more']];
const TAB_OF = { nutrition:'today', insights:'log', editor:'log', progress:'log', body:'more', supp:'more', chat:'more', coach:'more' }; // sub-screens belong to a tab
const tabOf = v => TAB_OF[v] || v;

/* ================= state ================= */
const DEFAULT_PROFILE = { rest:90, sound:true, bar:20, goal:3, rirAsk:true, templates:[], custom:[], body:[], meas:[], deleted:[], kudos:{}, gear:{}, freeze:[], supps:[], slog:{}, sfull:[], habits:[], hlog:{}, hfull:[] };
const S = {
  mode:'loading', loaded:{ profile:false, workouts:false, active:false }, metaLoaded:false,
  meta:null, pid:'main', store:{},
  profile: clone(DEFAULT_PROFILE), workouts:[], active:null, editing:null,
  view:'today', sheets:[], toast:null,
  prog:{ period:'90', ex:null, metric:null }, bodyTab:'w', measKey:'waist', photos:null,
  rest:{ end:0, total:0, alerted:false },
  justKey:null, bumpPr:false, countUp:false, welcomed:false, poke:0, bubble:null, ateAt:0, eatUntil:0, supDay:0, supOrder:false,
  installEvt:null, updateReady:null, persisted:null,
  remote:{}, rd:{}, sync:{ status:'off', last:0, etag:null, msg:'' }, syncOffConfirm:false,
  chatMine:{}, chatAll:[], chatDraft:'', chatScroll:false,
};
let D = { hist:{}, best:{}, prSets:{}, prCount:{}, prEvents:[], usage:{} };
const ready = () => S.mode !== 'loading' && S.loaded.profile && S.loaded.workouts && S.loaded.active;
const top = () => S.sheets[S.sheets.length - 1];
const curW = () => (S.view === 'editor' && S.editing) ? S.editing : S.active;
const isLive = w => w && S.active && w === S.active;
const isStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function normP(d) {
  const p = Object.assign(clone(DEFAULT_PROFILE), d ? clone(d) : {});
  if (typeof p.body === 'string') { if (!p.sex && (p.body === 'f' || p.body === 'm')) p.sex = p.body; p.bodyLost = 1; }
  if (p.sex !== 'f' && p.sex !== 'm') delete p.sex;
  ['templates','custom','body','meas','deleted','freeze','supps','sfull','habits','hfull'].forEach(k => { if (!Array.isArray(p[k])) p[k] = []; });
  ['kudos','gear','slog','plan','rx','hlog'].forEach(k => { if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {}; });
  p.supps = p.supps.filter(x => x && x.id && typeof x.name === 'string');
  p.habits = p.habits.filter(x => x && x.id && typeof x.name === 'string');
  if (p.chest && (typeof p.chest !== 'object' || !p.chest.op || typeof p.chest.op !== 'object')) delete p.chest;
  if (p.chest) { if (!Array.isArray(p.chest.st)) p.chest.st = []; if (!Array.isArray(p.chest.buy)) p.chest.buy = []; }
  if (!(p.goal >= 1 && p.goal <= 7)) p.goal = 3;
  return p;
}
function normW(w, id) {
  const o = clone(w) || {};
  if (id) o.id = id;
  o.exercises = (o.exercises || []).map(x => ({ ...x, k: x.k || uid(), sets: (x.sets || []).map(s => ({ ...s })) }));
  return o;
}

/* ================= set math ================= */
function valid(s, kind) {
  if (kind === 'wr' || kind === 'bw') return num(s.r) > 0;
  if (kind === 'time') return num(s.t) > 0;
  if (kind === 'cardio') return num(s.t) > 0 || num(s.d) > 0;
  return false;
}
const e1rm = (w, r) => (!(w > 0) || !(r > 0)) ? 0 : (r === 1 ? w : w * (1 + r / 30));
function score(s, kind) {
  const w = num(s.w) || 0, r = num(s.r) || 0, t = num(s.t) || 0, d = num(s.d) || 0;
  if (kind === 'wr') return ['e', e1rm(w, r)];
  if (kind === 'bw') return w > 0 ? ['e', e1rm(w, r)] : ['r', r];
  if (kind === 'time') return ['t', t];
  return d > 0 ? ['d', d] : ['t', t];
}
const tonnage = (s, kind) => (kind === 'wr' || kind === 'bw') ? (num(s.w) || 0) * (num(s.r) || 0) : 0;
const working = (s, kind) => !s.warm && s.done && valid(s, kind);

function setShort(s, kind) {
  const w = num(s.w), r = num(s.r), t = num(s.t), d = num(s.d);
  if (kind === 'wr') return `${nf(w || 0, 2)}×${r ?? '–'}`;
  if (kind === 'bw') return w ? `+${nf(w, 2)}×${r ?? '–'}` : `${r ?? '–'}`;
  if (kind === 'time') return `${t ?? '–'}с`;
  return d ? `${nf(d, 2)}км` : `${Math.round((t || 0) / 60)}м`;
}
function setLong(s, kind) {
  const w = num(s.w), r = num(s.r), t = num(s.t), d = num(s.d);
  if (kind === 'wr') return `${nf(w || 0, 2)} кг × ${r}`;
  if (kind === 'bw') return w ? `+${nf(w, 2)} кг × ${r}` : `${r} ${plural(r, ['повтор','повтора','повторов'])}`;
  if (kind === 'time') return `${fmtClock(t || 0)}${w ? ` · +${nf(w, 2)} кг` : ''}`;
  const parts = []; if (d) parts.push(`${nf(d, 2)} км`); if (t) parts.push(fmtClock(t)); if (d && t) parts.push(`${fmtClock(t / d)}/км`);
  return parts.join(' · ');
}
function wStats(w, liveOnly) {
  let vol = 0, sets = 0;
  for (const x of w.exercises || []) {
    const k = exById(x.ex).kind;
    for (const s of x.sets || []) {
      if (s.warm || !valid(s, k)) continue;
      if (liveOnly && !s.done) continue;
      sets++; vol += tonnage(s, k);
    }
  }
  return { vol, sets, dur: (w.end || Date.now()) - w.start };
}
function agg(list) { const a = { n:list.length, vol:0, sets:0, dur:0 }; list.forEach(w => { const s = wStats(w); a.vol += s.vol; a.sets += s.sets; a.dur += s.dur; }); return a; }
function weekSummary(list) { const ws = weekStart(Date.now()), days = new Set(); let n = 0, vol = 0; (list || []).forEach(w => { if (w.start >= ws) { n++; days.add(dayKey(w.start)); vol += wStats(w).vol; } }); return { n, days, vol }; }

/* ================= derived history ================= */
function derive() { D = deriveFrom(S.workouts); habSyncAuto(); }
function deriveFrom(list) {
  const asc = [...(list || [])].sort((a, b) => a.start - b.start);
  const hist = {}, best = {}, prSets = {}, prCount = {}, prEvents = [], usage = {};
  for (const w of asc) {
    const marks = new Set(); let n = 0;
    (w.exercises || []).forEach((x, xi) => {
      const kind = exById(x.ex).kind;
      const all = (x.sets || []).filter(s => valid(s, kind));
      const ws = (x.sets || []).filter(s => !s.warm && valid(s, kind));
      if (!all.length) return;
      usage[x.ex] = (usage[x.ex] || 0) + 1;
      const b = best[x.ex] || (best[x.ex] = { v:{}, at:{}, maxW:0, vol:0, sets:0 });
      const had = !!(hist[x.ex] && hist[x.ex].length);
      const topK = {}; let topE = 0, maxW = 0, vol = 0, maxR = 0, totR = 0, maxT = 0, maxD = 0, pace = 0, maxWset = null;
      (x.sets || []).forEach((s, si) => {
        if (s.warm || !valid(s, kind)) return;
        const [k, v] = score(s, kind);
        if (v > 0 && (!topK[k] || v > topK[k].v)) topK[k] = { v, si };
        const W = num(s.w) || 0, R = num(s.r) || 0, T = num(s.t) || 0, Dd = num(s.d) || 0;
        if (W > maxW) { maxW = W; maxWset = s; }
        vol += tonnage(s, kind); maxR = Math.max(maxR, R); totR += R; maxT = Math.max(maxT, T); maxD = Math.max(maxD, Dd);
        if (kind === 'cardio' && Dd > 0 && T > 0) { const p = T / 60 / Dd; pace = pace ? Math.min(pace, p) : p; }
        topE = Math.max(topE, e1rm(W, R));
      });
      for (const k in topK) {
        if (had && topK[k].v > (b.v[k] || 0) + 1e-9) {
          marks.add(xi + ':' + topK[k].si); n++;
          prEvents.push({ wid:w.id, start:w.start, ex:x.ex, set:x.sets[topK[k].si], k, v:topK[k].v });
        }
        if (topK[k].v > (b.v[k] || 0)) { b.v[k] = topK[k].v; b.at[k] = { start:w.start, set:x.sets[topK[k].si] }; }
      }
      if (maxW > b.maxW) { b.maxW = maxW; b.maxWat = { start:w.start, set:maxWset }; }
      if (vol > b.vol) { b.vol = vol; b.volAt = w.start; }
      b.sets += ws.length;
      (hist[x.ex] || (hist[x.ex] = [])).push({ wid:w.id, start:w.start, all, topE, maxW, vol, maxR, totR, maxT, maxD, pace });
    });
    prSets[w.id] = marks; prCount[w.id] = n;
  }
  return { hist, best, prSets, prCount, prEvents: prEvents.reverse(), usage };
}
function lastEntry(exId, wid, before) {
  const h = D.hist[exId]; if (!h) return null;
  for (let i = h.length - 1; i >= 0; i--) { if (h[i].wid !== wid && h[i].start < (before ?? Infinity)) return h[i]; }
  return null;
}
function livePRs(w) {
  const marks = new Set();
  if (!w || S.editing === w) return marks;
  w.exercises.forEach((x, xi) => {
    const kind = exById(x.ex).kind, h = D.hist[x.ex];
    if (!h || !h.length) return;
    const bv = (D.best[x.ex] || { v:{} }).v, topK = {};
    x.sets.forEach((s, si) => { if (!working(s, kind)) return; const [k, v] = score(s, kind); if (v > 0 && (!topK[k] || v > topK[k].v)) topK[k] = { v, si }; });
    for (const k in topK) if (topK[k].v > (bv[k] || 0) + 1e-9) marks.add(xi + ':' + topK[k].si);
  });
  return marks;
}
function prevSet(last, x, si) { // the same set of the last session: n-th warm-up ↔ n-th warm-up, n-th working ↔ n-th working
  if (!last) return null;
  const s = x.sets[si], warm = !!(s && s.warm), k = x.sets.slice(0, si).filter(q => !!q.warm === warm).length;
  return last.all.filter(p => !!p.warm === warm)[k] || null;
}
function ghost(w, x, si, kind) {
  const p = prevSet(lastEntry(x.ex, w.id, w.start), x, si);
  if (p) return { w:num(p.w), r:num(p.r), t:num(p.t), d:num(p.d) };
  const o = {}; const prev = x.sets[si - 1];
  if (prev && !prev.warm) Object.assign(o, { w:num(prev.w), r:num(prev.r), t:num(prev.t), d:num(prev.d) });
  if (x.target != null) { if (kind === 'time') o.t = o.t ?? num(x.target); else if (kind !== 'cardio') o.r = o.r ?? num(x.target); }
  return o;
}
function weekStreak(list = S.workouts) {
  const weeks = new Set(list.map(w => weekStart(w.start)));
  let ws = weekStart(Date.now()); if (!weeks.has(ws)) ws = addDays(ws, -7);
  let n = 0; while (weeks.has(ws)) { n++; ws = addDays(ws, -7); }
  return n;
}

/* ================= gamification: ranks, weekly quests, goal streaks, achievements ================= */
const RANKS = ['Новичок','Любитель','III юношеский','II юношеский','I юношеский','III разряд','II разряд','I разряд','КМС','Мастер спорта','МСМК','ЗМС','Чемпион города','Чемпион страны','Чемпион Европы','Чемпион мира','Рекордсмен','Легенда спорта','Титан','Олимпиец'];
const RANK_COL = ['#8E9399','#A9AEB5','#B8743A','#C4823F','#D09048','#8C99A6','#A9B5C1','#C5CFD9','#2FBF7A','#E0A800','#F2C230','#FFD23F','#FF8A70','#FF6B6B','#F2476E','#D93670','#A88BFF','#8E6BFF','#3EA8F2','#2ED3CC'];
const rankIdx = k => Math.floor((k - 1) / 5);
const rankName = k => rankIdx(k) < RANKS.length ? RANKS[rankIdx(k)] : 'Бессмертный ' + (rankIdx(k) - RANKS.length + 1);
const lvlNeed = k => 100 * (k - 1) + 20 * k * (k - 1); // total XP needed to reach level k: about 6 years of steady training to level 100
function rankBadge(k, cls = '') {
  const r = rankIdx(k), c = r < RANK_COL.length ? RANK_COL[r] : '#FFD23F', div = (k - 1) % 5 + 1;
  const dots = [0, 1, 2, 3, 4].map(i => `<circle cx="${12 + i * 4}" cy="34.5" r="1.45" style="fill:${i < div ? '#fff' : 'rgba(0,0,0,.28)'}"/>`).join('');
  return `<svg class="rk${cls ? ' ' + cls : ''}" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 1.5 L37.5 7.5 V22 C37.5 33 29 40.5 20 44.5 C11 40.5 2.5 33 2.5 22 V7.5Z" style="fill:${c}"/><path d="M20 5.5 L33.5 10.2 V22 C33.5 30.6 27 36.6 20 40 C13 36.6 6.5 30.6 6.5 22 V10.2Z" style="fill:rgba(0,0,0,.2)"/>${r >= 20 ? '<path d="M14 4 L20 1 L26 4 L24 7 H16Z" style="fill:#fff;opacity:.8"/>' : ''}<text x="20" y="27" text-anchor="middle" class="rk-n">${k}</text>${dots}${cls.includes('big') ? `<clipPath id="rkc${k}"><path d="M20 1.5 L37.5 7.5 V22 C37.5 33 29 40.5 20 44.5 C11 40.5 2.5 33 2.5 22 V7.5Z"/></clipPath><g clip-path="url(#rkc${k})"><rect class="rk-shine" x="-30" y="-4" width="12" height="54" transform="skewX(-18)"/></g>` : ''}</svg>`;
}
function levelOf(xp) { let k = 1; while (xp >= lvlNeed(k + 1)) k++; const a = lvlNeed(k), b = lvlNeed(k + 1); return { k, title:rankName(k), rank:rankIdx(k), div:(k - 1) % 5 + 1, cur: xp - a, need: b - a, pct: Math.min(100, (xp - a) / (b - a) * 100), xp }; }
const workoutXP = (w, Dx = D) => 40 + Math.min(40, wStats(w).sets * 2) + (Dx.prCount[w.id] || 0) * 15;
function weekCounts(list) { const m = new Map(); list.forEach(w => { const k = weekStart(w.start); m.set(k, (m.get(k) || 0) + 1); }); return m; }
const ctxLocal = () => ({ workouts:S.workouts, profile:S.profile, D, local:true });
const rdFor = sid => S.rd[sid] || (S.rd[sid] = deriveFrom(S.remote[sid] ? S.remote[sid].workouts : []));
const ctxRemote = sid => { const m = S.remote[sid] || {}; return { workouts:m.workouts || [], profile:normP(m.profile), D:rdFor(sid) }; };

/* Weekly quests are derived from the data alone (no stored state), so every phone computes the same ones — for the partner too. */
const QXP = 50, QBONUS = 50, MAIN_MUSCLES = ['chest', 'back', 'legs', 'shoulders', 'arms', 'glutes'];
const inWeek = (list, ws) => { const we = addDays(ws, 7); return list.filter(w => w.start >= ws && w.start < we); };
const workSets = (w, f) => (w.exercises || []).forEach(x => { const e = exById(x.ex); (x.sets || []).forEach(s => { if (!s.warm && valid(s, e.kind)) f(e, s, x); }); });
function questsFor(c, ws, upto) {
  const list = c.workouts, goal = c.profile.goal || 3, wk = inWeek(list, ws).filter(w => upto == null || w.start <= upto);
  const prev = [1, 2, 3, 4].map(i => inWeek(list, addDays(ws, -7 * i))).filter(l => l.length);
  const avg = f => prev.length ? prev.reduce((a, l) => a + f(l), 0) / prev.length : 0;
  const volOf = l => l.reduce((a, w) => a + wStats(w).vol, 0), setsOf = l => l.reduce((a, w) => a + wStats(w).sets, 0);
  const exOf = l => { const u = new Set(); l.forEach(w => workSets(w, (e, s, x) => u.add(x.ex))); return u.size; };
  const step = (v, k) => Math.max(k, Math.round(v / k) * k);
  const q = [{ id:'n', ic:'target', t:`${goal} ${plural(goal, ['тренировка','тренировки','тренировок'])} за неделю`, cur:wk.length, target:goal, fmt:v => nf(v, 0) }];
  const av = avg(volOf);
  if (av > 0) { const tg = step(av * 1.1, 500); q.push({ id:'vol', ic:'up', t:`Тоннаж ${ton(tg)} за неделю`, cur:volOf(wk), target:tg, fmt:v => ton(v) }); }
  else { const tg = step(Math.max(avg(setsOf) * 1.1, 15), 5); q.push({ id:'sets', ic:'up', t:`${tg} рабочих подходов`, cur:setsOf(wk), target:tg, fmt:v => nf(v, 0) }); }
  const hist = list.some(w => w.start < ws), rot = ((Math.round(ws / (7 * DAY)) % 3) + 3) % 3;
  if (hist && rot === 0) {
    const n = c.D.prEvents.filter(p => p.start >= ws && p.start < addDays(ws, 7) && (upto == null || p.start <= upto)).length;
    q.push({ id:'pr', ic:'star', t:'Побить личный рекорд', cur:n, target:1, fmt:v => nf(v, 0) });
  } else if (hist && rot === 2) {
    const ms = {}; MAIN_MUSCLES.forEach(m => { ms[m] = 0; }); prev.flat().forEach(w => workSets(w, e => { if (e.muscle in ms) ms[e.muscle]++; }));
    const m = MAIN_MUSCLES.reduce((a, b) => ms[b] < ms[a] ? b : a);
    let n = 0; wk.forEach(w => workSets(w, e => { if (e.muscle === m) n++; }));
    q.push({ id:'mus', ic:'today', t:`${MUSCLES[m]}: 6 рабочих подходов`, cur:n, target:6, fmt:v => nf(v, 0) });
  } else {
    const tg = Math.max(5, Math.round(avg(exOf) * 1.2) || 5);
    q.push({ id:'var', ic:'repeat', t:`${tg} разных упражнений`, cur:exOf(wk), target:tg, fmt:v => nf(v, 0) });
  }
  q.forEach(x => { x.done = x.cur >= x.target; });
  return q;
}
const QCACHE = new WeakMap();
function questLog(c) {
  const goal = c.profile.goal || 3, hit = QCACHE.get(c.D);
  if (hit && hit.goal === goal && hit.n === c.workouts.length) return hit;
  let xp = 0, done = 0, perfect = 0;
  [...new Set(c.workouts.map(w => weekStart(w.start)))].forEach(ws => {
    const q = questsFor(c, ws), d = q.filter(x => x.done).length;
    done += d; xp += d * QXP; if (d === q.length) { perfect++; xp += QBONUS; }
  });
  const r = { goal, n:c.workouts.length, xp, done, perfect }; QCACHE.set(c.D, r); return r;
}
function goalStreak(c = ctxLocal()) {
  const goal = c.profile.goal || 3, wc = weekCounts(c.workouts), now = weekStart(Date.now());
  const cur = wc.get(now) || 0, curMet = cur >= goal, fr = c.profile.freeze, first = c.workouts.length ? weekStart(c.workouts[c.workouts.length - 1].start) : now;
  let ws = curMet ? now : addDays(now, -7), n = 0;
  while (ws >= first) { if ((wc.get(ws) || 0) >= goal) n++; else if (!weekFrozen(ws, fr)) break; ws = addDays(ws, -7); }
  return { n, curMet, left:Math.max(0, goal - cur), daysLeft:Math.max(1, Math.round((addDays(now, 7) - Date.now()) / DAY)), frozen:weekFrozen(now, fr) };
}
function gameStats(c) { if (c) return gameStats0(c); const g = S.gsC; if (g) return g.v || (g.v = gameStats0(ctxLocal())); return gameStats0(ctxLocal()); }
function gameStats0(c) {
  const goal = c.profile.goal || 3, wc = weekCounts(c.workouts);
  let tonTotal = 0, early = 0, owl = 0, heavy = 0, sets = 0;
  c.workouts.forEach(w => { const st = wStats(w); tonTotal += st.vol; sets += st.sets; const h = new Date(w.start).getHours(); if (h < 9) early++; if (h >= 21) owl++; workSets(w, (e, s) => { if (e.kind === 'wr' && (num(s.w) || 0) >= 100) heavy++; }); });
  const weeks = [...wc.entries()].filter(([, n]) => n >= goal).map(([k]) => k).sort((a, b) => a - b), met = new Set(weeks), fr = c.profile.freeze; let bestStreak = 0, run = 0;
  if (weeks.length) for (let k = weeks[0]; k <= weeks[weeks.length - 1]; k = addDays(k, 7)) { if (met.has(k)) { run++; bestStreak = Math.max(bestStreak, run); } else if (!weekFrozen(k, fr)) run = 0; }
  const coll = collOf(c.profile, c.workouts), own = Object.keys(coll.cnt);
  const mw = id => (c.D.best[id] && c.D.best[id].maxW) || 0, ql = questLog(c);
  const pull = Math.max(0, ...((c.D.hist.pullup || []).map(h => h.maxR || 0)));
  return { n:c.workouts.length, prs:c.D.prEvents.length, tonTotal, early, owl, heavy, sets, bestStreak, goalWeeks:weeks.length, tpls:c.profile.templates.length, bodyN:c.profile.body.length, profiles:profiles().length + Object.keys(S.remote).length,
    bench:mw('bench'), squat:mw('squat'), dead:mw('deadlift'), hip:mw('hip-thrust'), pull, quests:ql.done, perfect:ql.perfect, questXP:ql.xp,
    chests:Math.max(0, coll.opened - coll.old), uniq:coll.uniq, legend:own.some(id => ITEM[id].r === 'l'), epic:own.some(id => ITEM[id].r === 'e'), slotsAll:SLOT_BASE.every(s => own.some(id => ITEM[id].s === s)), slotsAll8:SLOT_ORDER.every(s => own.some(id => ITEM[id].s === s)), gifts:+((c.profile.chest || {}).gift || {}).n || 0, stage:stageOf(c.workouts.length).k, supBest:c.local ? supBest(c.profile) : 0 };
}
const BADGES = [
  ['first','Старт','Первая тренировка в журнале','1', s => s.n >= 1],
  ['w10','Десятка','10 тренировок','10', s => s.n >= 10],
  ['w25','Система','25 тренировок','25', s => s.n >= 25],
  ['w50','Полсотни','50 тренировок','50', s => s.n >= 50],
  ['w100','Сотня','100 тренировок','100', s => s.n >= 100],
  ['w250','Ветеран','250 тренировок','250', s => s.n >= 250],
  ['goal','Цель недели','Выполнить недельную цель','@target', s => s.goalWeeks >= 1],
  ['st3','Серия 3','3 недели подряд с выполненной целью','@flame', s => s.bestStreak >= 3],
  ['st8','Серия 8','8 недель подряд с выполненной целью','8', s => s.bestStreak >= 8],
  ['st26','Полгода','26 недель подряд с выполненной целью','26', s => s.bestStreak >= 26],
  ['q1','Задание','Выполнить первое задание недели','@check', s => s.quests >= 1],
  ['q3','Идеальная неделя','Все три задания за одну неделю','3/3', s => s.perfect >= 1],
  ['q25','25 заданий','Выполнить 25 заданий недели','25', s => s.quests >= 25],
  ['pr1','Первый рекорд','Побить свой прошлый результат','@star', s => s.prs >= 1],
  ['pr10','10 рекордов','10 личных рекордов','PR', s => s.prs >= 10],
  ['pr50','50 рекордов','50 личных рекордов','@trophy', s => s.prs >= 50],
  ['bench60','Жим 60','Жим штанги лёжа 60 кг','60', s => s.bench >= 60],
  ['bench100','Жим 100','Жим штанги лёжа 100 кг','100', s => s.bench >= 100],
  ['squat100','Присед 100','Приседания со штангой 100 кг','100', s => s.squat >= 100],
  ['dead140','Тяга 140','Становая тяга 140 кг','140', s => s.dead >= 140],
  ['hip100','Мост 100','Ягодичный мост со штангой 100 кг','100', s => s.hip >= 100],
  ['pull10','10 подтягиваний','10 подтягиваний за подход','10×', s => s.pull >= 10],
  ['heavy','Сотня на грифе','Рабочий подход с весом от 100 кг','кг', s => s.heavy >= 1],
  ['t1','Тонна','1 тонна за всё время','1т', s => s.tonTotal >= 1000],
  ['t10','10 тонн','10 тонн за всё время','10т', s => s.tonTotal >= 10000],
  ['t100','100 тонн','100 тонн за всё время','100т', s => s.tonTotal >= 100000],
  ['t1000','1000 тонн','1000 тонн за всё время','1000т', s => s.tonTotal >= 1000000],
  ['early','Ранний старт','Тренировка до 9 утра','@sun', s => s.early >= 1],
  ['owl','Поздняя смена','Тренировка после 21:00','@moon', s => s.owl >= 1],
  ['tpl','Своя программа','Создать программу','П', s => s.tpls >= 1],
  ['body','Контроль','5 записей веса тела','5', s => s.bodyN >= 5],
  ['pair','Команда','Подключить партнёра или второй профиль','@users', s => s.profiles >= 2],
  ['chest1','Первый сундук','Открыть сундук после тренировки','@chest', s => s.chests >= 1],
  ['coll30','Коллекционер','Собрать 30 разных вещей','30', s => s.uniq >= 30],
  ['legend','Легенда найдена','Найти легендарную вещь','@spark', s => s.legend],
  ['athlete','Атлет','Напарник дорос до стадии «Атлет»','@up', s => s.stage >= 3],
  ['wardrobe','Полный гардероб','Вещь для каждого слота: голова, глаза, шея, рука и фон','@shirt', s => s.slotsAll],
  ['sup7','Режим','7 дней подряд все добавки по плану','@pill', s => s.supBest >= 7],
  ['sup30','Железная дисциплина','30 дней подряд все добавки по плану','30д', s => s.supBest >= 30],
  ['epic1','Эпично','Найти эпическую вещь','@spark', s => s.epic],
  ['coll75','Большой гардероб','Собрать 75 разных вещей','75', s => s.uniq >= 75],
  ['collAll','Полная коллекция','Собрать все вещи до одной','@trophy', s => s.uniq >= ITEMS.length],
  ['fashion','Модник','Вещь для каждого из 8 слотов: со спиной, спутником и аурой','@shirt', s => s.slotsAll8],
  ['mythic','Мифический напарник','Напарник дорос до стадии «Мифический»','@star', s => s.stage >= 5],
  ['gift7','Неделя подарков','Забрать 7 подарков дня','@gift', s => s.gifts >= 7],
];
function unlockedBadges(st = gameStats()) { return BADGES.filter(b => b[4](st)).map(b => b[0]); }
function totalXP(st = gameStats(), c = ctxLocal()) { return c.workouts.reduce((a, w) => a + workoutXP(w, c.D), 0) + st.goalWeeks * 60 + unlockedBadges(st).length * 30 + st.questXP + (c.local ? supXP(c.profile) + habXP(c.profile) : Math.max(0, Math.min(1e6, +c.profile.sx || 0))); }
function medalHTML(b, i, unlocked, isNew, row) {
  const g = b[3].startsWith('@') ? icon(b[3].slice(1)) : esc(b[3]);
  const circ = `<span class="medal-c">${unlocked ? g : (b[3].startsWith('@') ? icon(b[3].slice(1)) : esc(b[3]))}</span>`;
  if (row) return medalRow(b, unlocked, null, isNew);
  return `<button class="medal${unlocked ? '' : ' locked'}${isNew ? ' new' : ''}" style="--i:${i}" data-act="awards" aria-label="${esc(b[1])}${unlocked ? '' : ', ещё не получено'}">${circ}<span>${esc(b[1])}</span></button>`;
}
function moodNow() {
  const ws = weekStart(Date.now()), n = S.workouts.filter(w => w.start >= ws).length, goal = S.profile.goal || 3;
  let mood = mateMood(S.workouts, goal, false, S.profile.freeze);
  const sd = S.profile.supps.length ? supDay(S.profile, startOfDay(Date.now())) : null;
  if (mood === 'calm' && sd && sd.full && satietyOf(S.workouts, S.profile.freeze).v >= 60) mood = 'happy';
  return { mood, n, goal, sd };
}
function bubbleText(m) {
  const trainedToday = S.workouts.some(w => dayKey(w.start) === dayKey(Date.now()));
  const sd = m.sd, h = new Date(Date.now()).getHours();
  if (sd && sd.due.length && !sd.full && h >= 11 && Math.random() < .5) { const left = sd.due.filter(s => !sd.taken.has(s.id)).map(s => s.name); return `Не забудь: ${left.slice(0, 3).join(', ')}${left.length > 3 ? '…' : ''}.`; }
  if (frozenNow(S.profile.freeze)) return 'Заморозка: отдыхаем без потерь. Выздоравливай!';
  if (!S.workouts.length) return 'Первая тренировка — точка отсчёта. Начнём?';
  if (trainedToday) return pick(['Тренировка засчитана. Теперь восстановление.', 'Готово на сегодня. Сон и белок сделают остальное.', 'Сделано. Мышцы растут на отдыхе.']);
  const buddy = Object.values(S.remote).find(r => (r.workouts || []).some(w => dayKey(w.start) === dayKey(Date.now())) || (r.live && Date.now() - r.live.start < 4 * 3600e3));
  if (buddy) return `${buddy.name || 'Партнёр'} уже тренируется сегодня. Твой ход.`;
  if (m.mood === 'sleepy') { const d = Math.round((Date.now() - S.workouts[0].start) / DAY); return `Перерыв ${d} ${plural(d, ['день','дня','дней'])}. Лёгкая тренировка вернёт ритм.`; }
  if (sd && sd.full && Math.random() < .35) return 'Добавки по плану приняты. Режим держится.';
  if (m.n >= m.goal) return pick(['Цель недели выполнена.', 'Неделя закрыта. Серия продолжается.', 'План выполнен. Можно и сверх плана.']);
  const left = m.goal - m.n;
  return `До цели недели: ${left} ${plural(left, ['тренировка','тренировки','тренировок'])}.`;
}

/* ================= storage ================= */
let dirty = false, dirtyT = null;
function syncCur() { S.store[S.pid] = { profile:S.profile, workouts:S.workouts, active:S.active }; }
let LDIRTY = 0;
function markDirty() { dirty = true; LDIRTY++; clearTimeout(dirtyT); dirtyT = setTimeout(flush, 250); }
function flush() { clearTimeout(dirtyT); dirtyT = null; if (!dirty) return; dirty = false; syncCur(); return KV.set('p:' + S.pid, { profile:S.profile, workouts:S.workouts, active:S.active }).then(ok=>{ if(!ok) toast('Не удалось сохранить на устройстве. Проверьте свободное место и сделайте экспорт.'); return ok; }); }
function saveMeta() { if (S.meta) KV.set('meta', clean(S.meta)); }
function ensureMeta() { if (!S.meta) S.meta = { profiles:[{ id:'main', name:'', color:'red' }], cur:'main', theme:'auto' }; return S.meta; }
function saveProfile() { derive(); markDirty(); schedulePush(); }
function saveActive(now) { markDirty(); if (now) flush(); }
function saveWorkout(w) {
  const c = clean(w); delete c.isNew; c.u = Date.now();
  const i = S.workouts.findIndex(x => x.id === c.id);
  if (i >= 0) S.workouts[i] = normW(c, c.id); else S.workouts.push(normW(c, c.id));
  S.workouts.sort((a, b) => b.start - a.start); derive(); markDirty(); flush(); schedulePush();
}
function deleteWorkout(id) {
  S.workouts = S.workouts.filter(w => w.id !== id);
  if (!S.profile.deleted.includes(id)) S.profile.deleted.push(id);
  if (S.profile.chest && S.profile.chest.op) delete S.profile.chest.op[id];
  S.profile.gear = gearOf(S.profile, collOf(S.profile, S.workouts));
  derive(); markDirty(); schedulePush();
}
function changed() { const w = curW(); if (w && isLive(w)) markDirty(); }
function loadProfileData() {
  const d = S.store[S.pid] || {};
  S.profile = normP(d.profile);
  S.workouts = (d.workouts || []).map(w => normW(w, w.id)).sort((a, b) => b.start - a.start);
  S.active = d.active ? normW(d.active, d.active.id) : null;
  S.loaded = { profile:true, workouts:true, active:true };
  syncCur(); derive(); ensureChest();
}
function switchProfile(pid) {
  flush(); syncCur();
  S.day4=null; S.period4=null; S.pid = pid; ensureMeta().cur = pid; saveMeta();
  S.editing = null; S.rest = { end:0, total:0, alerted:false }; S.prog.ex = null; S.prog.metric = null; S.bubble = null; S.photos = null; S.rirAsk = null;
  if (S.view === 'editor') S.view = 'today';
  loadProfileData(); applyAccent(); buzz(12);
  render(); window.scrollTo(0, 0);
}
async function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) { S.persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } } catch (e) { S.persisted = null; }
}
/* ================= partner sync (secret GitHub gist, one file per person) ================= */
const GH = 'https://api.github.com';
const KUDOS = [['flame','Огонь'],['heart','Сердце'],['star','Звезда']];
const syncCfg = () => (S.meta && S.meta.sync && S.meta.sync.on && S.meta.sync.gist && S.meta.sync.token) ? S.meta.sync : null;
const ghHeaders = (token, json) => Object.assign({ 'Authorization':'Bearer ' + token, 'Accept':'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28' }, json ? { 'Content-Type':'application/json' } : {});
const SY = { busy:false, again:false, pushT:null };
function rebuildCustom() { RCUSTOM = {}; Object.values(S.remote).forEach(m => ((m.profile && m.profile.custom) || []).forEach(e => { if (e && e.id) RCUSTOM[e.id] = e; })); }
function ensureSids() { let ch = false; ensureMeta().profiles.forEach(p => { if (!p.sid) { p.sid = uid() + uid().slice(-4); ch = true; } }); if (ch) saveMeta(); }
function schedulePush() { cloudSoon(); if (!syncCfg()) return; clearTimeout(SY.pushT); SY.pushT = setTimeout(() => syncNow(), 2500); }
/* Each install has its own device id. It lets a phone notice that another phone writes into the same member file —
   that happens when a partner picked «это я» instead of «я новый участник», and then neither sees the other. */
const devId = () => { const m = ensureMeta(); if (!m.dev) { m.dev = uid() + uid().slice(-4); saveMeta(); } return m.dev; };
const lc = s => String(s || '').trim().toLowerCase();
const writerKey = m => m.dev ? 'd:' + m.dev : 'n:' + lc(m.name);
function writtenByOther(p, m) {
  const trust = (S.meta.sync && S.meta.sync.trust) || [];
  if (m.dev) return m.dev !== devId() && !trust.includes('d:' + m.dev);
  const a = lc(m.name), b = lc(p.name); // files from older app versions have no device id — compare names
  return !!a && !!b && a !== b && !trust.includes('n:' + a);
}
function writtenByMe(p, m) { return m.dev ? m.dev === devId() : lc(m.name) === lc(p && p.name); }
function payload(pid) {
  const p = profiles().find(x => x.id === pid) || {};
  const d = pid === S.pid ? { profile:S.profile, workouts:S.workouts, active:S.active } : (S.store[pid] || {});
  const prof = normP(d.profile), share = shareBodyOn();
  return { v:1, id:p.sid, acc:(accOf(pid) || {}).uid, dev:devId(), name:p.name || '', color:p.color || 'red', char:charOf(p),
    profile:{ goal:prof.goal, custom:prof.custom, body: share ? prof.body : [], meas: share ? prof.meas : [], gear:prof.gear, freeze:prof.freeze.slice(-24),
      chest: prof.chest ? { v:1, at:prof.chest.at, st:prof.chest.st, op:prof.chest.op, buy:prof.chest.buy, old:prof.chest.old || 0, rk:prof.chest.rk, gift:prof.chest.gift } : undefined, sx:supShared(prof) + habShared(prof) },
    workouts:(d.workouts || []).map(w => clean(w)), deleted:prof.deleted.slice(-800), kudos:prof.kudos,
    live: d.active ? { start:d.active.start, title:d.active.title || '' } : null };
}
function validMember(m) {
  if (!m || typeof m !== 'object' || !m.id) return null;
  m.workouts = Array.isArray(m.workouts) ? m.workouts.filter(w => w && w.id && Number.isFinite(w.start) && Array.isArray(w.exercises)).map(w => normW(w, String(w.id))).sort((a, b) => b.start - a.start) : [];
  m.profile = m.profile && typeof m.profile === 'object' && !Array.isArray(m.profile) ? m.profile : {};
  { const pf = m.profile;
    if (!pf.gear || typeof pf.gear !== 'object' || Array.isArray(pf.gear)) pf.gear = {};
    if (!Array.isArray(pf.body)) pf.body = []; if (!Array.isArray(pf.meas)) pf.meas = [];
    pf.freeze = Array.isArray(pf.freeze) ? pf.freeze.filter(f => f && Number.isFinite(f.from) && Number.isFinite(f.to)).slice(-24) : [];
    if (!pf.chest || typeof pf.chest !== 'object' || !pf.chest.op || typeof pf.chest.op !== 'object' || Array.isArray(pf.chest.op)) delete pf.chest;
    else { if (!Array.isArray(pf.chest.st)) pf.chest.st = []; pf.chest.st = pf.chest.st.filter(x => typeof x === 'string'); pf.chest.buy = Array.isArray(pf.chest.buy) ? pf.chest.buy.filter(b => b && typeof b.id === 'string' && Number.isFinite(b.at)) : []; }
    pf.sx = Number.isFinite(pf.sx) ? Math.max(0, pf.sx) : 0; delete pf.supps; delete pf.slog; delete pf.sfull; delete pf.habits; delete pf.hlog; delete pf.hfull; }
  m.kudos = m.kudos && typeof m.kudos === 'object' ? m.kudos : {};
  m.deleted = Array.isArray(m.deleted) ? m.deleted : [];
  if (!COLORS[m.color]) m.color = 'blue';
  if (!CHARS[m.char]) m.char = 'cat';
  return m;
}
async function readMembers(files) {
  const out = {};
  for (const [name, f] of Object.entries(files || {})) {
    if (!/^m-.+\.json$/.test(name)) continue;
    try {
      let txt = f.content;
      if (f.truncated || txt == null) txt = await (await fetch(f.raw_url, { cache:'no-store' })).text();
      const m = validMember(JSON.parse(txt)); if (m) out[m.id] = m;
    } catch (e) { /* skip broken file */ }
  }
  return out;
}
/* ---- chat: each person appends only to their own file c-<sid>.json, so two phones never overwrite each other ---- */
async function readChats(files) {
  const out = {};
  for (const [name, f] of Object.entries(files || {})) {
    const mm = name.match(/^c-(.+)\.json$/); if (!mm) continue;
    try {
      let txt = f.content;
      if (f.truncated || txt == null) txt = await (await fetch(f.raw_url, { cache:'no-store' })).text();
      const j = JSON.parse(txt), sid = mm[1];
      out[sid] = (Array.isArray(j.msgs) ? j.msgs : []).filter(x => x && x.id && Number.isFinite(x.t) && typeof x.x === 'string').map(x => ({ id:String(x.id), t:x.t, x:x.x.slice(0, 2000), a:sid, d:x.d }));
    } catch (e) { /* skip broken file */ }
  }
  return out;
}
const myChat = sid => S.chatMine[sid] || (S.chatMine[sid] = []);
function mergeChats(chats) {
  const mySids = new Set(profiles().map(p => p.sid).filter(Boolean)), all = [];
  let mineChanged = false;
  for (const [sid, list] of Object.entries(chats)) {
    if (mySids.has(sid)) {
      const mine = myChat(sid), byId = new Map(mine.map(x => [x.id, x]));
      list.forEach(x => { const l = byId.get(x.id); if (!l) { mine.push({ id:x.id, t:x.t, x:x.x, d:x.d, ok:true }); mineChanged = true; } else if (!l.ok) { l.ok = true; mineChanged = true; } });
      mine.sort((a, b) => a.t - b.t);
    } else all.push(...list);
  }
  const known = new Set(S.chatAll.map(x => x.id)), seen = ensureMeta().chatSeen || 0;
  const fresh = all.filter(x => !known.has(x.id) && x.t > seen).sort((a, b) => a.t - b.t);
  S.chatAll = all.sort((a, b) => a.t - b.t).slice(-600); KV.set('chat-all', S.chatAll);
  if (mineChanged) KV.set('chat-mine', S.chatMine);
  return fresh;
}
function chatList() {
  const seen = new Set(), out = [];
  const add = x => { if (!seen.has(x.id)) { seen.add(x.id); out.push(x); } };
  profiles().forEach(p => { if (p.sid) myChat(p.sid).forEach(x => add({ ...x, a:p.sid, me:p.id === S.pid, pending:!x.ok })); });
  S.chatAll.forEach(add);
  return out.sort((a, b) => a.t - b.t);
}
const chatUnread = () => { const s = (S.meta && S.meta.chatSeen) || 0; return S.chatAll.filter(x => x.t > s).length; };
function markChatSeen() {
  const last = S.chatAll.length ? S.chatAll[S.chatAll.length - 1].t : 0, m = ensureMeta();
  if (last > (m.chatSeen || 0)) { m.chatSeen = last; saveMeta(); }
}
function notifyChat(fresh) {
  if (!fresh.length) return;
  if (S.view === 'chat' && document.visibilityState === 'visible') {
    const nearBottom = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 160;
    if (nearBottom) S.chatScroll = true; buzz(8); return;
  }
  const x = fresh[fresh.length - 1];
  toast(`${chatName(x.a)}: ${x.x.length > 70 ? x.x.slice(0, 70) + '…' : x.x}`, '', { label:'Открыть', act:'openChat' }); buzz([10, 40, 10]);
}
function chatName(sid) { const lp = profiles().find(p => p.sid === sid); if (lp) return pname(lp); const m = S.remote[sid]; return (m && m.name) || 'Партнёр'; }
function chatWho(sid) { const lp = profiles().find(p => p.sid === sid); if (lp) return { char:charOf(lp), color:pcolor(lp) }; const m = S.remote[sid]; return { char:charOf(m), color:m ? pcolor(m) : null }; }
function viewChat() {
  const names = Object.values(S.remote).map(m => m.name || 'Партнёр');
  const head = headHTML('Чат', names.length ? 'С вами: ' + esc(names.join(', ')) : 'Переписка с партнёром');
  if (!ready()) return head + loadingHTML();
  if (!syncCfg() && !cloudPartnersN()) return `${head}<div class="empty"><h3>Чат появится после подключения партнёра</h3><p>Подключите партнёра — и переписывайтесь прямо в «Подходе», рядом с тренировками.</p><button class="btn btn-primary" data-act="pairConnect">${icon('users')} Подключить</button></div>`;
  const list = chatList(); if (document.visibilityState === 'visible') markChatSeen();
  let day = '', html = '';
  list.forEach(x => {
    const dk = dayKey(x.t);
    if (dk !== day) { day = dk; const rd = relDays(x.t); html += `<p class="c-day" data-key="cd-${dk}">${rd === 'сегодня' ? 'Сегодня' : rd === 'вчера' ? 'Вчера' : dayMonth(x.t)}</p>`; }
    const who = chatWho(x.a);
    html += `<div class="msg${x.me ? ' me' : ''}${x.pending ? ' pending' : ''}" data-key="msg-${esc(x.id)}">${x.me ? '' : charSVG(who.char, 'calm', { color:who.color, still:true })}<div class="msg-b">${x.me ? '' : `<span class="msg-n">${esc(chatName(x.a))}</span>`}${esc(x.x)}<span class="msg-t">${hm(x.t)}${x.pending ? ' · отправляется' : ''}</span></div></div>`;
  });
  return `${head}<div class="chat" id="chat-list">${html || `<div class="empty"><h3>Пока тихо</h3><p>Напишите первое сообщение — партнёр увидит его в течение минуты.</p></div>`}</div>
    <div class="composer"><textarea id="chat-in" data-in="chatText" rows="1" placeholder="Сообщение" aria-label="Сообщение" enterkeyhint="send" maxlength="1000">${esc(S.chatDraft)}</textarea><button class="btn btn-primary" data-act="chatSend" aria-label="Отправить">${icon('send')}</button></div>`;
}
function mergeMember(pid, rem) {
  const d = S.store[pid] || (S.store[pid] = {});
  const prof = normP(d.profile);
  const del = new Set([...prof.deleted, ...rem.deleted]);
  const map = new Map((d.workouts || []).map(w => [w.id, w]));
  let changed = false;
  const rc = rem.profile && rem.profile.chest, fresh = [];
  (rem.workouts || []).forEach(w => { if (del.has(w.id)) return; const l = map.get(w.id); if (!l || (w.u || 0) > (l.u || 0)) { if (!l) fresh.push(w.id); map.set(w.id, normW(w, w.id)); changed = true; } });
  if (prof.chest) { // the same person on another phone: unite opened chests and purchases
    const lc = prof.chest;
    if (rc) {
      Object.entries(rc.op || {}).forEach(([k, v]) => { if (!lc.op[k] && ITEM[v]) { lc.op[k] = v; changed = true; } });
      (rc.buy || []).forEach(b => { if (ITEM[b.id] && !lc.buy.some(x => x.at === b.at && x.id === b.id)) { lc.buy.push({ id:b.id, at:b.at, c:+b.c || 0 }); changed = true; } });
      if (Number.isFinite(rc.rk) && !(lc.rk >= rc.rk)) { lc.rk = rc.rk; changed = true; }
      if (rc.gift && +rc.gift.n > (+(lc.gift || {}).n || 0)) { lc.gift = { d:String(rc.gift.d || ''), n:+rc.gift.n, s:+rc.gift.s || 0 }; changed = true; }
      if (rc.at && Array.isArray(rc.st) && (!lc.at || rc.at < lc.at)) { lc.st = rc.st.slice(0, 12); lc.at = rc.at; lc.old = Math.max(+lc.old || 0, +rc.old || 0); changed = true; }
    } else if (fresh.length) { lc.imp = [...new Set([...(lc.imp || []), ...fresh])]; changed = true; } // an older app version: no chest avalanche
  }
  ((rem.profile && rem.profile.freeze) || []).forEach(f => { if (!prof.freeze.some(x => x.from === f.from)) { prof.freeze.push({ from:f.from, to:f.to }); changed = true; } });
  del.forEach(id => { if (map.has(id)) { map.delete(id); changed = true; } });
  const before = JSON.stringify(prof.kudos);
  prof.kudos = Object.assign({}, rem.kudos || {}, prof.kudos);
  if (JSON.stringify(prof.kudos) !== before) changed = true;
  if (prof.deleted.length !== del.size) { prof.deleted = [...del]; changed = true; }
  ((rem.profile && rem.profile.custom) || []).forEach(e => { if (e && e.id && !prof.custom.some(c => c.id === e.id)) { prof.custom.push(e); changed = true; } });
  d.profile = prof; d.workouts = [...map.values()].sort((a, b) => b.start - a.start);
  return changed;
}
function setSync(status, msg = '') { S.sync.status = status; S.sync.msg = msg; }
async function syncNow(force) {
  const c = syncCfg(); if (!c) return;
  if (SY.busy) { SY.again = true; return; }
  if (navigator.onLine === false) { setSync('offline'); render(); return; }
  SY.busy = true; setSync('syncing');
  const hashes = ensureMeta().syncHash || (S.meta.syncHash = {}), prevHashes = { ...hashes };
  try {
    flush(); syncCur(); ensureSids();
    const h = ghHeaders(c.token); if (S.sync.etag && !force) h['If-None-Match'] = S.sync.etag;
    const r = await fetch(`${GH}/gists/${c.gist}`, { headers:h, cache:'no-store' });
    if (r.status === 401) throw { code:'auth' };
    if (r.status === 404) throw { code:'gone' };
    let files = null, chats = null;
    if (r.status === 200) { S.sync.etag = r.headers.get('ETag'); const j = await r.json(); files = await readMembers(j.files); chats = await readChats(j.files); }
    else if (r.status !== 304) throw { code:'http', status:r.status };
    const out = {};
    if (files) {
      const mine = new Map(profiles().filter(p => p.sid).map(p => [p.sid, p]));
      const left = c.left || [], keepLeft = [];
      const rem = {}, found = {}; let localChanged = false;
      for (const [sid, m] of Object.entries(files)) {
        const p = mine.get(sid);
        if (p) {
          // another phone writes into this member: don't mix its workouts into ours, show a warning instead
          if (writtenByOther(p, m)) { found[p.id] = { name:m.name || '', key:writerKey(m), at:m.updated || Date.now() }; continue; }
          if (mergeMember(p.id, m)) { localChanged = true; KV.set('p:' + p.id, S.store[p.id]); }
        } else if (left.includes(sid) && profiles().some(q => writtenByMe(q, m))) {
          out[`m-${sid}.json`] = null; keepLeft.push(sid); // our own stale file from before «Разделить» — remove it
        } else rem[sid] = m;
      }
      c.left = keepLeft.length ? keepLeft : undefined;
      const prev = c.clash || {}, next = {};
      for (const p of profiles()) {
        if (!p.sid) continue;
        const x = found[p.id] || prev[p.id];
        if (!x || !files[p.sid]) continue; // the other phone deleted the shared file — conflict is over
        const moved = Object.values(rem).some(m => writerKey(m) === x.key || (x.name && lc(m.name) === lc(x.name)));
        if (found[p.id] || (!moved && Date.now() - x.at < 7 * DAY)) next[p.id] = x;
      }
      c.clash = Object.keys(next).length ? next : undefined;
      S.remote = Object.assign(rem, S.cremote || {}); S.rd = {}; rebuildCustom(); KV.set('remote', S.remote);
      S.sync.files = new Set(Object.keys(files));
      if (localChanged) loadProfileData();
    }
    if (chats) { S.sync.cfiles = new Set(Object.keys(chats)); notifyChat(mergeChats(chats)); }
    for (const p of profiles()) {
      if (!p.sid) continue;
      const list = myChat(p.sid); if (!list.length) continue;
      const body = JSON.stringify({ v:1, id:p.sid, msgs:list.slice(-300).map(x => ({ id:x.id, t:x.t, x:x.x, d:x.d })) }), hh = hash(body);
      const missing = S.sync.cfiles && !S.sync.cfiles.has(p.sid);
      if (hh !== hashes['c:' + p.id] || missing) { out[`c-${p.sid}.json`] = { content:body }; hashes['c:' + p.id] = hh; }
    }
    for (const p of profiles()) {
      if (!p.sid) continue;
      const pl = payload(p.id), hh = hash(JSON.stringify(pl));
      const missing = S.sync.files && !S.sync.files.has(p.sid);
      if (hh !== hashes[p.id] || missing) { pl.updated = Date.now(); out[`m-${p.sid}.json`] = { content:JSON.stringify(pl) }; hashes[p.id] = hh; }
    }
    if (Object.keys(out).length) {
      const pr = await fetch(`${GH}/gists/${c.gist}`, { method:'PATCH', headers:ghHeaders(c.token, true), body:JSON.stringify({ files:out }) });
      if (pr.status === 401) throw { code:'auth' };
      if (!pr.ok) throw { code:'http', status:pr.status };
      S.sync.etag = null; if (!S.sync.files) S.sync.files = new Set();
      profiles().forEach(p => p.sid && S.sync.files.add(p.sid));
      if (!S.sync.cfiles) S.sync.cfiles = new Set();
      Object.keys(out).forEach(k => { const mm = k.match(/^c-(.+)\.json$/); if (mm && out[k]) S.sync.cfiles.add(mm[1]); });
      let ch = false; profiles().forEach(p => p.sid && myChat(p.sid).forEach(x => { if (!x.ok) { x.ok = true; ch = true; } })); if (ch) KV.set('chat-mine', S.chatMine);
    }
    saveMeta(); setSync('ok'); S.sync.last = Date.now();
    notifyRemote();
  } catch (e) {
    S.meta.syncHash = prevHashes; S.sync.etag = null;
    if (e && e.code === 'auth') setSync('error', 'Ключ доступа не работает: его удалили или у него истёк срок. Создайте новый и подключитесь заново.');
    else if (e && e.code === 'gone') setSync('error', 'Общее пространство не найдено — возможно, его удалили на GitHub.');
    else if (e && e.code === 'http') setSync('error', `GitHub ответил ошибкой ${e.status}. Попробуем ещё раз позже.`);
    else setSync('offline');
  } finally {
    SY.busy = false; render();
    if (SY.again) { SY.again = false; setTimeout(() => syncNow(), 600); }
  }
}
function notifyRemote() {
  const meta = ensureMeta(), seen = meta.seenRemote || (meta.seenRemote = {});
  const firstK = !meta.seenKudos; const seenK = new Set(meta.seenKudos || []); const mySid = curProf().sid; let ch = firstK;
  Object.values(S.remote).forEach(m => {
    const newest = m.workouts.length ? m.workouts[0].start : 0;
    if (seen[m.id] == null) { seen[m.id] = newest; ch = true; }
    else if (newest > seen[m.id]) { const w = m.workouts[0], pr = rdFor(m.id).prCount[w.id] || 0; toast(`${m.name || 'Партнёр'}: новая тренировка «${w.title || 'Тренировка'}»${pr ? ` · ${pr} PR` : ''}`, pr ? 'pr' : ''); seen[m.id] = newest; ch = true; }
    if (mySid) Object.entries(m.kudos || {}).forEach(([key, type]) => {
      if (!key.startsWith(mySid + '/')) return; const id = m.id + '|' + key + '|' + type; if (seenK.has(id)) return;
      seenK.add(id); ch = true; const w = S.workouts.find(x => x.id === key.split('/')[1]); const kn = (KUDOS.find(k => k[0] === type) || ['', 'Реакция'])[1];
      if (w && !firstK) setTimeout(() => toast(`${m.name || 'Партнёр'}: «${kn}» за тренировку «${w.title || 'Тренировка'}»`), 900);
    });
  });
  if (ch) { meta.seenKudos = [...seenK].slice(-600); saveMeta(); }
}
const inviteCode = () => { const c = syncCfg(); if (!c) return ''; return 'PDH1-' + btoa(JSON.stringify({ g:c.gist, t:c.token })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
function parseCode(s) {
  // the code may arrive inside a forwarded message («Код для общих тренировок…: PDH1-…») — find it anywhere in the text
  try { const mt = String(s).replace(/\s+/g, '').match(/PDH1-([A-Za-z0-9_-]+)/i); if (!mt) return null; const b = mt[1].replace(/-/g, '+').replace(/_/g, '/'); const j = JSON.parse(atob(b + '==='.slice((b.length + 3) % 4))); return j && j.g && j.t ? j : null; } catch (e) { return null; }
}
function clashHTML(where) {
  const cl = syncCfg() && S.meta.sync.clash; if (!cl) return '';
  return Object.entries(cl).map(([pid, x]) => {
    const p = profiles().find(q => q.id === pid); if (!p) return '';
    const other = x.name && lc(x.name) !== lc(p.name) ? ` — там имя «${esc(x.name)}»` : '';
    return `<div class="banner warn"${where ? ` style="margin-top:0;margin-bottom:12px"` : ''}><div class="banner-t">${icon('users')}<span><b>Два телефона в одном профиле.</b> Ещё один телефон${other} записывает тренировки в профиль «${esc(pname(p))}», поэтому вы не видите друг друга. Если это ваш партнёр, нажмите «Разделить» на любом из двух телефонов.</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="syncSplit" data-id="${esc(pid)}">Разделить</button><button class="btn btn-sm btn-ghost" data-act="syncTrust" data-id="${esc(pid)}">Это тоже я</button></div></div>`;
  }).join('');
}
function kudosFor(wid) { const sid = curProf().sid; if (!sid) return []; const out = []; Object.values(S.remote).forEach(m => { const t = m.kudos && m.kudos[sid + '/' + wid]; if (t) out.push({ m, t }); }); return out; }
const agoText = ms => { const s = (Date.now() - ms) / 1000; if (s < 60) return 'только что'; if (s < 3600) return `${Math.floor(s / 60)} мин назад`; if (s < 86400) return `в ${hm(ms)}`; return relDays(ms); };
function syncStatusText() {
  const st = S.sync.status;
  if (st === 'syncing') return 'Синхронизация…';
  if (st === 'offline') return 'Нет связи — обновится, когда появится интернет.';
  if (st === 'error') return S.sync.msg;
  return S.sync.last ? `Подключено · обновлено ${agoText(S.sync.last)}` : 'Подключено';
}

async function boot() {
  buildNav(); applyTheme(); render();
  await KV.open();
  // independent reads go to the database together (they used to be awaited one after another)
  const [meta, remote, chatMine, chatAll, errlog] = await Promise.all([KV.get('meta'), KV.get('remote'), KV.get('chat-mine'), KV.get('chat-all'), KV.get('errlog')]);
  S.meta = meta; if (S.meta && S.meta.chatSeen == null) S.meta.chatSeen = Date.now();
  if(S.meta) for(const [pid,a] of Object.entries(accs())) if(verOk(a)) (S.meta.owners4??={})[pid]??=a.uid;
  S.remote = remote || {}; Object.values(S.remote).forEach(validMember); rebuildCustom();
  S.cremote = Object.fromEntries(Object.entries(S.remote).filter(([, m]) => m && m.cloud));
  S.chatMine = chatMine || {}; S.chatAll = chatAll || [];
  const ids = profiles().map(p => p.id), pd = await Promise.all(ids.map(id => KV.get('p:' + id)));
  ids.forEach((id, i) => { S.store[id] = pd[i] || {}; });
  S.pid = (S.meta && S.meta.cur && ids.includes(S.meta.cur)) ? S.meta.cur : 'main';
  S.mode = 'local'; S.metaLoaded = true;
  loadProfileData(); applyAccent(); applyTheme();
  ERRLOG.push(...((errlog || []).slice(-30)));
  render(); // the data is on screen now; the daily safety copy below no longer holds the first paint back
  await snapDaily();
  try { if (navigator.storage && navigator.storage.persisted) S.persisted = await navigator.storage.persisted(); } catch (e) { S.persisted = null; }
  if (isStandalone() && !S.persisted) requestPersist();
  if (syncCfg()) setSync('ok');
  if (S.sheets.length) render(); // the screen was drawn above already; only an open sheet could show the flags set since then
  registerSW();
  if (syncCfg()) syncNow(true);
  joinFromHash(); await googleFinish(); await authLink(); await verifyBoot();
  if (cloudOn()) cloudSync({ links:true });
}
window.addEventListener('online', () => { syncNow(); cloudSync(); });
setInterval(() => { if (document.visibilityState === 'visible') { syncNow(); cloudSync(); } }, 90000);
setInterval(() => { if (S.view === 'chat' && document.visibilityState === 'visible') { syncNow(); cloudSync(); } }, 15000);

/* ================= PWA: service worker, install ================= */
/* a downloaded update installs itself when it cannot disturb anything: at launch and when the app comes back to the screen, with no workout running */
function autoUpdate() { const w = S.updateReady; if (!w || S.active || (S.sheets.length && !gateSheet())) return; flush(); w.postMessage('skip'); }
function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const watch = w => { if (!w) return; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { S.updateReady = w; toast('Вышло обновление приложения', '', { label:'Обновить', act:'applyUpdate' }); render(); } }); };
    if (reg.waiting && navigator.serviceWorker.controller) { S.updateReady = reg.waiting; render(); autoUpdate(); }
    reg.addEventListener('updatefound', () => watch(reg.installing));
    setInterval(() => { reg.update().catch(() => {}); }, 3600000);
  }).catch(() => {});
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; location.reload(); });
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; render(); });
window.addEventListener('appinstalled', () => { S.installEvt = null; toast('Приложение установлено на телефон'); requestPersist(); render(); });

/* ================= DOM morphing ================= */
const keyOf = n => n.nodeType === 1 ? (n.getAttribute('data-key') || n.id || null) : null;
function syncAttrs(a, b) {
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
}
function morph(a, b) {
  if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  // The viewer owns its canvas dimensions, current frame and controls.
  if (a.dataset?.gym && a.dataset.gym === b.dataset?.gym) return;
  if (a.hasAttribute('data-pullup-clip') && b.hasAttribute('data-pullup-clip')) return;
  syncAttrs(a, b);
  const tag = a.tagName;
  if (tag === 'INPUT') { if (document.activeElement !== a) { const v = b.getAttribute('value') ?? ''; if (a.value !== v) a.value = v; } return; }
  if (tag === 'TEXTAREA') { if (document.activeElement !== a) { const v = b.value; if (a.value !== v) a.value = v; } return; }
  if (a.classList && a.classList.contains('chart') && a.dataset.sig && a.dataset.sig === b.dataset.sig) return;
  if (a.classList && a.classList.contains('mascot') && a.getAttribute('data-mood') === b.getAttribute('data-mood')) return;
  morphChildren(a, b);
  if (tag === 'SELECT') { const sel = b.querySelector('option[selected]'); if (sel && a.value !== sel.value) a.value = sel.value; }
}
function morphChildren(a, b) {
  const keyed = new Map();
  for (const n of a.childNodes) { const k = keyOf(n); if (k) keyed.set(k, n); }
  const bn = [...b.childNodes];
  let i = 0;
  for (const nb of bn) {
    const k = keyOf(nb), cur = a.childNodes[i];
    let m = null;
    if (k && keyed.has(k)) { m = keyed.get(k); if (m.nodeName !== nb.nodeName) m = null; }
    else if (!k && cur && !keyOf(cur) && cur.nodeType === nb.nodeType && cur.nodeName === nb.nodeName) m = cur;
    if (m) { if (k) keyed.delete(k); if (m !== cur) a.insertBefore(m, cur || null); morph(m, nb); }
    else a.insertBefore(nb, cur || null);
    i++;
  }
  while (a.childNodes.length > i) a.removeChild(a.lastChild);
}

/* ================= rest timer, sound, wake lock, confetti ================= */
let actx = null, wakeLock = null;
function unlockAudio() { try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) { /* no audio session API */ } try { if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); } if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function beep() {
  buzz([140, 90, 140]);
  if (!S.profile.sound || !actx) return;
  try {
    const t = actx.currentTime;
    [0, .24].forEach((dt, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(.0001, t + dt); g.gain.exponentialRampToValueAtTime(.3, t + dt + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dt + .2); o.connect(g); g.connect(actx.destination); o.start(t + dt); o.stop(t + dt + .22); });
  } catch (e) { /* audio blocked */ }
}
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { flush(); if (SY.pushT) { clearTimeout(SY.pushT); SY.pushT = null; syncNow(); } if (CL.t) { clearTimeout(CL.t); CL.t = null; cloudSync(); } } else { if (S.active) keepAwake(true); syncNow(); cloudSync({ links:true }); verifyTick(); autoUpdate(); } });
window.addEventListener('pagehide', flush);
function confetti(x, y, n = 70) {
  if (RM) return;
  try {
    const c = document.createElement('canvas'); c.className = 'confetti';
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    c.width = W * dpr; c.height = H * dpr; document.body.appendChild(c);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement);
    const cols = ['--plate-red', '--plate-blue', '--plate-yellow', '--plate-green', '--accent', '--gold-fill'].map(v => cs.getPropertyValue(v).trim() || '#E0283F');
    const P = Array.from({ length:n }, () => { const a = -Math.PI / 2 + (Math.random() - .5) * 1.9, sp = 6 + Math.random() * 8; return { x, y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, w:4 + Math.random() * 5, h:7 + Math.random() * 8, r:Math.random() * 6, vr:(Math.random() - .5) * .4, c:cols[Math.floor(Math.random() * cols.length)], round:Math.random() < .3 }; });
    const t0 = performance.now();
    const f = t => { const k = (t - t0) / 1700; g.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.globalAlpha = Math.max(0, 1 - k * k); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; if (p.round) { g.beginPath(); g.arc(0, 0, p.w / 1.6, 0, Math.PI * 2); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); g.restore(); }); if (k < 1) requestAnimationFrame(f); else c.remove(); };
    requestAnimationFrame(f);
  } catch (e) { /* canvas unavailable */ }
}
function startRest(sec) { const s = sec || S.profile.rest || 90; S.rest = { end:Date.now() + s * 1000, total:s * 1000, alerted:false }; if (s >= 20) sfx('rest'); renderRest(); if (!ringLoop.on) { ringLoop.on = true; requestAnimationFrame(ringLoop); } }
function ringLoop() {
  if (!S.rest.end) { ringLoop.on = false; return; }
  const fg = document.getElementById('ring-fg'); if (fg) fg.setAttribute('stroke-dashoffset', String(Math.max(0, Math.min(100, 100 * (1 - (S.rest.end - Date.now()) / S.rest.total)))));
  requestAnimationFrame(ringLoop);
}
setInterval(() => {
  const now = Date.now();
  if (S.active) $$('[data-tick="elapsed"]').forEach(el => { el.textContent = fmtClock((now - S.active.start) / 1000); });
  if (S.rest.end) {
    const left = Math.max(0, Math.ceil((S.rest.end - now) / 1000));
    const t = document.getElementById('rest-time'); if (t) t.textContent = fmtClock(left);
    if (left > 0 && left <= 3 && S.rest.cd !== left) { S.rest.cd = left; sfx('count'); }
    if (left === 10 && S.rest.total >= 25000 && !S.rest.ten) { S.rest.ten = true; sfx('ten'); }
    if (left === 0 && !S.rest.alerted) { S.rest.alerted = true; beep(); renderRest(); }
    if (S.rest.alerted && now - S.rest.end > 7000) { S.rest = { end:0, total:0, alerted:false }; renderRest(); }
  }
}, 250);

/* ================= sounds: synthesised on the phone, no files, no internet ================= */
const SND_DEF = { on:true, vol:2, train:true, game:true, ui:true };
const sndCfg = () => Object.assign({}, SND_DEF, (S.meta && S.meta.snd) || {});
const SFX_CAT = { tap:'ui', lens:'ui', del:'ui', arm:'ui', tab:'ui', toggle:'ui', close:'ui', send:'ui', set:'train', unset:'train', tick:'train', count:'train', pr:'train', start:'train', finish:'train', level:'train',
  shake:'game', openc:'game', openr:'game', opene:'game', openl:'game', gift:'game', rank:'game', equip:'game', locked:'game', buy:'game', grow:'game', mate:'game', nom:'game', like:'game', sup:'game', supFull:'game' };
const SFXN = { n:0, t:0 };
let sfxOut = null, noiseBuf = null;
function sfxBus() {
  if (!actx) return null;
  if (!sfxOut) {
    const comp = actx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(actx.destination);
    sfxOut = actx.createGain(); sfxOut.connect(comp);
  }
  sfxOut.gain.value = [0, .3, .55, .9][sndCfg().vol] || .55;
  return sfxOut;
}
function tone(o, f, t, d, v, type = 'sine', f2 = null, a = .006) {
  const c = actx, T = c.currentTime + t, os = c.createOscillator(), g = c.createGain();
  os.type = type; os.frequency.setValueAtTime(f, T); if (f2) os.frequency.exponentialRampToValueAtTime(f2, T + a + d);
  g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + a + d);
  os.connect(g); g.connect(o); os.start(T); os.stop(T + a + d + .05);
  return os;
}
function hiss(o, t, d, v, f, f2 = null, q = 1, type = 'bandpass') {
  const c = actx, T = c.currentTime + t;
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, T); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, T + d);
  g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + .004); g.gain.exponentialRampToValueAtTime(.0001, T + d);
  s.connect(fl); fl.connect(g); g.connect(o); s.start(T); s.stop(T + d + .05);
}
const arp = (o, fs, step, d, v, type = 'triangle', t0 = 0) => fs.forEach((f, i) => tone(o, f, t0 + i * step, d, v, type));
/* companion voices: each character sounds different; babies are higher, legends lower */
const VOICE = {
  cat:(o, k) => { const os = tone(o, 620 * k, 0, .38, .22, 'sawtooth'); const T = actx.currentTime; os.frequency.setValueAtTime(620 * k, T); os.frequency.linearRampToValueAtTime(980 * k, T + .1); os.frequency.exponentialRampToValueAtTime(540 * k, T + .38); },
  fox:(o, k) => { tone(o, 1050 * k, 0, .07, .2, 'triangle', 1500 * k); tone(o, 1150 * k, .11, .08, .2, 'triangle', 1650 * k); },
  panda:(o, k) => { tone(o, 330 * k, 0, .12, .3, 'sine', 250 * k); tone(o, 300 * k, .16, .14, .3, 'sine', 230 * k); },
  owl:(o, k) => { tone(o, 440 * k, 0, .18, .28, 'sine', 410 * k, .03); tone(o, 400 * k, .26, .24, .28, 'sine', 360 * k, .03); },
  dog:(o, k) => { tone(o, 260 * k, 0, .12, .3, 'square', 120 * k); hiss(o, 0, .09, .12, 900, null, 1, 'lowpass'); tone(o, 280 * k, .2, .1, .25, 'square', 130 * k); },
  dragon:(o, k) => { const os = tone(o, 170 * k, 0, .45, .26, 'sawtooth', 90 * k, .04), lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = 22; lg.gain.value = 40; lfo.connect(lg); lg.connect(os.frequency); lfo.start(); lfo.stop(actx.currentTime + .55); hiss(o, 0, .4, .06, 500, 250, 1, 'lowpass'); },
  plate:(o, k) => { [523, 1393, 2257, 3011].forEach((f, i) => tone(o, f * k, 0, .7 - i * .12, .14 / (i + 1), 'sine')); hiss(o, 0, .04, .1, 5000, null, 2); },
};
const SFX = {
  tap:o => { tone(o, 1180, 0, .06, .07, 'sine', 960, .004); tone(o, 2360, 0, .03, .02, 'sine', null, .003); hiss(o, 0, .01, .03, 4500, null, 1.2, 'highpass'); },
  // a soft glass «tink»; every tab has its own note of a pentatonic scale, so sliding along the bar plays a little run
  lens:(o, a) => { const f = [659.25, 783.99, 880, 1046.5, 1174.66][(+a || 0) % 5]; tone(o, f, 0, .22, .085, 'sine', null, .004); tone(o, f * 2.005, 0, .11, .03, 'sine', null, .003); tone(o, f * 3.01, 0, .05, .012, 'sine', null, .002); hiss(o, 0, .008, .035, 5200, null, 1.5, 'highpass'); },
  arm:o => tone(o, 1500, 0, .04, .05),
  del:o => { hiss(o, 0, .14, .07, 2600, 500, 1.1); tone(o, 480, 0, .12, .04, 'sine', 260, .004); },
  tab:(o, a) => { if (a != null) return SFX.lens(o, a); tone(o, 1046, 0, .035, .07); hiss(o, 0, .012, .06, 4200, null, 1.5, 'highpass'); },
  toggle:o => { tone(o, 1200, 0, .025, .07); tone(o, 1600, .045, .03, .07); },
  close:o => tone(o, 900, 0, .05, .05, 'sine', 650),
  send:o => hiss(o, 0, .16, .12, 700, 2600, 2),
  set:o => { tone(o, 784, 0, .05, .22, 'triangle'); tone(o, 1175, .055, .08, .22, 'triangle'); },
  unset:o => { tone(o, 1175, 0, .04, .14, 'triangle'); tone(o, 740, .05, .07, .14, 'triangle'); },
  tick:o => tone(o, 620, 0, .03, .14, 'triangle'),
  count:o => tone(o, 880, 0, .09, .3, 'sine'),
  start:o => { hiss(o, 0, .08, .18, 180, null, 1, 'lowpass'); tone(o, 120, 0, .14, .4, 'sine', 60); tone(o, 660, .09, .08, .18, 'square'); tone(o, 990, .17, .14, .18, 'square'); },
  pr:o => { arp(o, [523, 659, 784, 1047], .07, .2, .24); tone(o, 2093, .3, .35, .1); tone(o, 2637, .36, .3, .07); },
  finish:o => { [392, 494, 587].forEach(f => tone(o, f, 0, .7, .14, 'triangle', null, .05)); tone(o, 784, .16, .6, .16, 'triangle', null, .03); tone(o, 1568, .34, .5, .1); },
  level:o => { SFX.finish(o); arp(o, [1047, 1319, 1568, 2093], .08, .3, .16, 'triangle', .5); hiss(o, .5, .6, .05, 6000, null, 1, 'highpass'); },
  shake:o => [0, .22, .45, .67, .9, 1.12].forEach(t => { hiss(o, t, .06, .25, 900, null, 4); tone(o, 170, t, .07, .25, 'sine', 120); }),
  openc:o => { hiss(o, 0, .35, .16, 400, 3000, 1.5); tone(o, 1047, .12, .5, .2); tone(o, 2093, .12, .35, .06); },
  openr:o => { hiss(o, 0, .35, .16, 400, 3500, 1.5); tone(o, 1047, .12, .4, .2); tone(o, 1568, .26, .55, .2); [2637, 3136, 3520].forEach((f, i) => tone(o, f, .4 + i * .06, .18, .06)); },
  opene:o => { hiss(o, 0, .38, .17, 350, 3800, 1.5); arp(o, [880, 1109, 1319], .09, .35, .2, 'triangle', .1); [2217, 2637, 3322].forEach((f, i) => tone(o, f, .42 + i * .07, .22, .06)); tone(o, 1760, .4, .7, .07, 'sine', null, .06); },
  gift:o => { tone(o, 1319, 0, .08, .14, 'triangle'); tone(o, 1760, .08, .12, .14, 'triangle'); tone(o, 2637, .18, .3, .07); },
  rank:o => { SFX.level(o); [523, 784, 1047].forEach(f => tone(o, f, .9, .9, .1, 'triangle', null, .08)); },
  openl:o => { hiss(o, 0, .4, .18, 300, 4000, 1.5); arp(o, [784, 988, 1175, 1568], .09, .35, .2, 'triangle', .1); [1568, 1976, 2349].forEach(f => tone(o, f, .5, 1.1, .08, 'sine', null, .08)); [2637, 3136, 3520, 4186].forEach((f, i) => tone(o, f, .55 + i * .08, .2, .05)); },
  equip:o => { hiss(o, 0, .12, .1, 2500, 6000, 1, 'highpass'); tone(o, 880, .06, .07, .18, 'sine', 1320); },
  locked:o => tone(o, 196, 0, .12, .2, 'triangle', 150),
  buy:o => { tone(o, 1175, 0, .07, .16, 'square'); tone(o, 1760, .08, .28, .16, 'square'); },
  grow:o => { tone(o, 400, 0, .6, .14, 'sine', 1600, .05); arp(o, [523, 659, 784, 1047, 1319], .08, .45, .16, 'triangle', .35); [2093, 2637, 3136].forEach((f, i) => tone(o, f, .8 + i * .07, .25, .06)); },
  nom:o => { tone(o, 520, 0, .07, .25, 'sine', 380); tone(o, 560, .16, .07, .25, 'sine', 400); },
  like:o => { tone(o, 1568, 0, .1, .12); tone(o, 2093, .06, .14, .1); },
  sup:o => { hiss(o, 0, .03, .1, 5000, null, 2, 'highpass'); hiss(o, .05, .03, .08, 5500, null, 2, 'highpass'); tone(o, 1480, .02, .05, .1); },
  supFull:o => { SFX.sup(o); tone(o, 1319, .12, .35, .15); tone(o, 1760, .22, .45, .15); },
  mate:o => { const p = curProf(), k = charOf(p), st = stageOf(S.workouts.length).k; (VOICE[k] || VOICE.cat)(o, [1.35, 1.15, 1, .95, .9][st] || 1); },
};
function sfx(name, a) {
  SFXN.n++; SFXN.t = performance.now();
  const c = sndCfg(), cat = SFX_CAT[name];
  if (!c.on || !c.vol || (cat && !c[cat]) || document.visibilityState === 'hidden') return;
  unlockAudio(); const o = sfxBus(); if (!o || !SFX[name]) return;
  try { SFX[name](o, a); } catch (e) { /* audio unavailable */ }
}

/* ================= training alone or with a partner ================= */
const pairOn = () => !!syncCfg() || cloudPartnersN() > 0 || (S.meta && S.meta.mode ? S.meta.mode === 'pair' : profiles().length > 1);
const tabsNow = () => TABS;
const modeSeg = act => `<div class="seg" role="group" aria-label="Как тренируетесь">${[['solo', 'Один', 'user'], ['pair', 'С партнёром', 'users']].map(([k, l, ic]) => `<button data-act="${act}" data-v="${k}" aria-pressed="${(act === 'wlMode' ? (top() && top().mode) || 'solo' : pairOn() ? 'pair' : 'solo') === k}"${act !== 'wlMode' && k === 'solo' && (syncCfg() || cloudPartnersN()) ? ' disabled' : ''}>${icon(ic)} ${l}</button>`).join('')}</div>`;


/* ================= toast ================= */
function toast(text, kind = '', action = null) {
  S.toast = { text, kind, action }; renderToast();
  clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = null; renderToast(); }, action ? 9000 : kind === 'pr' ? 4200 : 3000);
}
function renderToast() {
  const r = $('#toast-root'), t = S.toast, cur = r.querySelector('.toast');
  if (!t) { if (cur && !cur.classList.contains('out')) { cur.classList.add('out'); setTimeout(() => { if (!S.toast) r.innerHTML = ''; }, 220); } return; }
  r.innerHTML = `<div class="toast ${t.kind}">${t.kind === 'pr' ? icon('star', 'ic-f') : ''}<span>${esc(t.text)}</span>${t.action ? `<button class="btn btn-sm" data-act="${t.action.act}">${esc(t.action.label)}</button>` : ''}</div>`;
}

/* ================= count-up ================= */
const FMT = { ton, int:v => nf(v, 0), h:v => nf(v / 3.6e6, 1) + ' ч', kg1:v => nf(v, 1) + ' кг', dur:v => fmtDur(v) };
function countUp(root) {
  if (RM || !root) return;
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, f = FMT[el.dataset.fmt] || FMT.int; if (!(to > 0)) return;
    const t0 = performance.now(), d = 800;
    const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 4); el.textContent = f(to * e); if (k < 1) requestAnimationFrame(step); };
    el.textContent = f(0); requestAnimationFrame(step);
  });
}
const cnt = (v, fmt) => `data-count="${v}" data-fmt="${fmt}"`;

/* ================= charts ================= */
let CH = {}; const DRAWN = {};
function chart(type, id, data, opts = {}) {
  const sig = hash(type + JSON.stringify(data instanceof Map ? [...data] : data) + '|' + (opts.key || '') + '|' + S.pid);
  CH[id] = { type, data, opts };
  return `<div class="chart" id="${id}" data-sig="${sig}" style="min-height:${opts.h || 200}px"></div>`;
}
/* charts far below the screen are drawn only when they come near — the first paint of a long screen stays quick */
let CHO = null;
function drawOne(id, el, anim) { const c = CH[id]; if (!c) return; ({ line:drawLine, bar:drawBar, heat:drawHeat })[c.type](el, c.data, c.opts, anim); DRAWN[id] = el.dataset.sig; }
function drawCharts(force) {
  for (const id in CH) {
    const el = document.getElementById(id); if (!el) continue;
    if (!force && el.childElementCount && DRAWN[id] === el.dataset.sig) continue;
    if (!force && 'IntersectionObserver' in window && el.getBoundingClientRect().top > innerHeight * 1.6) {
      if (!CHO) CHO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; CHO.unobserve(e.target); const t = e.target; if (t.isConnected && (!t.childElementCount || DRAWN[t.id] !== t.dataset.sig)) drawOne(t.id, t, !RM); }), { rootMargin:'500px 0px' });
      CHO.observe(el); continue;
    }
    drawOne(id, el, !force && !RM);
  }
}
function niceTicks(min, max, n = 4) {
  if (min === max) { const p = Math.abs(min) * .1 || 1; min -= p; max += p; }
  const step0 = (max - min) / n, mag = 10 ** Math.floor(Math.log10(step0)), err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(8));
  return { lo, hi, ticks };
}
function attachTip(el, xs, get) {
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), g = el.querySelector('.guide'), d = el.querySelector('.pt-hover');
  if (!svg || !tip) return;
  let last = -1;
  const move = e => {
    const r = svg.getBoundingClientRect(), mx = e.clientX - r.left;
    let bi = 0, bd = Infinity; xs.forEach((x, i) => { const dd = Math.abs(x - mx); if (dd < bd) { bd = dd; bi = i; } });
    const p = get(bi); tip.innerHTML = p.html; tip.hidden = false;
    tip.style.left = Math.max(56, Math.min(r.width - 56, p.x)) + 'px'; tip.style.top = p.y + 'px';
    if (g) { g.setAttribute('x1', p.x); g.setAttribute('x2', p.x); g.setAttribute('visibility', 'visible'); }
    if (d) { d.setAttribute('cx', p.x); d.setAttribute('cy', p.y); d.setAttribute('visibility', 'visible'); }
    if (bi !== last && e.pointerType === 'touch') buzz(4); last = bi;
  };
  const leave = () => { tip.hidden = true; last = -1; if (g) g.setAttribute('visibility', 'hidden'); if (d) d.setAttribute('visibility', 'hidden'); };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', leave);
}
function drawLine(el, pts, o, anim) {
  if (!pts.length) { el.innerHTML = `<div class="chart-empty">${esc(o.empty || 'Пока нет данных')}</div>`; return; }
  const W = Math.max(240, Math.floor(el.clientWidth)), H = o.h || 200, pl = 46, pr = o.endLabel ? 56 : 18, pt = 24, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
  const fy = o.fy || (v => nf(v, 1)), fa = o.fa || fy;
  const ys = pts.map(p => p.y); const { lo, hi, ticks } = niceTicks(Math.min(...ys), Math.max(...ys), H < 180 ? 3 : 4);
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
  const sx = x => x1 === x0 ? pl + iw / 2 : pl + (x - x0) / (x1 - x0) * iw;
  const sy = y => pt + (1 - (y - lo) / ((hi - lo) || 1)) * ih;
  const gid = 'g' + Math.random().toString(36).slice(2);
  let s = `<svg class="${anim ? 'anim' : ''}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'График')}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>`;
  ticks.forEach(t => { const y = sy(t).toFixed(1); s += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text class="axis-t" x="${pl - 8}" y="${y}" text-anchor="end" dominant-baseline="middle">${esc(fa(t))}</text>`; });
  const P = pts.map(p => [sx(p.x), sy(p.y)]);
  const d = P.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
  if (P.length > 1) s += `<path class="area" d="${d}L${P[P.length - 1][0].toFixed(1)} ${pt + ih}L${P[0][0].toFixed(1)} ${pt + ih}Z" fill="url(#${gid})"/><path class="line" pathLength="1" d="${d}"/>`;
  if (P.length <= 48) P.slice(0, -1).forEach((q, i) => { s += `<circle class="pt" style="--i:${i}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3"/>`; });
  const L = P[P.length - 1];
  s += `<circle class="pt-ring" cx="${L[0].toFixed(1)}" cy="${L[1].toFixed(1)}" r="5"/><circle class="pt-last" cx="${L[0].toFixed(1)}" cy="${L[1].toFixed(1)}" r="5.5"/>`;
  const ly = o.endLabel ? L[1]+4 : L[1] - 12 < 10 ? L[1] + 22 : L[1] - 12;
  s += `<text class="lbl-last" x="${(L[0]+(o.endLabel?10:0)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${o.endLabel?'start':L[0] > W - 70 ? 'end' : L[0] < pl + 40 ? 'start' : 'middle'}">${esc(fy(pts[pts.length - 1].y))}</text>`;
  const idx = pts.length === 1 ? [0] : [0, pts.length - 1];
  if (W > 420 && pts.length > 4) idx.splice(1, 0, Math.floor((pts.length - 1) / 2));
  idx.forEach(i => { const anchor = pts.length === 1 ? 'middle' : i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'; s += `<text class="axis-t" x="${P[i][0].toFixed(1)}" y="${H - 6}" text-anchor="${anchor}">${dShort(pts[i].x)}</text>`; });
  s += `<line class="guide" x1="0" x2="0" y1="${pt}" y2="${pt + ih}" visibility="hidden"/><circle class="pt-hover" r="5" visibility="hidden"/><rect x="${pl - 10}" y="0" width="${iw + 20}" height="${H}" fill="transparent"/></svg><div class="tip" hidden></div>`;
  el.innerHTML = s;
  attachTip(el, P.map(q => q[0]), i => ({ x:P[i][0], y:P[i][1], html:`<b>${esc(fy(pts[i].y))}</b> · ${dShort(pts[i].x)}` }));
}
function drawBar(el, bars, o, anim) {
  const mx = Math.max(0, ...bars.map(b => b.v));
  if (!bars.length || mx <= 0) { el.innerHTML = `<div class="chart-empty">${esc(o.empty || 'Пока нет данных')}</div>`; return; }
  const W = Math.max(240, Math.floor(el.clientWidth)), H = o.h || 180, pl = 46, pr = 6, pt = 14, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
  const fa = o.fa || (v => nf(v, 0)), fy = o.fy || fa;
  const { hi, ticks } = niceTicks(0, mx, 3);
  const sy = v => pt + (1 - v / hi) * ih;
  const bw = iw / bars.length, w = Math.max(5, Math.min(30, bw * .62));
  let s = `<svg class="${anim ? 'anim' : ''}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'Диаграмма')}">`;
  ticks.forEach(t => { const y = sy(t).toFixed(1); s += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text class="axis-t" x="${pl - 8}" y="${y}" text-anchor="end" dominant-baseline="middle">${esc(fa(t))}</text>`; });
  const xs = [];
  const every = Math.max(1, Math.ceil(bars.length / Math.max(1, Math.floor(iw / 60))));
  bars.forEach((b, i) => {
    const cx = pl + i * bw + bw / 2; xs.push(cx);
    if (b.v > 0) { const y = sy(b.v); s += `<rect class="bar${b.cur ? ' cur' : ''}" style="--i:${i}" x="${(cx - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(pt + ih - y).toFixed(1)}" rx="4"/>`; }
    else s += `<rect class="bar zero" x="${(cx - w / 2).toFixed(1)}" y="${pt + ih - 2}" width="${w.toFixed(1)}" height="2" rx="1"/>`;
    if ((bars.length - 1 - i) % every === 0) s += `<text class="axis-t" x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="${i === bars.length - 1 && cx > W - 24 ? 'end' : 'middle'}">${esc(b.label)}</text>`;
  });
  s += `<line class="guide" x1="0" x2="0" y1="${pt}" y2="${pt + ih}" visibility="hidden"/><rect x="${pl}" y="0" width="${iw}" height="${H}" fill="transparent"/></svg><div class="tip" hidden></div>`;
  el.innerHTML = s;
  attachTip(el, xs, i => ({ x:xs[i], y:sy(Math.max(0, bars[i].v)), html:`<b>${esc(fy(bars[i].v))}</b> · ${esc(bars[i].title || bars[i].label)}` }));
}
function drawHeat(el, map, o, anim) {
  const W = Math.max(240, Math.floor(el.clientWidth));
  const cs = W < 480 ? 12 : 14, g = 3, left = 26, topP = 16;
  const N = Math.max(8, Math.min(30, Math.floor((W - left) / (cs + g))));
  const thisWeek = weekStart(Date.now()), start = addDays(thisWeek, -(N - 1) * 7), today = startOfDay(Date.now());
  const vols = [...map.values()].map(v => v.vol); const mx = Math.max(1, ...vols);
  const width = left + N * (cs + g), height = topP + 7 * (cs + g);
  let s = `<svg class="${anim ? 'anim' : ''}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Календарь тренировок за ${N} недель">`;
  [['пн', 0], ['ср', 2], ['пт', 4]].forEach(([l, r]) => { s += `<text class="axis-t" x="0" y="${topP + r * (cs + g) + cs / 2}" dominant-baseline="middle">${l}</text>`; });
  let lastM = -1;
  for (let c = 0; c < N; c++) {
    const ws = addDays(start, c * 7), m = new Date(ws).getMonth();
    if (m !== lastM && c < N - 1) { s += `<text class="axis-t" x="${left + c * (cs + g)}" y="10">${MON_SN[m]}</text>`; lastM = m; }
    for (let r = 0; r < 7; r++) {
      const day = addDays(ws, r); if (day > today) continue;
      const v = map.get(dayKey(day));
      const lvl = !v ? 0 : v.vol <= 0 ? 1 : 1 + Math.round(v.vol / mx * 3);
      const title = v ? `${dayMonth(day)}: ${v.titles.join(', ')}${v.vol ? ' · ' + ton(v.vol) : ''}` : `${dayMonth(day)}: отдых`;
      s += `<rect class="hm l${lvl}${day === today ? ' today' : ''}" style="--i:${c}" x="${left + c * (cs + g)}" y="${topP + r * (cs + g)}" width="${cs}" height="${cs}" rx="${cs / 2}"><title>${esc(title)}</title></rect>`;
    }
  }
  el.innerHTML = s + '</svg>';
}

/* ================= rendering ================= */
let enterT = null;
function render() { S.gsC = {}; try { return render0(); } finally { S.gsC = null; } }
function render0() {
  syncMotion();
  const ae = document.activeElement, fid = ae && ae.id; let sel = null;
  try { if (fid && typeof ae.selectionStart === 'number') sel = [ae.selectionStart, ae.selectionEnd]; } catch (e) { sel = null; }
  CH = {};
  if (S.metaLoaded && ready() && !gateOk()) { if (!gateSheet()) { const unv = !!unverAcc(); S.sheets = [{ type:'acc', gate:true, mode:unv ? 'verify' : Object.keys(accs()).length ? 'login' : 'start', email:'', pass:'', busy:false, err:'', key:uid() }]; if (unv) verifyWatch(true); if (!curProf().name) applyAccent(); } }
  else if (gateSheet()) gateDone();
  if (!S.welcomed && S.metaLoaded && !S.meta && ready() && !S.sheets.length) { S.welcomed = true; S.sheets.push({ type:'welcome', name:'', color:'lime', char:'cat', key:uid() }); applyAccent('lime'); }
  if (S.metaLoaded && S.meta && !S.meta.v22seen && ready() && !S.sheets.length && !S.active) { S.meta.v22seen = true; S.meta.v23seen = true; S.meta.v24seen = true; S.meta.v25seen = true; S.meta.v26seen = true; S.meta.v27seen = true; S.meta.v271seen = true; S.meta.v28seen = true; S.meta.v2seen = true; saveMeta(); S.sheets.push({ type:'news', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v23seen && ready() && !S.sheets.length && !S.active) { S.meta.v23seen = true; S.meta.v24seen = true; S.meta.v25seen = true; S.meta.v26seen = true; S.meta.v27seen = true; S.meta.v271seen = true; S.meta.v28seen = true; saveMeta(); S.sheets.push({ type:'news23', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v24seen && ready() && !S.sheets.length && !S.active) { S.meta.v24seen = true; S.meta.v25seen = true; S.meta.v26seen = true; S.meta.v27seen = true; S.meta.v271seen = true; S.meta.v28seen = true; saveMeta(); S.sheets.push({ type:'news24', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v25seen && ready() && !S.sheets.length && !S.active) { S.meta.v25seen = true; S.meta.v26seen = true; S.meta.v27seen = true; S.meta.v271seen = true; S.meta.v28seen = true; saveMeta(); S.sheets.push({ type:'news25', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v26seen && ready() && !S.sheets.length && !S.active) { S.meta.v26seen = true; S.meta.v27seen = true; S.meta.v271seen = true; S.meta.v28seen = true; saveMeta(); S.sheets.push({ type:'news26', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v27seen && ready() && !S.sheets.length && !S.active) { S.meta.v27seen = true; S.meta.v271seen = true; S.meta.v28seen = true; saveMeta(); S.sheets.push({ type:'news27', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v271seen && ready() && !S.sheets.length && !S.active) { S.meta.v271seen = true; S.meta.v28seen = true; saveMeta(); S.sheets.push({ type:'news271', key:uid() }); }
  else if (S.metaLoaded && S.meta && !S.meta.v28seen && ready() && !S.sheets.length && !S.active) { S.meta.v28seen = true; saveMeta(); if (!cloudOn()) S.sheets.push({ type:'news28', key:uid() }); }
  if (panLink && S.metaLoaded && S.meta && ready() && !S.sheets.length && !S.active && !S.editing && gateOk()) {
    panLink = false; S.sheets.push({ ...panSheet(), key:uid() });
    try { history.replaceState(null, '', '#today'); } catch (e) { /* hash blocked */ }
  }
  if (S.view === 'chat' && S.metaLoaded && !pairOn()) S.view = 'today';
  const main = $('#main');
  const vk = [S.view, S.pid, S.view === 'today' && S.active ? 'live:' + S.active.id : '', S.view === 'editor' && S.editing ? S.editing.id : '', ready() ? 'r' : 'l'].join('|');
  const html = `<div class="view">${viewHTML()}</div>`;
  if (main.dataset.vk !== vk) {
    motionEnter(main, main.dataset.vk);
    main.innerHTML = html; main.dataset.vk = vk;
    main.classList.add('enter'); S.chartsLater = true;
    clearTimeout(enterT); enterT = setTimeout(() => main.classList.remove('enter'), 1200);
    S.countUp = true;
  } else {
    const tmp = document.createElement('div'); tmp.innerHTML = html; morphChildren(main, tmp);
  }
  renderNav(); renderSheet(); renderRest();
  if (S.chartsLater) { S.chartsLater = false; requestAnimationFrame(() => setTimeout(() => drawCharts(), 0)); } else drawCharts();
  if (S.view === 'coach' && S.coachScroll) { S.coachScroll = false; requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight)); }
  if (S.view === 'chat' && S.chatScroll) { S.chatScroll = false; requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight)); }
  if (S.countUp) { S.countUp = false; countUp(main); }
  S.justKey = null;
  if (fid) { const el = document.getElementById(fid); if (el && el !== document.activeElement) { el.focus({ preventScroll:true }); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* not a text field */ } } }
}
function buildNav() {
  const tabs = tabsNow(), tb = $('#tabbar'); tb.dataset.sig = tabs.map(t => t[0]).join(); tb.style.setProperty('--n', tabs.length);
  const b = (cls, [v, l, ic]) => `<button class="${cls}" data-act="nav" data-v="${v}">${icon(ic)}<span>${l}</span><i class="badge" hidden aria-label="идёт тренировка"></i>${v === 'more' ? '<i class="cnt" hidden></i>' : ''}</button>`;
  tb.innerHTML = '<span class="tab-ind" aria-hidden="true"></span>' + tabs.map(t => b('tab', t)).join('');
  $('#rail-links').innerHTML = '<span class="rail-ind" aria-hidden="true"></span>' + tabs.map(t => b('rlink', t)).join('');
}
function renderNav() {
  if ($('#tabbar').dataset.sig !== tabsNow().map(t => t[0]).join()) buildNav();
  const cur = tabOf(S.view);
  $$('.tab,.rlink').forEach(b => {
    if (b.dataset.v === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    const bd = b.querySelector('.badge'); if (bd) bd.hidden = !(b.dataset.v === 'today' && S.active && cur !== 'today');
    const cn = b.querySelector('.cnt'); if (cn) { const n = S.view === 'chat' ? 0 : chatUnread(); cn.hidden = !n; cn.textContent = n > 9 ? '9+' : String(n); cn.setAttribute('aria-label', n + ' непрочитанных'); }
  });
  moveInd();
  const p = curProf();
  const rp = $('#rail-prof'), html = `<button class="rail-prof" data-act="profiles">${ava(p)}<span>${esc(pname(p))}<small>${profiles().length > 1 ? 'Сменить профиль' : 'Профиль'}</small></span></button>`;
  if (rp.dataset.h !== html) { rp.innerHTML = html; rp.dataset.h = html; }
}
const WIDE = matchMedia('(min-width:960px)');
function moveInd() {
  const tb = $('#tabbar'), ti = tb && tb.querySelector('.tab-ind');
  if (ti) { const i = [...tb.querySelectorAll('.tab')].findIndex(t => t.hasAttribute('aria-current')); ti.hidden = i < 0; if (i >= 0) { if (!tb.classList.contains('press')) tb.style.setProperty('--ti', i); if (!ti.classList.contains('ready')) requestAnimationFrame(() => ti.classList.add('ready')); } }
  if (!WIDE.matches) return; // the side rail is shown only on wide screens
  const r = $('.rlink[aria-current]'), ri = $('.rail-ind');
  if (r && ri && r.offsetHeight) { ri.style.transform = `translateY(${r.offsetTop}px)`; requestAnimationFrame(() => ri.classList.add('ready')); }
}
function viewHTML() {
  if (S.metaLoaded && ready() && !gateOk()) return loadingHTML();
  if (S.view === 'nutrition') return ready()?DayUI.nutrition():loadingHTML();
  if (S.view === 'insights') return ready()?DayUI.insights():loadingHTML();
  if (S.view === 'editor' && S.editing) return editorHTML(S.editing, 'edit');
  if (S.view === 'log') return viewLog();
  if (S.view === 'progress') return viewProgress();
  if (S.view === 'body') return viewBody();
  if (S.view === 'chat') return viewChat();
  if (S.view === 'supp') return viewSupp();
  if (S.view === 'path') return viewPath();
  if (S.view === 'hero') return viewHero();
  if (S.view === 'more') return viewMore();
  if (S.view === 'coach') return viewCoach();
  return viewToday();
}
function headHTML(title, eyebrow, extra = '') {
  const p = curProf();
  return `<header class="page-head"><div class="ph-text"><div class="eyebrow">${eyebrow}</div><h1 class="h1">${title}</h1></div><div class="ph-act">${extra}<button class="ava-btn" data-act="profiles" aria-label="Профиль: ${esc(pname(p))}">${ava(p)}</button><button class="icon-btn" data-act="settings" aria-label="Настройки">${icon('settings')}</button></div></header>`;
}
function loadingHTML() { return `<div class="loading" aria-busy="true"><div class="sk s2"></div><div class="sk"></div><div class="sk"></div></div>`; }
function bannersHTML() {
  let h = '';
  if (S.updateReady) h += `<div class="banner"><div class="banner-t">${icon('download')}<span><b>Вышло обновление.</b> Нажмите, чтобы установить — данные не пропадут.</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="applyUpdate">Обновить</button></div></div>`;
  const m = S.meta || {};
  h += clashHTML();
  if (S.sync.status === 'error' && syncCfg()) h += `<div class="banner warn"><div class="banner-t">${icon('cloud')}<span><b>Синхронизация остановилась.</b> ${esc(S.sync.msg)}</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="settings">Настройки</button></div></div>`;
  if (pairOn() && !syncCfg() && !cloudPartnersN() && !(m.pairHide > Date.now())) h += `<div class="banner"><div class="banner-t">${icon('users')}<span><b>Тренируетесь вдвоём в разных залах?</b> Подключите партнёра — будете видеть тренировки и рекорды друг друга.</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="pairConnect">Подключить</button><button class="btn btn-sm btn-ghost" data-act="hidePair" aria-label="Скрыть">${icon('x')}</button></div></div>`;
  if (!isStandalone() && !(m.installHide > Date.now()) && (S.installEvt || isIOS() || /android/i.test(navigator.userAgent))) {
    h += `<div class="banner"><div class="banner-t">${icon('phone')}<span><b>Установите на главный экран</b> — так «Подход» работает без интернета и открывается как обычное приложение.</span></div><div class="banner-a">${S.installEvt ? `<button class="btn btn-sm btn-primary" data-act="install">Установить</button>` : `<button class="btn btn-sm btn-primary" data-act="help">Как</button>`}<button class="btn btn-sm btn-ghost" data-act="hideInstall" aria-label="Скрыть">${icon('x')}</button></div></div>`;
  }
  const total = profiles().reduce((a, p) => a + ((p.id === S.pid ? S.workouts : (S.store[p.id] && S.store[p.id].workouts)) || []).length, 0);
  const lastB = m.lastBackup || 0;
  if (total >= 3 && Date.now() - lastB > 14 * DAY && !(m.backupSnooze > Date.now())) {
    h += `<div class="banner warn"><div class="banner-t">${icon('shield')}<span><b>Сохраните резервную копию.</b> ${lastB ? `Последняя — ${relDays(lastB)}.` : 'Её ещё не было.'} Данные хранятся только на этом телефоне.</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="backupShare">Сохранить</button><button class="btn btn-sm btn-ghost" data-act="snoozeBackup" aria-label="Напомнить позже">${icon('x')}</button></div></div>`;
  }
  return h;
}

/* ---------- today ---------- */
function heroHTML() {
  const m = moodNow(), st = gameStats(), L = levelOf(totalXP(st)), gs = goalStreak(), p = curProf(), kind = charOf(p);
  const fr = S.profile.freeze, fz = frozenNow(fr), sat = satietyOf(S.workouts, fr), mt = mateOf(S.profile, S.workouts), nx = STAGES[mt.stage.k + 1], cs = chestState();
  const bk = bubbleKey(m);
  if (!S.bubble || S.bubble.mood !== bk || S.bubble.pid !== S.pid || S.bubble.n !== m.n) S.bubble = { mood:bk, pid:S.pid, n:m.n, text:bubbleText(m) };
  if (S.ateAt && !S.sheets.length) { S.eatUntil = Date.now() + 2600; S.ateAt = 0; const fd = S.wasHungry; S.wasHungry = false; setTimeout(() => sfx(fd ? 'fed' : 'nom'), 300); }
  const eat = !RM && S.eatUntil > Date.now();
  const streakSub = gs.curMet ? 'серия недель' : gs.frozen ? 'серия · заморожена' : gs.n ? `серия · ещё ${gs.left} за ${gs.daysLeft} ${plural(gs.daysLeft, ['день','дня','дней'])}` : 'серия недель';
  const gold = cs.closed.some(c => c.gold);
  if (S.profile.chest && !S.sheets.length && (S.profile.chest.rk == null || L.rank > S.profile.chest.rk)) setTimeout(() => { const nr = rankSync(); if (nr != null && !S.sheets.length) { openSheet({ type:'rankup', r:nr }); sfx('rank'); confetti(innerWidth / 2, innerHeight * .35, 110); } else render(); }, 0);
  return `<section class="hero" aria-label="Напарник и прогресс недели">
    <button class="ch-btn mate${mt.gear.bg ? ' has-bg' : ''}${eat ? ' eat' : ''}" data-act="mate" aria-label="${esc(mateName(kind))}, ${stName(mt.stage, kind).toLowerCase()}: открыть гардероб">${mt.gear.bg ? bgSVG(mt.gear.bg) : ''}${charSVG(kind, m.mood, { cls:S.poke ? 'poke' : '', stage:mt.stage.k, gear:mt.gear }).replace('<svg ', `<svg data-mood="${m.mood}${S.poke}${kind}" `)}${eat ? '<span class="yum" aria-hidden="true">Ням!</span>' : ''}</button>
    <div class="hero-main"><p class="bubble" data-key="bubble-${hash(S.bubble.text)}">${esc(S.bubble.text)}</p>
      <div class="hero-stats">
        <div class="hs"><b>${Math.min(m.n, m.goal)}<small>/${m.goal}</small></b><span>цель недели</span></div>
        <div class="hs${!gs.curMet && gs.n && !gs.frozen ? ' warn' : ''}"><b>${icon(gs.frozen ? 'snow' : 'flame')}${gs.n}</b><span>${streakSub}</span></div>
      </div></div>
    <div class="sat-row">${satHTML(sat, fz)}<button class="stg" data-act="ward" aria-label="Стадия: ${stName(mt.stage, kind)}${nx ? `, до стадии «${stName(nx, kind)}» ${cntW(nx.from - S.workouts.length)}` : ''}. Открыть гардероб">${stName(mt.stage, kind)}<small>${nx ? `до «${stName(nx, kind)}» ${nx.from - S.workouts.length}` : 'высшая стадия'}</small></button></div>
    <button class="lvl" data-act="awards" aria-label="Уровень ${L.k}: ${esc(L.title)}">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">${L.cur}/${L.need} XP</span></button>
    ${giftToday() ? `<button class="giftbtn" data-act="gift">${icon('gift')}<span><b>Подарок дня</b><small>Искры, а каждый седьмой — сундук</small></span>${icon('chevron')}</button>` : ''}
    ${cs.closed.length ? `<button class="chestbtn" data-act="chestOpenNext">${chestSVG(gold ? 'gold' : 'std', false)}<span><b>Сундуки: ${cs.closed.length}</b><small>${gold ? 'Есть золотой! ' : ''}Внутри — вещи для напарника</small></span>${icon('chevron')}</button>` : ''}
  </section>`;
}
function questsHTML() {
  const ws = weekStart(Date.now()), q = questsFor(ctxLocal(), ws), d = q.filter(x => x.done).length;
  const left = Math.max(1, Math.round((addDays(ws, 7) - Date.now()) / DAY));
  const rows = q.map(x => `<div class="q${x.done ? ' done' : ''}" data-key="q-${x.id}"><span class="q-ic">${icon(x.done ? 'check' : x.ic)}</span><span class="q-t"><b>${esc(x.t)}</b><span class="q-bar"><i style="width:${Math.min(100, x.cur / x.target * 100).toFixed(1)}%"></i></span></span><span class="q-v">${x.done ? '+' + QXP + ' XP' : `${esc(x.fmt(x.cur))} / ${esc(x.fmt(x.target))}`}<small>${x.done ? 'выполнено' : 'осталось ' + esc(x.fmt(Math.max(0, x.target - x.cur)))}</small></span></div>`).join('');
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Задания недели · ${d} из ${q.length}</h2><span class="h2">${left} ${plural(left, ['день','дня','дней'])}</span></div>
    <div class="panel quests">${rows}<div class="q-foot"><span>${d === q.length ? 'Идеальная неделя' : 'Все три задания'}</span><b>${d === q.length ? '+' + QBONUS + ' XP получено' : '+' + QBONUS + ' XP бонус'}</b></div></div></section>`;
}
function viewToday() {
  const now = Date.now(), d = new Date(now);
  const eb = `${LOGO}${WD_FULL[d.getDay()]}, ${dayMonth(now)}`;
  if (!ready()) return headHTML('Подход', eb) + loadingHTML();
  if (S.active) return editorHTML(S.active, 'active');
  const ws = weekStart(now), trained = new Set(S.workouts.map(w => dayKey(w.start)));
  const days = Array.from({ length:7 }, (_, i) => { const t = addDays(ws, i), dd = new Date(t); const cls = [trained.has(dayKey(t)) ? 'on' : '', dayKey(t) === dayKey(now) ? 'today' : '', t > now ? 'future' : '', S.profile.plan && S.profile.templates.some(x => x.id === S.profile.plan[dd.getDay()]) ? 'plan' : ''].join(' '); return `<div class="wd ${cls}"><span>${WD[dd.getDay()]}</span><b style="--i:${i}">${dd.getDate()}</b></div>`; }).join('');
  const thisWeek = S.workouts.filter(w => w.start >= ws), a = agg(thisWeek);
  const sum = thisWeek.length ? `${a.n} ${plural(a.n, ['тренировка','тренировки','тренировок'])} · ${ton(a.vol)} · ${fmtDur(a.dur)}` : 'На этой неделе тренировок пока нет';
  const tpls = S.profile.templates, last = S.workouts[0];
  const dashboard=DayUI.today(), record=Daily.read(S.profile,DayUI.date());
  if(DayUI.date()!==Daily.clock(S.profile).day || Daily.protectedDay(record)) return dashboard+bannersHTML()+supCardHTML();
  return `${dashboard}
    ${dbgHTML()}${heroMini()}
    <section class="week" aria-label="Эта неделя">${days}</section>
    <p class="week-sum">${sum}</p>
    ${!record.skip_train&&!S.profile.settings4?.disabled?.includes('train')?panTodayHTML()+planTodayHTML():''}
    ${S.profile.habits.length?'':habCardHTML()}
    ${reportBanner()}${weekBanner()}${bannersHTML()}
    ${supCardHTML()}
    ${recCardHTML()}
    ${pairCard()}
    <section class="sec"><div class="sec-head"><h2 class="h2">Программы</h2>${S.profile.templates.length ? `<button class="btn btn-sm btn-ghost" data-act="planOpen">${icon('today')} План недели</button>` : ''}</div>
      <div class="progs">${tpls.map(progCard).join('')}<button class="prog prog-new" data-act="tplNew">${icon('plus')}<span>Новая программа</span><small>Набор упражнений с подходами, чтобы начинать тренировку в одно касание</small></button><button class="prog prog-new" data-act="presetsOpen">${icon('log')}<span>Готовые программы</span><small>Пантера, фулбоди, верх/низ и другие</small></button></div>
    </section>
    ${last ? `<section class="sec"><div class="sec-head"><h2 class="h2">Последняя тренировка</h2><button class="btn btn-sm btn-ghost" data-act="nav" data-v="log">Весь журнал ${icon('chevron')}</button></div><ul>${jrow(last, 0)}</ul></section>` : firstRun()}`;
}
function kudosBtns(sid, wid) {
  const key = sid + '/' + wid, cur = S.profile.kudos[key];
  return `<span class="kudos">${KUDOS.map(([k, l]) => `<button class="kd${cur === k ? ' on' : ''}" data-act="kudo" data-sid="${esc(sid)}" data-id="${esc(wid)}" data-k="${k}" aria-pressed="${cur === k}" aria-label="${l}">${icon(k, k === 'flame' ? '' : 'ic-f')}</button>`).join('')}</span>`;
}
function feedRow(m, w, withAva) {
  const st = wStats(w), pr = rdFor(m.id).prCount[w.id] || 0;
  return `<div class="feed-row" data-key="fd-${esc(m.id)}-${esc(w.id)}"><button class="feed-main" data-act="rwd" data-sid="${esc(m.id)}" data-id="${esc(w.id)}">${withAva ? ava(m) : ''}<span><span class="feed-t">${withAva ? `<b>${esc(m.name || 'Партнёр')}</b> · ` : ''}${esc(w.title || 'Тренировка')}</span><small>${relDays(w.start)} · ${st.vol ? ton(st.vol) : st.sets + ' подх.'}${pr ? ` · ${pr} PR` : ''}</small></span></button>${kudosBtns(m.id, w.id)}</div>`;
}
function pairCard() {
  const ps = profiles(), rs = Object.values(S.remote); if (ps.length + rs.length < 2) return '';
  const ws = weekStart(Date.now());
  const dotsOf = (s, c) => Array.from({ length:7 }, (_, i) => `<i class="${s.days.has(dayKey(addDays(ws, i))) ? 'on' : ''}" style="--pc:${c}"></i>`).join('');
  const rows = ps.map(p => {
    const s = weekSummary(p.id === S.pid ? S.workouts : (S.store[p.id] && S.store[p.id].workouts));
    const pw = p.id === S.pid ? S.workouts : ((S.store[p.id] && S.store[p.id].workouts) || []), pp = p.id === S.pid ? S.profile : normP(S.store[p.id] && S.store[p.id].profile), pm = mateOf(pp, pw);
    return `<div class="pair-row" data-key="pair-${esc(p.id)}"><button class="pair-who" data-act="switchProf" data-id="${esc(p.id)}" aria-label="Открыть профиль ${esc(pname(p))}">${charSVG(charOf(p), mateMood(pw, pp.goal, p.id === S.pid && !!S.active, pp.freeze), { color:pcolor(p), stage:pm.stage.k, gear:pm.gear, still:true })}<span>${esc(pname(p))}${p.id === S.pid && ps.length > 1 ? ' <small>· открыт</small>' : ''}</span></button><span class="pair-dots" aria-label="${s.n} тренировок на этой неделе">${dotsOf(s, col(p)[0])}</span><span class="pair-n">${s.n}</span></div>`;
  }).concat(rs.map(m => {
    const s = weekSummary(m.workouts), live = m.live && Date.now() - m.live.start < 4 * 3600e3;
    const rpf = normP(m.profile), rm = mateOf(rpf, m.workouts);
    return `<div class="pair-row" data-key="pair-r-${esc(m.id)}"><button class="pair-who" data-act="friend" data-sid="${esc(m.id)}" aria-label="Открыть ${esc(m.name || 'партнёра')}">${charSVG(charOf(m), mateMood(m.workouts, rpf.goal, live, rpf.freeze), { color:pcolor(m), stage:rm.stage.k, gear:rm.gear, still:true })}<span>${esc(m.name || 'Партнёр')}${live ? ' <small class="live-txt">· тренируется</small>' : ''}</span></button><span class="pair-dots" aria-label="${s.n} тренировок на этой неделе">${dotsOf(s, col(m)[0])}</span><span class="pair-n">${s.n}</span></div>`;
  })).join('');
  const recent = rs.flatMap(m => m.workouts.filter(w => Date.now() - w.start < 10 * DAY).slice(0, 3).map(w => [m, w])).sort((a, b) => b[1].start - a[1].start).slice(0, 3);
  const note = syncCfg() ? `<p class="sync-note">${esc(syncStatusText())}</p>` : cloudPartnersN() ? `<p class="sync-note">${esc(cloudText())}</p>` : '';
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Неделя вместе</h2><span class="h2">пн — вс</span></div><div class="panel pair">${rows}${recent.length ? `<div class="feed">${recent.map(([m, w]) => feedRow(m, w, true)).join('')}</div>` : ''}</div>${note}</section>`;
}
function firstRun() {
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Как это работает</h2><button class="btn btn-sm btn-ghost" data-act="help">${icon('help')} Подробнее</button></div><ol class="steps">
    <li><span><b>Начните тренировку</b> — пустую или по программе. Добавьте упражнения из списка или создайте свои.</span></li>
    <li><span><b>Отмечайте подходы галочкой.</b> Серые цифры — ваш прошлый результат, а после подхода сам запускается таймер отдыха.</span></li>
    <li><span><b>Завершите тренировку</b> — начислится опыт, рекорды отметятся сами, а в «Прогрессе» появятся графики.</span></li>
  </ol></section>`;
}
function progCard(t) {
  const names = t.items.map(i => exById(i.ex).name), lastUse = S.workouts.find(w => w.tpl === t.id);
  return `<article class="prog" data-key="tpl-${esc(t.id)}"><div class="prog-top"><h3 class="prog-name">${esc(t.name)}</h3><button class="icon-btn" data-act="tplEdit" data-id="${esc(t.id)}" aria-label="Изменить программу «${esc(t.name)}»">${icon('more', 'ic-f')}</button></div>
    <p class="prog-list">${esc(names.join(' · '))}</p>
    <div class="prog-foot"><span class="prog-meta">${t.items.length} ${plural(t.items.length, ['упражнение','упражнения','упражнений'])}${lastUse ? ' · ' + relDays(lastUse.start) : ''}</span><button class="btn btn-sm btn-soft" data-act="startTpl" data-id="${esc(t.id)}">${icon('play', 'ic-f')} Начать</button></div></article>`;
}

/* ---------- editor ---------- */
function editorHTML(w, mode) {
  const prs = livePRs(w), st = wStats(w, mode === 'active');
  const bar = mode === 'active'
    ? `<div class="ed-bar"><div class="ed-clock"><span class="live-dot" aria-hidden="true"></span><span class="mono" data-tick="elapsed">${fmtClock((Date.now() - w.start) / 1000)}</span></div><button class="btn btn-primary btn-sm" data-act="finishOpen">Завершить</button>${setMeter(w,st.sets)}</div>`
    : `<div class="ed-bar"><button class="btn btn-ghost btn-sm" data-act="editCancel">Отмена</button><span class="eyebrow">${w.isNew ? 'Прошедшая' : 'Редактирование'}</span><button class="btn btn-primary btn-sm" data-act="editSave">Сохранить</button></div>`;
  const when = mode === 'edit' ? `<div class="ed-when"><label class="lbl">Начало<input type="datetime-local" class="field" id="ed-start" data-in="edStart" value="${toLocalInput(w.start)}"></label><label class="lbl">Длительность, мин<input class="field" id="ed-dur" data-in="edDur" inputmode="numeric" autocomplete="off" value="${Math.round((w.end - w.start) / 60000)}"></label></div>` : '';
  return `<div class="editor">${bar}
    <input id="w-title" class="ed-title" data-in="title" value="${esc(w.title || '')}" placeholder="${mode === 'active' ? 'Тренировка' : 'Название'}" aria-label="Название тренировки" autocomplete="off" enterkeyhint="done">
    ${when}
    ${mode === 'active' && w.exercises.some(panItem) ? '<p class="fine">Разминка 5–7 мин и 2–3 подводящих подхода. Номера — по схеме программы.</p>' : ''}
    <div class="ed-stats${mode === 'active' ? ' fx-stats' : ''}">${mode === 'active' ? flywheel('live',st.sets) : ''}<div><b id="st-vol">${ton(st.vol)}</b><span>объём</span></div><div><b id="st-sets">${st.sets}</b><span>${plural(st.sets,['подход','подхода','подходов'])}</span></div><div class="${prs.size ? 'is-pr' : ''}"><b id="st-pr" class="${S.bumpPr ? 'bump' : ''}">${prs.size}</b><span>${plural(prs.size, ['рекорд','рекорда','рекордов'])}</span></div></div>
    ${w.exercises.length ? '' : `<div class="ed-empty">Добавьте первое упражнение. Если вы уже его делали, рядом с каждым подходом будет виден прошлый результат.</div>`}
    ${mode==='active'?`<button class="btn btn-block" data-act="pain4">${Daily.read(S.profile,Daily.clock(S.profile).day).pain?'Отмечена боль · остановите нагрузку':'Отметить дискомфорт'}</button>`:''}
    <div class="xlist">${w.exercises.map((x, xi) => xcardHTML(w, x, xi, prs)).join('')}</div>
    <button class="btn btn-add ed-add" data-act="addEx">${icon('plus')} Добавить упражнение</button>
    ${mode === 'active' ? `<div class="ed-foot"><button class="btn btn-primary btn-lg btn-block" data-act="finishOpen">Завершить тренировку</button><button class="btn btn-ghost btn-block" data-act="discardOpen">Отменить тренировку</button></div>` : ''}
  </div>`;
}
function xcardHTML(w, x, xi, prs) {
  const ex = exById(x.ex), K = KINDS[ex.kind] || KINDS.wr;
  const last = lastEntry(x.ex, w.id, w.start), prev = last ? last.all : [];
  let n = 0;
  const rows = x.sets.map((s, si) => {
    if (!s.warm) n++;
    const p = prevSet(last, x, si), gh = ghost(w, x, si, ex.kind), pr = prs.has(xi + ':' + si), just = S.justKey === x.k + ':' + si;
    const inputs = K.f.map(([f, label, im], fi) => {
      let v = s[f], ph = gh[f];
      if (f === 't' && ex.kind === 'cardio') { v = v != null ? v / 60 : v; ph = ph != null ? ph / 60 : ph; }
      return `<input id="s-${x.k}-${si}-${f}" class="set-in" data-in="set" data-x="${xi}" data-i="${si}" data-f="${f}" inputmode="${im}" enterkeyhint="${fi ? 'done' : 'next'}" autocomplete="off" value="${fmtIn(v)}" placeholder="${fmtIn(ph)}" aria-label="${label}, подход ${si + 1}">`;
    }).join('');
    return `${swOpen('set', xi + ':' + si)}<div class="set-row${s.done ? ' done' : ''}${pr ? ' pr' : ''}${just ? ' just' : ''}" data-key="r-${x.k}-${si}">
      <button class="set-n${s.warm ? ' warm' : ''}" data-act="setWarm" data-x="${xi}" data-i="${si}" title="${s.warm ? 'Разминочный подход' : 'Рабочий подход'}. Нажмите, чтобы переключить" aria-label="${s.warm ? 'Разминочный подход' : 'Подход ' + n}">${s.warm ? 'Р' : n}</button>
      <button class="set-prev" data-act="copyPrev" data-x="${xi}" data-i="${si}"${p ? ` title="Подставить прошлый результат"` : ' disabled'}>${p ? esc(setShort(p, ex.kind)) : '—'}</button>
      ${inputs}
      <button class="set-check" data-act="setDone" data-x="${xi}" data-i="${si}" aria-pressed="${!!s.done}" aria-label="${s.done ? 'Снять отметку' : 'Подход выполнен'}">${pr ? icon('star', 'ic-f') : icon('check')}${s.done && s.rir != null ? `<span class="rv">${s.rir >= 3 ? '3+' : s.rir}</span>` : ''}</button>
      <button class="set-del" data-act="setDel" data-x="${xi}" data-i="${si}" aria-label="Удалить подход">${icon('x')}</button>
    </div>${swClose()}${S.rirAsk === x.k + ':' + si && s.done ? `<div class="rir-ask" data-key="ra-${x.k}-${si}"><span>Запас · RIR / RPE</span>${[0, 1, 2, 3].map(v => `<button class="chip" data-act="setRir" data-x="${xi}" data-i="${si}" data-v="${v}" aria-pressed="${s.rir === v}">${v === 3 ? '3+/≤7' : v+'/'+(10-v)}</button>`).join('')}<button class="icon-btn" data-act="rirSkip" aria-label="Не отмечать">${icon('x')}</button></div>` : ''}`;
  }).join('');
  const sub = `${MUSCLES[ex.muscle] || ''} · ${EQUIP[ex.equip] || ''} · ${last ? 'прошлый раз ' + dShort(last.start) : 'впервые'}`;
  const plates = ex.equip === 'barbell' ? `<div class="plates" id="pl-${x.k}">${platesHTML(topWeight(w, x, ex.kind), S.profile.bar)}</div>` : '';
  const ss = ssOf(w, xi);
  return `<article class="xcard${ss ? ' ss' + (ss.first ? ' ss-first' : '') + (ss.last ? ' ss-last' : '') : ''}" data-key="x-${x.k}">
    <div class="x-head"><div>${ss ? `<span class="ss-tag">${icon('link')} Суперсет ${ss.letter}</span>` : ''}<h3 class="x-name">${gymButton(x.ex,ex.name)}</h3><p class="x-sub">${esc(sub)}</p></div><button class="icon-btn" data-act="exMenu" data-x="${xi}" aria-label="Действия с упражнением">${icon('more', 'ic-f')}</button></div>
    ${Daily.protectedDay(Daily.read(S.profile,Daily.clock(S.profile).day))?'':panItem(x) ? panHint(x, last) : hintHTML(x, xi, ex, last)}
    ${x.note != null ? `<div class="x-note"><textarea class="field" id="xn-${x.k}" data-in="exNote" data-x="${xi}" placeholder="Заметка: техника, ощущения, настройки тренажёра" aria-label="Заметка к упражнению">${esc(x.note)}</textarea></div>` : ''}
    <div class="sets"><div class="set-row set-hd" aria-hidden="true"><span>#</span><span>Прошлый</span><span>${K.f[0][1]}</span><span>${K.f[1][1]}</span><span></span><span></span></div>${rows}</div>
    <div class="x-foot"><span class="x-btns"><button class="btn btn-sm btn-soft" data-act="setAdd" data-x="${xi}">${icon('plus')} Подход</button>${ex.kind === 'wr' && !x.sets.some(q => q.warm) ? `<button class="btn btn-sm" data-act="warmup" data-x="${xi}">${icon('flame')} Разминка</button>` : ''}<button class="btn btn-sm btn-ghost x-rest" data-act="exMenu" data-x="${xi}" aria-label="Отдых после подхода: ${fmtClock(restFor(x))}. Изменить">${icon('clock')} ${fmtClock(restFor(x))}</button></span><span class="x-sum" id="xs-${x.k}">${xSummary(x, ex.kind)}</span></div>
    ${plates}
  </article>`;
}
/* progress hint: double progression from the last session of this exercise */
const INC = { barbell:2.5, dumbbell:2, machine:2.5, cable:2.5, smith:2.5, kettlebell:4, band:1, body:2.5, other:2.5 };
function hintFor(x, ex, last) {
  const day=Daily.read(S.profile,Daily.clock(S.profile).day);
  if(Daily.protectedDay(day)||day.fatigue>=4||day.feel<=2||day.energy<=2||day.sleep<6) return null;
  if (!last) return null;
  const ws = last.all.filter(s => !s.warm); if (!ws.length) return null;
  if (ex.kind === 'wr' || (ex.kind === 'bw' && ws.some(s => num(s.w) > 0))) {
    const topW = Math.max(...ws.map(s => num(s.w) || 0)); if (!(topW > 0)) return null;
    const top = ws.filter(s => (num(s.w) || 0) === topW), reps = top.map(s => num(s.r) || 0), r0 = reps[0];
    if (!(r0 > 0)) return null;
    const rirs = top.map(s => s.rir).filter(v => v != null), rir = rirs.length ? Math.min(...rirs) : null;
    const inc = INC[ex.equip] || 2.5, held = reps.every(r => r >= r0), up = k => Math.round((topW + inc * k) * 100) / 100;
    const prevTxt = `${reps.length}×${r0} · ${nf(topW, 2)} кг${rir == null ? '' : ', запас ' + (rir >= 3 ? '3+' : rir)}`;
    const lbl = (w, r) => `${nf(w, 2)} кг × ${r}`;
    if (held && rir != null && rir >= 3 && r0 >= 5) { const w = up(2); return { w, r:r0, label:lbl(w, r0), why:`В прошлый раз ${prevTxt}: было легко — прибавьте смелее` }; }
    if (held && rir === 0) return { w:topW, r:r0, label:lbl(topW, r0), why:`В прошлый раз ${prevTxt}: подходы на пределе — закрепите этот вес` };
    if (held && r0 >= 5) { const w = up(1); return { w, r:r0, label:lbl(w, r0), why:`В прошлый раз ${prevTxt}: все подходы взяты — прибавьте вес` }; }
    if (held) return { w:topW, r:r0 + 1, label:lbl(topW, r0 + 1), why:`В прошлый раз ${prevTxt}: закрепите вес и добавьте повтор` };
    return { w:topW, r:r0, label:lbl(topW, r0), why:`В прошлый раз повторы просели (${reps.join(', ')}) — добейте ${r0} во всех подходах` };
  }
  if (ex.kind === 'bw') { const mr = Math.max(...ws.map(s => num(s.r) || 0)); if (!mr) return null; return { r:mr + 1, label:`${mr + 1} ${plural(mr + 1, ['повтор','повтора','повторов'])}`, why:`Лучший подход в прошлый раз — ${mr}. Добавьте один повтор` }; }
  if (ex.kind === 'time') { const mt = Math.max(...ws.map(s => num(s.t) || 0)); if (!mt) return null; return { t:mt + 5, label:fmtClock(mt + 5), why:`В прошлый раз ${fmtClock(mt)} — попробуйте на 5 секунд дольше` }; }
  return null;
}
function hintHTML(x, xi, ex, last) {
  const h = hintFor(x, ex, last); if (!h) return '';
  return `<button class="x-hint" data-act="applyHint" data-x="${xi}">${icon('up')}<span>Цель: <b>${esc(h.label)}</b><small>${esc(h.why)}</small></span><span class="go">Подставить</span></button>`;
}
function warmupSets(W, ex, bar) {
  const step = ex.equip === 'dumbbell' ? 1 : 2.5, rnd = v => Math.round(v / step) * step, out = [];
  if (ex.equip === 'barbell') { if (W <= bar) return out; out.push({ w:bar, r:10 }); }
  [[.5, 5], [.75, 3], [.875, 1]].forEach(([p, r]) => {
    const w = rnd(W * p), prev = out.length ? out[out.length - 1].w : 0;
    if (w > prev && w <= W - step && (ex.equip !== 'barbell' || w > bar)) out.push({ w, r });
  });
  return out;
}
function xSummary(x, kind) {
  const ws = x.sets.filter(s => !s.warm && valid(s, kind));
  if (!ws.length) return '';
  if (kind === 'wr') { const e = Math.max(...ws.map(s => e1rm(num(s.w) || 0, num(s.r) || 0))); const v = ws.reduce((a, s) => a + tonnage(s, kind), 0); return `${e ? 'e1RM ' + nf(e, 1) + ' · ' : ''}${ton(v)}`; }
  if (kind === 'bw') { const r = ws.reduce((a, s) => a + (num(s.r) || 0), 0); return `всего ${r} ${plural(r, ['повтор','повтора','повторов'])}`; }
  if (kind === 'time') return 'итого ' + fmtClock(ws.reduce((a, s) => a + (num(s.t) || 0), 0));
  const d = ws.reduce((a, s) => a + (num(s.d) || 0), 0), t = ws.reduce((a, s) => a + (num(s.t) || 0), 0);
  return [d ? nf(d, 2) + ' км' : '', t ? fmtClock(t) : ''].filter(Boolean).join(' · ');
}
function topWeight(w, x, kind) {
  let m = 0; x.sets.forEach(s => { if (!s.warm) m = Math.max(m, num(s.w) || 0); });
  if (!m) x.sets.forEach((s, si) => { if (!s.warm) m = Math.max(m, ghost(w, x, si, kind).w || 0); });
  return m;
}
function platesHTML(W, bar) {
  if (!(W > 0)) return `<span class="pl-txt">Введите вес — здесь появится, какие блины повесить на каждую сторону.</span>`;
  if (W <= bar) return `<span class="pl-txt"><b>${nf(W, 2)} кг</b> — ${W === bar ? 'пустой гриф' : 'меньше веса грифа (' + nf(bar, 2) + ' кг)'}</span>`;
  let side = (W - bar) / 2; const out = [];
  for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (side >= p - 1e-9) { out.push(p); side -= p; }
  const rest = side > 1e-6;
  return `<span class="pl-vis" aria-hidden="true"><i class="pl-collar"></i>${out.map(p => `<i class="pl p${String(p).replace('.', '_')}"></i>`).join('')}<i class="pl-sleeve"></i></span><span class="pl-txt"><b>${nf(W, 2)} кг</b> · на сторону ${out.map(p => nf(p, 2)).join(' + ')}${rest ? ` <span class="muted">(ещё ${nf(side, 2)} кг не набрать блинами)</span>` : ''}</span>`;
}
function liveStats(w) {
  const st = wStats(w, isLive(w));
  const v = $('#st-vol'); if (v) v.textContent = ton(st.vol);
  const s = $('#st-sets'); if (s) { s.textContent = st.sets; s.nextElementSibling.textContent = plural(st.sets,['подход','подхода','подходов']); }
  if (isLive(w)) meterUpdate(st.sets);
  w.exercises.forEach(x => { const el = document.getElementById('xs-' + x.k); if (el) el.textContent = xSummary(x, exById(x.ex).kind); });
}

/* ---------- journal ---------- */
function exLine(w) {
  return (w.exercises || []).map(x => {
    const ex = exById(x.ex), ws = x.sets.filter(s => !s.warm && valid(s, ex.kind));
    if (!ws.length) return null;
    let sm;
    if (ex.kind === 'cardio' || ex.kind === 'time') sm = xSummary(x, ex.kind).replace(/^итого /, '');
    else { const reps = ws.map(s => num(s.r)); sm = reps.every(r => r === reps[0]) ? `${ws.length}×${reps[0]}` : `${ws.length} подх.`; }
    return `${esc(ex.name)} <i>${esc(sm)}</i>`;
  }).filter(Boolean).join(' · ');
}
function jrow(w, i = 0) {
  const d = new Date(w.start), st = wStats(w), pr = D.prCount[w.id] || 0, kg = kudosFor(w.id);
  return `<li data-key="j-${esc(w.id)}">${swOpen('w', w.id)}<button class="jrow" style="--i:${Math.min(i, 12)}" data-act="openWorkout" data-id="${esc(w.id)}"><span class="jdate"><b>${d.getDate()}</b><span>${WD[d.getDay()]}</span></span><span class="jmain"><span class="jtitle">${esc(w.title || 'Тренировка')}${pr ? `<span class="pr-chip">${icon('star', 'ic-f')}${pr} PR</span>` : ''}${kg.length ? `<span class="kd-got" aria-label="Реакции: ${kg.length}">${kg.map(k => icon(k.t, k.t === 'flame' ? '' : 'ic-f')).join('')}</span>` : ''}</span><span class="jex">${exLine(w)}</span></span><span class="jnums"><b>${st.vol ? ton(st.vol) : st.sets + ' подх.'}</b><span>${fmtDur(st.dur)}</span></span></button>${swClose()}</li>`;
}
function viewLog() {
  const LW = swVis(S.workouts);
  const add = `<button class="btn btn-sm" data-act="addPast" aria-label="Записать прошедшую тренировку">${icon('plus')}<span class="ph-l">Прошедшая</span></button>`;
  const head = headHTML('Журнал', LW.length ? `${LW.length} ${plural(LW.length, ['тренировка','тренировки','тренировок'])}` : 'Все тренировки', add) + trainSeg();
  if (!ready()) return head + loadingHTML();
  if (!LW.length) return `${head}<div class="empty"><h3>Здесь появятся ваши тренировки</h3><p>Начните тренировку на вкладке «Сегодня» или запишите ту, что уже прошла.</p><button class="btn btn-primary" data-act="nav" data-v="today">${icon('play', 'ic-f')} К тренировке</button></div>`;
  const q = normQ(S.logQ).trim(), words = q.split(/\s+/).filter(Boolean), list = words.length ? LW.filter(w => logMatch(w, words)) : LW;
  const search = `<div class="log-search">${icon('search')}<input class="field" type="search" id="log-q" data-in="logQ" value="${esc(S.logQ || '')}" placeholder="Поиск: жим, «Верх», заметка" autocomplete="off" aria-label="Поиск по журналу">${S.logQ ? `<button class="icon-btn" data-act="logClear" aria-label="Очистить поиск">${icon('x')}</button>` : ''}</div>${words.length ? `<p class="log-found">Найдено: ${list.length} ${plural(list.length, ['тренировка','тренировки','тренировок'])}</p>` : ''}`;
  if (words.length && !list.length) return `${head}${search}<div class="empty"><h3>Ничего не нашлось</h3><p>Попробуйте часть слова: «жим», «прис», «тяг».</p></div>`;
  const groups = []; let cur = null; const lim = words.length ? 1e9 : (S.logN || 40);
  list.slice(0, lim).forEach(w => { const d = new Date(w.start), key = d.getFullYear() * 12 + d.getMonth(); if (!cur || cur.key !== key) { cur = { key, y:d.getFullYear(), m:d.getMonth(), list:[] }; groups.push(cur); } cur.list.push(w); });
  const thisY = new Date().getFullYear(); let idx = 0;
  return `${head}${search}${groups.map(g => { const a = agg(g.list); return `<section class="month" data-key="m-${g.key}"><div class="month-head"><h2>${MON_NOM[g.m]}${g.y !== thisY ? ' ' + g.y : ''}</h2><span>${a.n} ${plural(a.n, ['трен.','трен.','трен.'])} · ${ton(a.vol)}</span></div><ul>${g.list.map(w => jrow(w, idx++)).join('')}</ul></section>`; }).join('')}${list.length > lim ? `<button class="btn btn-block log-more" data-act="logMore">Показать ещё · ${list.length - lim}</button>` : ''}`;
}

/* ---------- progress ---------- */
const METRICS = {
  wr:[['topE','e1RM', v => nf(v, 1) + ' кг'], ['maxW','Макс. вес', v => nf(v, 2) + ' кг'], ['vol','Объём', v => ton(v)]],
  bw:[['maxR','Лучший подход', v => nf(v, 0) + ' повт.'], ['totR','Всего повторов', v => nf(v, 0) + ' повт.']],
  time:[['maxT','Лучшее время', v => fmtClock(v)]],
  cardio:[['maxD','Дистанция', v => nf(v, 2) + ' км'], ['pace','Темп', v => fmtClock(v * 60) + '/км']],
};
function awardsPanel0() {
  const st = gameStats(), L = levelOf(totalXP(st)), un = new Set(unlockedBadges(st));
  return `<section class="panel lvl-card" aria-label="Уровень и достижения">
    <button class="lvl" style="margin-top:0" data-act="awards">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">${L.cur}/${L.need} XP</span></button>
    <div class="medals">${BADGES.map((b, i) => medalHTML(b, i, un.has(b[0]), false, false)).join('')}</div>
    <p class="fine" style="margin:0">Получено ${un.size} из ${BADGES.length}. Нажмите на значок, чтобы узнать условия.</p>
  </section>`;
}
function strengthHTML(exIds, from, per) {
  const rows = exIds.filter(id => exById(id).kind === 'wr').slice(0, 6).map(id => {
    const h = (D.hist[id] || []).filter(x => x.topE > 0); if (!h.length) return '';
    const inP = h.filter(x => x.start >= from), before = h.filter(x => x.start < from);
    if (!inP.length) return '';
    const cur = Math.max(...inP.map(x => x.topE)), base = before.length ? Math.max(...before.map(x => x.topE)) : (inP.length > 1 ? inP[0].topE : null);
    const d = base ? Math.round((cur - base) / base * 100) : null;
    return `<li data-key="str-${esc(id)}"><span class="n">${esc(exById(id).name)}</span><span class="v">${nf(cur, 1)} кг</span><span class="d ${d == null || d === 0 ? 'flat' : d > 0 ? 'up' : 'down'}">${d == null ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d) + '%'}</span></li>`;
  }).join('');
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Сила · e1RM</h2><span class="h2">${per.l}</span></div><div class="panel">${rows ? `<ul class="str">${rows}</ul><p class="footnote">Лучший расчётный максимум за период и изменение к лучшему результату до него.</p>` : '<div class="chart-empty">Появится после тренировок с весом</div>'}</div></section>`;
}
function muscleLoadHTML() {
  const tw = weekStart(Date.now()), lw = addDays(tw, -7);
  const sets = (a, b) => { const o = {}; S.workouts.forEach(w => { if (w.start >= a && w.start < b) workSets(w, e => { o[e.muscle] = (o[e.muscle] || 0) + 1; }); }); return o; };
  const cur = sets(tw, addDays(tw, 7)), last = sets(lw, tw), max = Math.max(24, ...Object.values(cur), ...Object.values(last));
  const pct = v => (v / max * 100).toFixed(1);
  const rows = ['chest', 'back', 'legs', 'glutes', 'shoulders', 'arms', 'core'].map((m, i) => { const v = cur[m] || 0, l = last[m] || 0;
    return `<div class="ml" data-key="ml-${m}"><span>${MUSCLES[m]}</span><span class="ml-t"><span class="ml-zone" style="left:${pct(10)}%;width:${pct(10)}%"></span><i style="width:${pct(v)}%;--i:${i}"></i>${l ? `<span class="ml-prev" style="left:${pct(l)}%"></span>` : ''}</span><span class="ml-v">${v}</span></div>`; }).join('');
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Нагрузка на мышцы · эта неделя</h2><span class="h2">подходы</span></div><div class="panel"><div class="mload">${rows}</div>
    <div class="ml-legend"><span><i style="background:var(--accent)"></i>эта неделя</span><span><i style="background:var(--ink-2);width:3px"></i>прошлая</span><span><i style="background:color-mix(in oklab, var(--good) 14%, transparent)"></i>10–20 подходов — рабочий диапазон</span></div></div></section>`;
}
function viewProgress() {
  const P = S.prog, per = PERIODS[P.period] || PERIODS['90'];
  const seg = `<div class="seg" role="group" aria-label="Период">${Object.entries(PERIODS).map(([k, v]) => `<button data-act="period" data-p="${k}" aria-pressed="${P.period === k}">${v.l}</button>`).join('')}</div>`;
  const head = headHTML('Прогресс', 'Уровень, нагрузка и рекорды') + trainSeg();
  if (!ready()) return head + loadingHTML();
  if (!S.workouts.length) return `${head}${awardsPanel()}<div class="empty" style="margin-top:20px"><h3>Графики появятся после первых тренировок</h3><p>Здесь будет видно, как растут веса, объём и регулярность, а ещё — свежие рекорды.</p><button class="btn btn-primary" data-act="nav" data-v="today">${icon('play', 'ic-f')} К тренировке</button></div>`;
  const now = Date.now(), from = per.d ? now - per.d * DAY : 0, pfrom = per.d ? now - 2 * per.d * DAY : 0;
  const cur = S.workouts.filter(w => w.start >= from), prev = per.d ? S.workouts.filter(w => w.start >= pfrom && w.start < from) : null;
  const a = agg(cur), b = prev && agg(prev);
  const delta = (x, y) => { if (!b) return '<span class="flat">за всё время</span>'; if (!y) return '<span class="flat">не с чем сравнить</span>'; const p = Math.round((x - y) / y * 100); return p === 0 ? '<span class="flat">как в прошлом периоде</span>' : `<span class="${p > 0 ? 'up' : 'down'}">${p > 0 ? '+' : '−'}${Math.abs(p)}% к прошлому</span>`; };
  const kpis = [['Тренировки', a.n, b && b.n, 'int'], ['Тоннаж', a.vol, b && b.vol, 'ton'], ['Время в зале', a.dur, b && b.dur, 'h'], ['Рабочие подходы', a.sets, b && b.sets, 'int']];
  const map = new Map(); S.workouts.forEach(w => { const k = dayKey(w.start), v = map.get(k) || { vol:0, titles:[] }; v.vol += wStats(w).vol; v.titles.push(w.title || 'Тренировка'); map.set(k, v); });
  const streak = weekStreak(), weeksSpan = per.d ? per.d / 7 : Math.max(1, (now - Math.min(...S.workouts.map(w => w.start))) / (7 * DAY));
  const tw = weekStart(now), wk = Array.from({ length:12 }, (_, i) => { const s = addDays(tw, -(11 - i) * 7), e = addDays(s, 7); const vol = S.workouts.filter(w => w.start >= s && w.start < e).reduce((acc, w) => acc + wStats(w).vol, 0); return { v:vol, cur:i === 11, label:dShort(s), title:i === 11 ? 'эта неделя' : 'неделя с ' + dShort(s) }; });
  const exIds = Object.keys(D.hist).sort((x, y) => (D.usage[y] || 0) - (D.usage[x] || 0));
  if (!P.ex || !D.hist[P.ex]) P.ex = exIds.find(id => exById(id).kind === 'wr') || exIds[0];
  const ex = exById(P.ex), mets = METRICS[ex.kind] || METRICS.wr;
  if (!P.metric || !mets.find(m => m[0] === P.metric)) P.metric = mets[0][0];
  const met = mets.find(m => m[0] === P.metric);
  const pts = (D.hist[P.ex] || []).filter(h => h.start >= from && h[P.metric] > 0).map(h => ({ x:h.start, y:h[P.metric] }));
  const bst = D.best[P.ex] || { v:{}, at:{} };
  let bests = '';
  if (ex.kind === 'wr' || (ex.kind === 'bw' && bst.v.e)) {
    const e = bst.at.e;
    bests = `<div><span>Лучший e1RM</span><b>${bst.v.e ? nf(bst.v.e, 1) + ' кг' : '—'}</b>${e ? `<small>${esc(setLong(e.set, ex.kind))} · ${dShort(e.start)}</small>` : ''}</div>
      <div><span>Макс. вес</span><b>${bst.maxW ? nf(bst.maxW, 2) + ' кг' : '—'}</b>${bst.maxWat ? `<small>× ${num(bst.maxWat.set.r)} · ${dShort(bst.maxWat.start)}</small>` : ''}</div>
      <div><span>Объём за тренировку</span><b>${bst.vol ? ton(bst.vol) : '—'}</b>${bst.volAt ? `<small>${dShort(bst.volAt)}</small>` : ''}</div>
      <div><span>Рабочих подходов</span><b>${nf(bst.sets || 0, 0)}</b><small>за ${D.usage[P.ex] || 0} ${plural(D.usage[P.ex] || 0, ['тренировку','тренировки','тренировок'])}</small></div>`;
  } else {
    const k = ex.kind === 'bw' ? 'r' : ex.kind === 'time' ? 't' : (bst.v.d ? 'd' : 't'), at = bst.at[k];
    const fmtB = k === 'r' ? v => nf(v, 0) + ' повт.' : k === 't' ? v => fmtClock(v) : v => nf(v, 2) + ' км';
    bests = `<div><span>Лучший результат</span><b>${bst.v[k] ? fmtB(bst.v[k]) : '—'}</b>${at ? `<small>${dShort(at.start)}</small>` : ''}</div><div><span>Подходов всего</span><b>${nf(bst.sets || 0, 0)}</b><small>за ${D.usage[P.ex] || 0} ${plural(D.usage[P.ex] || 0, ['тренировку','тренировки','тренировок'])}</small></div>`;
  }
  const mus = {}; cur.forEach(w => w.exercises.forEach(x => { const e = exById(x.ex); x.sets.forEach(s => { if (!s.warm && valid(s, e.kind)) mus[e.muscle] = (mus[e.muscle] || 0) + 1; }); }));
  const mrows = Object.entries(mus).sort((p, q) => q[1] - p[1]); const mmax = Math.max(1, ...mrows.map(r => r[1]));
  const prs = D.prEvents.filter(p => p.start >= from).slice(0, 8);
  return `${head}
    ${awardsPanel()}
    ${recoveryHTML()}
    <div class="ptools" style="margin-top:26px">${seg}</div>
    <div class="kpis">${kpis.map(([l, x, y, f]) => `<div class="kpi"><div class="kpi-l">${l}</div><div class="kpi-v" ${cnt(x, f)}>${FMT[f](x)}</div><div class="kpi-d">${delta(x, y)}</div></div>`).join('')}</div>
    <button class="btn btn-block rep-btn" data-act="weekOpen">${icon('today')} Итоги недели</button>
    <button class="btn btn-block rep-btn" data-act="repOpen">${icon('progress')} Отчёт за месяц</button>
    <section class="sec"><div class="sec-head"><h2 class="h2">Регулярность</h2></div><div class="panel">
      <div class="streak"><div><b ${cnt(streak, 'int')}>${streak}</b><span>${plural(streak, ['неделя','недели','недель'])} подряд</span></div><div><b>${nf(a.n / Math.max(1, weeksSpan), 1)}</b><span>тренировки в неделю · ${per.l.toLowerCase()}</span></div></div>
      ${chart('heat', 'ch-heat', map, { h:136 })}
      <div class="hm-legend"><span>Цвет — объём за день</span><span class="hm-scale">меньше <i style="background:var(--h1)"></i><i style="background:var(--h2)"></i><i style="background:var(--h3)"></i><i style="background:var(--h4)"></i> больше</span></div>
    </div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Тоннаж по неделям</h2><span class="h2">12 недель</span></div><div class="panel">${chart('bar', 'ch-week', wk, { h:180, fa:v => v >= 1000 ? nf(v / 1000, 0) + 'т' : nf(v, 0), fy:ton, aria:'Тоннаж по неделям за 12 недель' })}</div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Упражнение</h2></div><div class="panel">
      <div class="ex-tools"><label class="select"><span class="sr">Упражнение</span><select class="field" id="prog-ex" data-ch="progEx">${exIds.map(id => `<option value="${esc(id)}"${id === P.ex ? ' selected' : ''}>${esc(exById(id).name)} · ${D.usage[id]}</option>`).join('')}</select></label>
      ${mets.length > 1 ? `<div class="seg" role="group" aria-label="Показатель">${mets.map(m => `<button data-act="metric" data-m="${m[0]}" aria-pressed="${P.metric === m[0]}">${m[1]}</button>`).join('')}</div>` : ''}</div>
      ${chart('line', 'ch-ex', pts, { h:220, key:P.ex + P.metric + P.period, fy:met[2], fa:v => P.metric === 'pace' ? fmtClock(v * 60) : P.metric === 'maxT' ? fmtClock(v) : v >= 10000 ? nf(v / 1000, 1) + 'т' : nf(v, 1), empty:`За ${per.l.toLowerCase()} нет данных по этому упражнению`, aria:`${ex.name}: ${met[1]}` })}
      <div class="bests">${bests}</div>
      ${ex.kind === 'wr' ? '<p class="footnote">e1RM — расчётный максимум на один повтор по формуле Эпли: вес × (1 + повторы / 30). Помогает сравнивать подходы с разным числом повторений.</p>' : ''}
    </div></section>
    ${strengthHTML(exIds, from, per)}
    ${muscleLoadHTML()}
    ${balanceHTML()}
    ${forecastHTML()}
    <section class="sec"><div class="sec-head"><h2 class="h2">Подходы по группам мышц · ${per.l.toLowerCase()}</h2></div><div class="panel">
      ${mrows.length ? `<div class="mbars">${mrows.map(([m, n], i) => `<div class="mbar" data-key="mb-${m}"><span>${MUSCLES[m] || m}</span><span class="mbar-t"><i style="width:${(n / mmax * 100).toFixed(1)}%;--i:${i}"></i></span><span class="mbar-v">${n}</span></div>`).join('')}</div>` : `<div class="chart-empty">За ${per.l.toLowerCase()} тренировок нет</div>`}
    </div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Свежие рекорды</h2></div><div class="panel">
      ${prs.length ? `<ul class="prs">${prs.map(p => { const e = exById(p.ex); return `<li><span class="d">${dShort(p.start)}</span><span class="nv"><span class="n">${esc(e.name)}</span><span class="v">${esc(setLong(p.set, e.kind))}</span></span></li>`; }).join('')}</ul>` : `<div class="chart-empty">Рекорды появятся, когда вы превзойдёте прошлые результаты</div>`}
    </div></section>`;
}

/* ---------- body ---------- */
const MEAS = [['chest','Грудь'],['waist','Талия'],['hips','Ягодицы'],['arm','Рука'],['thigh','Нога']];
const PHURL = new Map();
function viewBody() {
  const head = headHTML('Тело', 'Вес, замеры и фото');
  if (!ready()) return head + loadingHTML();
  const t = S.bodyTab || 'w';
  const tabs = `<div class="seg body-tabs" role="group" aria-label="Раздел">${[['w', 'Вес'], ['m', 'Замеры'], ['p', 'Фото']].map(([k, l]) => `<button data-act="bodyTab" data-t="${k}" aria-pressed="${t === k}">${l}</button>`).join('')}</div>`;
  const lost = S.profile.bodyLost && t === 'w' ? `<div class="banner warn" role="status" style="margin:0 0 14px"><span class="banner-t">${icon('help')}<span><b>Пропали записи веса?</b> В версии 2.7.0 выбор тела на карте мышц мог стереть журнал веса. Ошибка исправлена. Если у вас есть резервная копия, восстановите её: Настройки → «Восстановить из файла» — записи вернутся.</span></span><span class="banner-a"><button class="btn btn-sm" data-act="bodyLostOk">Понятно</button></span></div>` : '';
  return head + tabs + lost + (t === 'm' ? measHTML() : t === 'p' ? photosHTML() : weightHTML());
}
function weightHTML() {
  const list = [...S.profile.body].sort((a, b) => b.d - a.d);
  const now = Date.now(), lastW = list[0];
  const ago = list.find(e => e.d <= now - 30 * DAY) || list[list.length - 1];
  const ws = list.map(e => e.w), diff = lastW && ago && ago !== lastW ? lastW.w - ago.w : null;
  const pts = [...list].reverse().map(e => ({ x:e.d, y:e.w }));
  return `<div class="panel"><div class="bform">
      <label class="lbl">Дата<input type="date" class="field" id="b-date" value="${dayKey(now)}" max="${dayKey(now)}"></label>
      <label class="lbl">Вес, кг<input class="field mono" id="b-w" inputmode="decimal" autocomplete="off" placeholder="${lastW ? fmtIn(lastW.w) : '60,0'}" enterkeyhint="done"></label>
      <button class="btn btn-primary" data-act="bodyAdd">Записать</button>
    </div></div>
    ${list.length ? `
    <section class="sec"><div class="kpis">
      <div class="kpi"><div class="kpi-l">Сейчас</div><div class="kpi-v" ${cnt(lastW.w, 'kg1')}>${nf(lastW.w, 1)} кг</div><div class="kpi-d flat">${dShort(lastW.d)}</div></div>
      <div class="kpi"><div class="kpi-l">За 30 дней</div><div class="kpi-v">${diff == null ? '—' : (diff > 0 ? '+' : diff < 0 ? '−' : '') + nf(Math.abs(diff), 1) + ' кг'}</div><div class="kpi-d flat">${ago && ago !== lastW ? 'с ' + dShort(ago.d) : 'нужно больше записей'}</div></div>
      <div class="kpi"><div class="kpi-l">Минимум</div><div class="kpi-v">${nf(Math.min(...ws), 1)} кг</div><div class="kpi-d flat">${dShort(list.find(e => e.w === Math.min(...ws)).d)}</div></div>
      <div class="kpi"><div class="kpi-l">Максимум</div><div class="kpi-v">${nf(Math.max(...ws), 1)} кг</div><div class="kpi-d flat">${dShort(list.find(e => e.w === Math.max(...ws)).d)}</div></div>
    </div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Динамика</h2></div><div class="panel">${chart('line', 'ch-body', pts, { h:220, fy:v => nf(v, 1) + ' кг', fa:v => nf(v, 1), aria:'Вес тела' })}</div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Записи</h2></div><div class="panel"><ul class="blist">${list.map((e, i) => { const nx = list[i + 1]; const dl = nx ? e.w - nx.w : 0; return `<li data-key="b-${esc(e.id)}" class="swp-li">${swOpen('bw', e.id, 'sw-b')}<span>${dayMonth(e.d)} <span class="muted">${new Date(e.d).getFullYear() !== new Date().getFullYear() ? new Date(e.d).getFullYear() : ''}</span></span><span class="dl flat">${nx ? (dl > 0 ? '+' : dl < 0 ? '−' : '±') + nf(Math.abs(dl), 1) : ''}</span><span class="w">${nf(e.w, 1)} кг</span><button class="icon-btn" data-act="bodyDel" data-id="${esc(e.id)}" aria-label="Удалить запись">${icon('x')}</button>${swClose()}</li>`; }).join('')}</ul></div></section>`
    : `<div class="sec empty"><h3>Записывайте вес раз в несколько дней</h3><p>Утром натощак — так цифры честнее. Здесь появится график и изменение за месяц.</p></div>`}`;
}
function measHTML() {
  const list = [...S.profile.meas].sort((a, b) => b.d - a.d), now = Date.now(), key = S.measKey || 'waist';
  const form = `<div class="panel"><div class="mform">
      <label class="lbl" style="grid-column:1/-1">Дата<input type="date" class="field" id="m-date" value="${dayKey(now)}" max="${dayKey(now)}"></label>
      ${MEAS.map(([k, l]) => { const last = list.find(e => e[k] > 0); return `<label class="lbl">${l}, см<input class="field mono" id="m-${k}" inputmode="decimal" autocomplete="off" placeholder="${last ? fmtIn(last[k]) : '—'}"></label>`; }).join('')}
      <button class="btn btn-primary" data-act="measAdd">Записать замеры</button>
    </div><p class="fine">Можно заполнить не все поля. Мерьте утром, сантиметровой лентой, в одних и тех же местах.</p></div>`;
  if (!list.length) return form + `<div class="sec empty"><h3>Замеры показывают то, чего не видно на весах</h3><p>Вес может стоять на месте, а талия — уменьшаться. Записывайте замеры раз в 2–4 недели.</p></div>`;
  const kv = MEAS.map(([k, l]) => {
    const vals = list.filter(e => e[k] > 0); if (!vals.length) return `<div><b>—</b><span>${l}</span></div>`;
    const cur = vals[0], first = vals[vals.length - 1], d = vals.length > 1 ? cur[k] - first[k] : null;
    return `<div><b>${nf(cur[k], 1)} см</b><span>${l}</span>${d == null ? '' : `<small class="kd2">${d > 0 ? '+' : d < 0 ? '−' : '±'}${nf(Math.abs(d), 1)} см с ${dShort(first.d)} · ${nf(cur[k]-vals[1][k],1)} см к прошлому</small>`}</div>`;
  }).join('');
  const pts = [...list].reverse().filter(e => e[key] > 0).map(e => ({ x:e.d, y:e[key] }));
  const lbl = (MEAS.find(m => m[0] === key) || MEAS[1])[1];
  return form + `
    <section class="sec"><div class="kv k5">${kv}</div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Динамика · ${lbl.toLowerCase()}</h2></div><div class="panel">
      <div class="seg d4measures" role="group" aria-label="Замер" style="margin-bottom:12px">${MEAS.map(([k, l]) => `<button data-act="measKey" data-k="${k}" aria-pressed="${key === k}">${l}</button>`).join('')}</div>
      ${chart('line', 'ch-meas', pts, { h:200, key, fy:v => nf(v, 1) + ' см', fa:v => nf(v, 0), empty:'Нет записей для этого замера', aria:'Замер: ' + lbl })}</div></section>
    <section class="sec"><div class="sec-head"><h2 class="h2">Записи</h2></div><div class="panel"><ul class="mlist">${list.map(e => `<li data-key="ms-${esc(e.id)}" class="swp-li">${swOpen('ms', e.id, 'sw-m')}<span><b>${dShort(e.d)}</b> ${MEAS.filter(([k]) => e[k] > 0).map(([k, l]) => `<span class="muted">${l}</span> ${nf(e[k], 1)}`).join(' · ')}</span><button class="icon-btn" data-act="measDel" data-id="${esc(e.id)}" aria-label="Удалить замеры">${icon('x')}</button>${swClose()}</li>`).join('')}</ul></div></section>`;
}
async function loadPhotos() {
  const pid = S.pid; if (S.photosLoading === pid) return; S.photosLoading = pid;
  const list = (await KV.get('ph:' + pid)) || [];
  for (const p of list) if (!PHURL.has(p.id)) { const b = await KV.get('pb:' + p.id); if (b instanceof Blob) PHURL.set(p.id, URL.createObjectURL(b)); }
  S.photos = { pid, list:list.sort((a, b) => a.d - b.d), cmp:(S.photos && S.photos.pid === pid && S.photos.cmp) || [] }; S.photosLoading = null; render();
}
function shrinkImage(file, max, q) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/jpeg', q); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
function photosHTML() {
  const P = S.photos; if (!P || P.pid !== S.pid) { loadPhotos(); return loadingHTML(); }
  const list = P.list, today = DayUI.date();
  const add = `<div class="panel"><div class="bform">
      <label class="lbl">Дата снимка<input type="date" class="field" id="ph-date" value="${today}" max="${today}"></label>
      <label class="lbl">Ракурс<select class="field" id="ph-side"><option>Спереди</option><option>Сбоку</option><option>Сзади</option></select></label>
      <label class="btn btn-primary" for="ph-file" role="button" tabindex="0">${icon('plus')} Добавить фото</label><input type="file" id="ph-file" accept="image/*" data-ch="phAdd" hidden>
    </div><p class="fine">Фото хранятся только на этом телефоне: они не уходят партнёру и не попадают в резервную копию.</p></div>`;
  if (!list.length) return add + `<div class="sec empty"><h3>Фото «до / после»</h3><p>Снимайте раз в 2–4 недели в одном месте, при одном свете и в одной позе — тогда разница будет видна честно.</p></div>`;
  const pickP = (i, def) => list.find(p => p.id === P.cmp[i]) || def;
  const a = pickP(0, list[0]), b = pickP(1, list[list.length - 1]);
  const wAt = d => { const e = [...S.profile.body].sort((x, y) => Math.abs(x.d - d) - Math.abs(y.d - d))[0]; return e && Math.abs(e.d - d) < 10 * DAY ? nf(e.w, 1) + ' кг' : ''; };
  const fig = (l, p) => `<figure><img src="${PHURL.get(p.id) || ''}" alt="${l}, ${dShort(p.d)}"><figcaption><b>${l}</b> · ${dShort(p.d)}${wAt(p.d) ? ' · ' + wAt(p.d) : ''}</figcaption></figure>`;
  const days = Math.round((b.d - a.d) / DAY);
  const cmp = list.length > 1 && a !== b ? `<section class="sec"><div class="sec-head"><h2 class="h2">До / после</h2><span class="h2">${days} ${plural(days, ['день','дня','дней'])}</span></div><div class="cmp">${fig('До', a)}${fig('После', b)}</div><div class="d4compare"><img src="${PHURL.get(a.id)||''}" alt="До"><img src="${PHURL.get(b.id)||''}" alt="После"></div><input type="range" min="0" max="100" value="50" data-in="photoCompare" aria-label="Граница сравнения"><p class="fine">Нажмите на любое фото ниже, чтобы выбрать его как «до» или «после».</p></section>` : '';
  const grid = `<section class="sec"><div class="sec-head"><h2 class="h2">Все фото · ${list.length}</h2></div><div class="phs">${[...list].reverse().map(p => `<button class="ph" data-act="phOpen" data-id="${esc(p.id)}" data-key="ph-${esc(p.id)}"><img src="${PHURL.get(p.id) || ''}" alt="Фото ${dShort(p.d)}"><span>${dShort(p.d)} ${esc(p.side)}</span></button>`).join('')}</div></section>`;
  return add + cmp + grid;
}

/* ================= sheets ================= */
function openSheet(o) { S.sheets.push({ ...o, key:uid() }); render(); }
function closeSheet() {
  const t = top(); if (!t || (t.gate && !gateOk())) return;
  if (t.type === 'welcome' && !S.meta) { ensureMeta(); saveMeta(); applyAccent(); }
  S.sheets.pop(); render();
}
function sheetHead(title, eyebrow = '') { return `<header class="sheet-head"><div>${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h2 id="sheet-title">${title}</h2></div><button class="icon-btn" data-act="closeSheet" aria-label="Закрыть">${icon('x')}</button></header>`; }
const closeOnly = () => `<header class="sheet-head" style="justify-content:flex-end;padding-bottom:0"><button class="icon-btn" data-act="closeSheet" aria-label="Закрыть">${icon('x')}</button></header>`;
let closeTok = 0;
function renderSheet() {
  const root = $('#sheet-root'), t = top();
  document.body.classList.toggle('gated', !!(t && t.gate));
  if (!t) {
    document.body.classList.remove('locked');
    if (root.firstChild && !root.classList.contains('closing')) {
      root.classList.add('closing'); const tok = ++closeTok;
      setTimeout(() => { if (tok === closeTok && !top()) { root.innerHTML = ''; root.dataset.key = ''; root.classList.remove('closing'); } }, 240);
    }
    return;
  }
  const html = '<div class="grab" aria-hidden="true"></div>' + (SHEETS[t.type] || (() => ''))(t);
  const sheet = root.querySelector('.sheet');
  if (root.dataset.key === t.key && sheet && !root.classList.contains('closing')) {
    const tmp = document.createElement('section'); tmp.innerHTML = html; morphChildren(sheet, tmp);
  } else {
    closeTok++; root.classList.remove('closing');
    root.innerHTML = `<div class="scrim" data-act="closeSheet"></div><section class="sheet"${t.gate ? ' data-gate="1"' : ''} role="dialog" aria-modal="true" aria-labelledby="sheet-title">${html}</section>`;
    root.dataset.key = t.key; bindDrag(root.querySelector('.sheet'));
    countUp(root);
    if (t.type === 'done' && (t.prs || t.lvlUp || (t.newBadges && t.newBadges.length))) setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight * .3, t.lvlUp ? 150 : 100), 450);
  }
  document.body.classList.add('locked');
}
function bindDrag(sheet) {
  if (!sheet || sheet.dataset.gate) return;
  let y0 = null, dy = 0, t0 = 0;
  sheet.addEventListener('pointerdown', e => {
    if (window.matchMedia('(min-width:720px)').matches) return;
    if (!e.target.closest('.grab,.sheet-head') || e.target.closest('button,input,select,textarea')) return;
    y0 = e.clientY; dy = 0; t0 = performance.now(); sheet.style.transition = 'none'; sheet.style.animation = 'none';
    try { sheet.setPointerCapture(e.pointerId); } catch (err) { /* capture unsupported */ }
  });
  sheet.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; });
  const end = () => {
    if (y0 == null) return; y0 = null;
    const fast = dy > 40 && dy / (performance.now() - t0) > .6;
    sheet.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)';
    if (dy > 120 || fast) { sheet.style.transform = 'translateY(105%)'; setTimeout(() => { if (top()) closeSheet(); }, 200); }
    else sheet.style.transform = '';
  };
  sheet.addEventListener('pointerup', end); sheet.addEventListener('pointercancel', end);
}
const SHEETS = {};

SHEETS.pick = sh => {
  const title = sh.mode === 'replace' ? 'Заменить упражнение' : sh.mode === 'tpl' ? 'Упражнения в программу' : 'Добавить упражнения';
  return `${sheetHead(title)}
    <div class="pick-tools"><input id="pick-q" class="field" data-in="pickQ" placeholder="Поиск: жим, тяга, присед…" value="${esc(sh.q)}" autocomplete="off" type="search" aria-label="Поиск упражнения">
    <div class="chips" role="group" aria-label="Группа мышц">${[['all', 'Все'], ...Object.entries(MUSCLES)].map(([k, l]) => `<button class="chip" data-act="pickM" data-m="${k}" aria-pressed="${sh.m === k}">${l}</button>`).join('')}</div><div class="chips" role="group" aria-label="Снаряд">${[['all', 'Любой снаряд'], ...Object.entries(EQUIP)].map(([k, l]) => `<button class="chip" data-act="pickE" data-e="${k}" aria-pressed="${(sh.e || 'all') === k}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div></div>
    <div class="sheet-body" id="pick-list">${pickList(sh)}</div>
    ${sh.mode !== 'replace' ? `<footer class="sheet-foot"><button class="btn btn-primary btn-block" data-act="pickConfirm" id="pick-go"${sh.sel.length ? '' : ' disabled'}>${sh.sel.length ? `Добавить · ${sh.sel.length}` : 'Отметьте упражнения'}</button></footer>` : ''}`;
};
function pickList(sh) {
  const q = sh.q.trim().toLowerCase();
  const list = allExercises().filter(e => (sh.m === 'all' || e.muscle === sh.m) && (!q || e.name.toLowerCase().includes(q) || (MUSCLES[e.muscle] || '').toLowerCase().includes(q)))
    .sort((a, b) => (D.usage[b.id] || 0) - (D.usage[a.id] || 0) || a.name.localeCompare(b.name, 'ru'));
  const rows = list.map(e => { const on = sh.sel.includes(e.id), u = D.usage[e.id] || 0; return `<button class="pick-row${on ? ' on' : ''}" data-key="pk-${esc(e.id)}" data-act="pickToggle" data-id="${esc(e.id)}" aria-pressed="${on}"><span class="pick-name">${esc(e.name)}</span><span class="pick-meta">${MUSCLES[e.muscle] || ''} · ${EQUIP[e.equip] || ''}${u ? ` · ${u} ${plural(u, ['раз','раза','раз'])}` : ''}</span><span class="pick-box">${on ? icon('check') : ''}</span></button>`; }).join('');
  const exact = list.some(e => e.name.toLowerCase() === q);
  let create = '';
  if (sh.creating) {
    create = `<div class="pick-new"><b>Новое упражнение</b><input class="field" id="cr-name" value="${esc(sh.q)}" placeholder="Название" autocomplete="off" aria-label="Название упражнения">
      <div class="pick-new-g"><label class="select"><span class="sr">Группа мышц</span><select class="field" id="cr-m">${Object.entries(MUSCLES).map(([k, l]) => `<option value="${k}"${k === (sh.m !== 'all' ? sh.m : 'chest') ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="select"><span class="sr">Оборудование</span><select class="field" id="cr-e">${Object.entries(EQUIP).map(([k, l]) => `<option value="${k}">${l[0].toUpperCase() + l.slice(1)}</option>`).join('')}</select></label>
      <label class="select"><span class="sr">Что записывать</span><select class="field" id="cr-k">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label></div>
      <button class="btn btn-primary" data-act="pickCreate">Создать упражнение</button></div>`;
  } else if (!exact) {
    create = `<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="pickCreateStart">${icon('plus')} ${q ? `Создать «${esc(sh.q.trim())}»` : 'Создать своё упражнение'}</button>`;
  }
  return (rows || `<p class="muted" style="padding:16px 2px">Ничего не нашлось.</p>`) + create;
}

SHEETS.xm = sh => {
  const w = curW(), x = w && w.exercises[sh.x]; if (!x) return sheetHead('Упражнение');
  const ex = exById(x.ex);
  return `${sheetHead(esc(ex.name), 'Упражнение')}<div class="sheet-body"><div class="menu">
    <button data-act="exNoteOpen">${icon('note')} ${x.note != null ? 'Перейти к заметке' : 'Добавить заметку'}</button>
    <button data-act="exReplace">${icon('swap')} Заменить упражнение</button>
    <button data-act="exMove" data-d="-1"${sh.x === 0 ? ' disabled' : ''}>${icon('up')} Переместить выше</button>
    <button data-act="exMove" data-d="1"${sh.x === w.exercises.length - 1 ? ' disabled' : ''}>${icon('down')} Переместить ниже</button>
    <button class="danger" data-act="exRemove">${icon('trash')} ${sh.confirm ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить из тренировки'}</button>
  </div></div>`;
};

SHEETS.fin = sh => {
  const w = S.active; if (!w) return sheetHead('Тренировка');
  const fw = finalize(clone(w)), st = wStats(fw), prs = livePRs(fw);
  let unticked = 0, empty = 0;
  w.exercises.forEach(x => { const k = exById(x.ex).kind; x.sets.forEach(s => { if (!valid(s, k)) empty++; else if (!s.done) unticked++; }); });
  const prList = [...prs].map(key => { const [xi, si] = key.split(':').map(Number), x = fw.exercises[xi], ex = exById(x.ex); return `<li>${icon('star', 'ic-f')}<span><b>${esc(ex.name)}</b> · ${esc(setLong(x.sets[si], ex.kind))}</span></li>`; }).join('');
  return `${sheetHead('Завершить тренировку', esc(w.title || 'Тренировка'))}<div class="sheet-body">
    <div class="kv k4"><div><b>${fmtClock((Date.now() - w.start) / 1000)}</b><span>время</span></div><div><b>${ton(st.vol)}</b><span>объём</span></div><div><b>${st.sets}</b><span>${plural(st.sets,['подход','подхода','подходов'])}</span></div><div class="${prs.size ? 'is-pr' : ''}"><b>${prs.size}</b><span>${plural(prs.size, ['рекорд','рекорда','рекордов'])}</span></div></div>
    ${prList ? `<ul class="pr-list">${prList}</ul>` : ''}
    <div class="feel"><div class="h2">Как ощущения</div><div class="chips" role="group" aria-label="Ощущения">${FEELS.map(([v, l]) => `<button class="chip" data-act="finFeel" data-v="${v}" aria-pressed="${sh.feel === v}">${l}</button>`).join('')}</div></div>
    <label class="lbl" style="margin-top:16px">Заметка<textarea class="field" id="fin-note" data-in="finNote" placeholder="Сон, самочувствие, что получилось и что нет">${esc(sh.note || '')}</textarea></label>
    ${unticked ? `<p class="fine">${unticked} ${plural(unticked, ['неотмеченный подход','неотмеченных подхода','неотмеченных подходов'])} с данными тоже сохранятся.</p>` : ''}
    ${empty ? `<p class="fine">${empty} ${plural(empty, ['пустой подход','пустых подхода','пустых подходов'])} без данных не сохранятся.</p>` : ''}
  </div><footer class="sheet-foot"><button class="btn" data-act="closeSheet">Продолжить</button><button class="btn btn-primary" data-act="finishSave"${st.sets ? '' : ' disabled'}>Сохранить</button></footer>`;
};

SHEETS.done = sh => {
  const w = S.workouts.find(x => x.id === sh.id); if (!w) return sheetHead('Тренировка сохранена');
  const st = wStats(w), pr = D.prCount[w.id] || 0, marks = D.prSets[w.id] || new Set();
  const prList = [...marks].map(key => { const [xi, si] = key.split(':').map(Number), x = w.exercises[xi], ex = exById(x.ex); return `<li>${icon('star', 'ic-f')}<span><b>${esc(ex.name)}</b> · ${esc(setLong(x.sets[si], ex.kind))}</span></li>`; }).join('');
  const L = levelOf(sh.xpAfter);
  const nb = (sh.newBadges || []).map(id => { const i = BADGES.findIndex(b => b[0] === id); return i >= 0 ? medalHTML(BADGES[i], i, true, true, true) : ''; }).join('');
  return `${closeOnly()}<div class="sheet-body"><div class="done-hero">${(() => { const k = charOf(curProf()), mt = mateOf(S.profile, S.workouts); return charSVG(k, pr || sh.lvlUp ? 'fire' : 'happy', { stage:mt.stage.k, gear:mt.gear }); })()}<h2 id="sheet-title" class="big-title">${sh.lvlUp ? 'Новый уровень' : pr ? 'Новые рекорды' : 'Тренировка завершена'}</h2><p>${esc(w.title || 'Тренировка')} · записано в журнал</p><span class="xp-chip">+${sh.xpGain} XP</span></div>
    <div class="kv k4"><div><b ${cnt(st.dur, 'dur')}>${fmtDur(st.dur)}</b><span>время</span></div><div><b ${cnt(st.vol, 'ton')}>${ton(st.vol)}</b><span>объём</span></div><div><b ${cnt(st.sets, 'int')}>${st.sets}</b><span>${plural(st.sets,['подход','подхода','подходов'])}</span></div><div class="${pr ? 'is-pr' : ''}"><b ${cnt(pr, 'int')}>${pr}</b><span>${plural(pr, ['рекорд','рекорда','рекордов'])}</span></div></div>
    <div class="lvl-up">${sh.lvlUp ? `<p class="lvl-new">Уровень ${L.k} · ${esc(L.title)}</p>` : ''}<div class="lvl">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">${L.cur}/${L.need} XP</span></div></div>
    ${nb ? `<div class="sblock" style="border:0;padding-bottom:0"><b>Новые достижения</b><div class="medal-list">${nb}</div></div>` : ''}
    ${(sh.newQuests || []).length ? `<div class="sblock" style="border:0;padding-bottom:0"><b>Задания недели</b><ul class="pr-list news">${sh.newQuests.map(t => `<li>${icon('check')}<span><b>${esc(t)}</b> · +${QXP} XP</span></li>`).join('')}</ul></div>` : ''}
    ${prList ? `<ul class="pr-list">${prList}</ul>` : ''}${doneChestHTML(w)}${workoutMapHTML(w)}</div>
    <footer class="sheet-foot">${doneChestBtn(w)}</footer>`;
};

function doneChestInfo(w) { const cs = chestState(), ch = cs.all.find(x => x.id === w.id); return { cs, ch, open:!!(ch && cs.op[ch.id]) }; }
function doneChestHTML(w) {
  const { cs, ch, open } = doneChestInfo(w), it = open ? ITEM[cs.op[ch.id]] : null;
  if (ch) return `<div class="done-chest">${chestSVG(ch.gold ? 'gold' : 'std', !!it, it ? it.r : 'c')}<span><b>${it ? 'Сундук открыт' : ch.gold ? 'Золотой сундук!' : 'Сундук за тренировку'}</b>${it ? esc(it.n) : ch.gold ? 'Все задания недели выполнены — внутри минимум редкая вещь.' : ch.prs ? 'Рекорд поднял шанс редкой вещи.' : 'Внутри — вещь для напарника.'}</span></div>`;
  const reason = wStats(w).sets < CH_MIN_SETS ? `Сундук даётся за тренировку от ${CH_MIN_SETS} рабочих подходов.` : 'Сундук за этот день уже получен — следующий завтра.';
  return `<p class="fine">${reason}</p>`;
}
function doneChestBtn(w) {
  const { ch, open } = doneChestInfo(w);
  if (ch && !open) return `<button class="btn" data-act="closeSheet">Готово</button><button class="btn btn-primary" data-act="chestOpenFor" data-id="${esc(ch.id)}">${icon('chest')} Открыть сундук</button>`;
  return `<button class="btn" data-act="doneDetail">Подробнее</button><button class="btn btn-primary" data-act="closeSheet">Готово</button>`;
}
SHEETS.awards = () => {
  const st = gameStats(), xp = totalXP(st), L = levelOf(xp), un = new Set(unlockedBadges(st));
  const order = BADGES.map((b, i) => [b, i]).filter(([b]) => b[0] !== 'pair' || pairOn() || un.has('pair')).sort((a, b) => (un.has(b[0][0]) ? 1 : 0) - (un.has(a[0][0]) ? 1 : 0));
  return `${sheetHead('Уровень и достижения', `${xp} XP всего`)}<div class="sheet-body">
    <div class="lvl" style="margin-top:0">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">ещё ${L.need - L.cur} XP</span></div>
    <p class="fine">Опыт: 40 за тренировку, по 2 за рабочий подход (до 40), 15 за рекорд, 60 за неделю с выполненной целью, ${QXP} за задание недели (+${QBONUS} за все три), 30 за каждое достижение и 10 за день, когда все добавки приняты по плану.</p>
    ${rankLadder(L.k, xp)}<div class="sblock"><b>Достижения · ${un.size} из ${order.length}</b><div class="medal-list">${order.map(([b, i]) => medalHTML(b, i, un.has(b[0]), false, true)).join('')}</div></div>
  </div>`;
};

SHEETS.ph = sh => {
  const p = S.photos && S.photos.list.find(x => x.id === sh.id); if (!p) return `${sheetHead('Фото')}<div class="sheet-body"><p class="muted">Фото удалено.</p></div>`;
  return `${sheetHead('Фото', dayMonth(p.d))}<div class="sheet-body"><img class="ph-big" src="${PHURL.get(p.id) || ''}" alt="Фото ${dayMonth(p.d)}"></div>
    <footer class="sheet-foot"><button class="btn" data-act="phCmp" data-id="${esc(p.id)}" data-i="0">Сделать «до»</button><button class="btn" data-act="phCmp" data-id="${esc(p.id)}" data-i="1">Сделать «после»</button><button class="btn ${sh.confirm ? 'btn-danger' : 'btn-danger-soft'}" data-act="phDel" data-id="${esc(p.id)}">${icon('trash')} ${sh.confirm ? 'Точно удалить' : 'Удалить'}</button></footer>`;
};

SHEETS.disc = () => `${sheetHead('Отменить тренировку?')}<div class="sheet-body"><p style="color:var(--ink-2)">Все подходы этой тренировки удалятся, в журнал она не попадёт. Вернуть будет нельзя.</p></div><footer class="sheet-foot"><button class="btn" data-act="closeSheet">Назад</button><button class="btn btn-danger" data-act="discardConfirm">Удалить тренировку</button></footer>`;

SHEETS.wd = sh => {
  const rm = sh.sid ? S.remote[sh.sid] : null, Dx = rm ? rdFor(sh.sid) : D;
  const w = (rm ? rm.workouts : S.workouts).find(x => x.id === sh.id);
  if (!w) return `${sheetHead('Тренировка')}<div class="sheet-body"><p class="muted">Эта тренировка удалена.</p></div>`;
  const st = wStats(w), marks = Dx.prSets[w.id] || new Set(), d = new Date(w.start), pr = Dx.prCount[w.id] || 0;
  const kg = rm ? [] : kudosFor(w.id);
  const feel = FEELS.find(f => f[0] === w.feel);
  const exs = w.exercises.map((x, xi) => {
    const ex = exById(x.ex); let n = 0;
    const rows = x.sets.map((s, si) => { if (!valid(s, ex.kind)) return ''; if (!s.warm) n++; const isPr = marks.has(xi + ':' + si); const e = ex.kind === 'wr' && !s.warm ? e1rm(num(s.w) || 0, num(s.r) || 0) : 0; return `<div class="wd-set${isPr ? ' pr' : ''}"><span class="set-n${s.warm ? ' warm' : ''}">${s.warm ? 'Р' : n}</span><span>${esc(setLong(s, ex.kind))}${s.rir != null && !s.warm ? ` <span class="muted">· запас ${s.rir >= 3 ? '3+' : s.rir}</span>` : ''}</span><span class="e1">${isPr ? `<span class="pr-chip">${icon('star', 'ic-f')}PR</span> ` : ''}${e ? 'e1RM ' + nf(e, 1) : ''}</span></div>`; }).join('');
    return `<div class="wd-ex"><h3><span>${esc(ex.name)}</span><small>${esc(xSummary(x, ex.kind))}</small></h3>${x.note ? `<p class="wd-note" style="margin:0 0 8px">${esc(x.note)}</p>` : ''}<div class="wd-sets">${rows}</div></div>`;
  }).join('');
  return `${sheetHead(esc(w.title || 'Тренировка'), `${rm ? esc(rm.name || 'Партнёр') + ' · ' : ''}${WD_FULL[d.getDay()]}, ${dayMonth(w.start)} · ${hm(w.start)}–${hm(w.end)}`)}
    <div class="sheet-body">
      <div class="kv k4"><div><b>${fmtDur(st.dur)}</b><span>время</span></div><div><b>${ton(st.vol)}</b><span>объём</span></div><div><b>${st.sets}</b><span>${plural(st.sets,['подход','подхода','подходов'])}</span></div><div class="${pr ? 'is-pr' : ''}"><b>${pr}</b><span>${plural(pr, ['рекорд','рекорда','рекордов'])}</span></div></div>
      <div class="wd-meta" style="margin-top:12px">${feel ? `<span>Ощущения: <b>${feel[1]}</b></span>` : ''}<span>+${workoutXP(w, Dx)} XP</span>${kg.map(k => `<span class="kd-got">${icon(k.t, k.t === 'flame' ? '' : 'ic-f')}</span><span>${esc(k.m.name || 'Партнёр')}</span>`).join('')}</div>
      ${w.note ? `<p class="wd-note">${esc(w.note)}</p>` : ''}
      ${workoutMapHTML(w)}
      ${exs}
    </div>
    ${rm ? `<div class="wd-actions" style="grid-template-columns:1fr auto;align-items:center"><span class="fine" style="margin:0">Поддержите реакцией</span>${kudosBtns(rm.id, w.id)}</div>` : `<div class="wd-actions">
      <button class="btn" data-act="wRepeat">${icon('repeat')} Повторить</button>
      <button class="btn" data-act="wAsTpl">${icon('save')} В программы</button>
      <button class="btn" data-act="wEdit">${icon('edit')} Изменить</button>
      <button class="btn ${sh.confirm ? 'btn-danger' : 'btn-danger-soft'}" data-act="wDel">${icon('trash')} ${sh.confirm ? 'Точно удалить' : 'Удалить'}</button>
    </div>`}`;
};

SHEETS.tpl = sh => {
  const d = sh.draft;
  const items = d.items.map((it, i) => { const ex = exById(it.ex); const unit = ex.kind === 'time' ? 'сек' : ex.kind === 'cardio' ? 'мин' : 'повт'; return `${swOpen('ti', i)}<div class="tpl-item"><div class="tpl-ex"><b>${esc(ex.name)}</b><span>${MUSCLES[ex.muscle] || ''}</span></div>
    <div class="stepper"><button data-act="tplSets" data-i="${i}" data-d="-1" aria-label="Меньше подходов">−</button><span>${it.sets}×</span><button data-act="tplSets" data-i="${i}" data-d="1" aria-label="Больше подходов">+</button></div>
    <label class="tpl-rw"><input class="field tpl-r" id="tpl-r-${i}" data-in="tplReps" data-i="${i}" inputmode="${d.panteraDay && unit === 'повт' ? 'text' : 'numeric'}" autocomplete="off" value="${esc(it.reps ?? '')}" placeholder="—" aria-label="Цель, ${unit}"><span>${unit}</span></label>
    <button class="icon-btn" data-act="tplItemDel" data-i="${i}" aria-label="Убрать упражнение">${icon('x')}</button></div>${swClose()}`; }).join('');
  return `${sheetHead(sh.isNew ? 'Новая программа' : 'Программа')}<div class="sheet-body">
    <label class="lbl">Название<input class="field" id="tpl-name" data-in="tplName" value="${esc(d.name)}" placeholder="Например, Верх А или Ноги и ягодицы" autocomplete="off"></label>
    ${items ? `<div class="tpl-items">${items}</div>` : `<p class="fine" style="margin:14px 0">Добавьте упражнения и задайте число подходов и целевые повторы — они станут подсказками в тренировке.</p>`}
    <button class="btn btn-add" data-act="tplAddEx">${icon('plus')} Добавить упражнения</button>
  </div><footer class="sheet-foot">${sh.isNew ? '' : `<button class="btn ${sh.confirm ? 'btn-danger' : 'btn-danger-soft'}" data-act="tplDel">${sh.confirm ? 'Точно удалить' : 'Удалить'}</button>`}<button class="btn btn-primary" data-act="tplSave">Сохранить</button></footer>`;
};

const colorDots = (sel, act) => `<div class="cdots" role="group" aria-label="Цвет">${Object.entries(COLORS).map(([k, c]) => `<button class="cdot" style="--c:${c[isLight() ? 0 : 1]}" title="${c[4]}" data-act="${act}" data-c="${k}" aria-pressed="${sel === k}" aria-label="${c[4]}"></button>`).join('')}</div>`;

SHEETS.prof = sh => {
  const ps = profiles(), cur = curProf();
  const rows = ps.map(p => {
    const s = weekSummary(p.id === S.pid ? S.workouts : (S.store[p.id] && S.store[p.id].workouts));
    const sub = s.n ? `${s.n} ${plural(s.n, ['тренировка','тренировки','тренировок'])} на этой неделе` : 'на этой неделе пока без тренировок';
    return `<button class="prow${p.id === S.pid ? ' on' : ''}" data-key="pf-${esc(p.id)}" data-act="switchProf" data-id="${esc(p.id)}">${ava(p, 'lg')}<span><b>${esc(pname(p))}</b><small>${esc(sub)}</small></span>${p.id === S.pid ? `<span class="tick">${icon('check')}</span>` : '<span></span>'}</button>`;
  }).join('');
  return `${sheetHead('Профили')}<div class="sheet-body">
    <div class="prof-list">${rows}</div>
    ${sh.adding ? `<div class="pform"><b>Новый профиль</b><label class="lbl">Имя<input class="field" id="np-name" data-in="npName" value="${esc(sh.newName)}" placeholder="Имя" autocomplete="off" maxlength="24"></label><div class="lbl">Цвет${colorDots(sh.newColor, 'npColor')}</div><div style="display:flex;gap:8px"><button class="btn" data-act="profAddCancel">Отмена</button><button class="btn btn-primary" style="flex:1" data-act="profCreate">Создать профиль</button></div></div>`
      : `<button class="btn btn-add" style="margin-top:10px" data-act="profAddStart">${icon('plus')} Добавить профиль</button>`}
    <div class="sblock" style="margin-top:8px"><b>Профиль «${esc(pname(cur))}»</b>
      <label class="lbl">Имя<input class="field" id="cp-name" data-ch="cpName" value="${esc(cur.name || '')}" placeholder="Как вас зовут?" autocomplete="off" maxlength="24"></label>
      <div class="lbl" style="margin-top:12px">Цвет${colorDots(cur.color, 'cpColor')}</div>
      <div class="lbl" style="margin-top:12px">Напарник${charPicker(charOf(cur), 'cpChar')}</div>
      <div class="lbl" style="margin-top:12px">Тело на карте мышц${bodySeg()}</div>
      <button class="btn btn-sm" style="margin-top:12px" data-act="ward">${icon('shirt')} Гардероб · ${collOf(S.profile, S.workouts).uniq} из ${ITEMS.length}</button>
      ${cur.id !== 'main' ? `<button class="btn btn-sm ${sh.confirm ? 'btn-danger' : 'btn-danger-soft'}" style="margin-top:14px" data-act="profDel">${icon('trash')} ${sh.confirm ? 'Удалить профиль и все его тренировки' : 'Удалить профиль'}</button>` : ''}
    </div>
    <p class="fine">Профили нужны, если вы тренируетесь с одного телефона вдвоём: у каждого свой журнал, рекорды, уровень и цвет. Если у каждого свой телефон — просто установите приложение на оба.</p>
  </div>`;
};

const charPicker = (sel, act) => `<div class="chars" role="group" aria-label="Напарник">${CHAR_ORDER.map(k => `<button class="chp" data-act="${act}" data-c="${k}" aria-pressed="${sel === k}">${charSVG(k, sel === k ? 'happy' : 'calm', { still:sel !== k })}<span>${CHARS[k].name}</span></button>`).join('')}</div>`;
SHEETS.welcome = sh => `${closeOnly()}<div class="sheet-body">
  <div class="welcome-hero">${charSVG(sh.char || 'cat', 'happy')}<h2 id="sheet-title" class="big-title">Добро пожаловать</h2><p>Дневник тренировок: подходы, рекорды, задания недели и прогресс. Всё хранится на этом устройстве и работает без интернета.</p></div>
  ${accOf() ? '' : `<button class="btn btn-sm btn-g wl-login" data-act="welcomeLogin">${icon('cloud')} Уже есть аккаунт? Войти</button>`}
  <label class="lbl">Как вас зовут?<input class="field" id="wl-name" data-in="wlName" value="${esc(sh.name)}" placeholder="Имя" autocomplete="off" maxlength="24" enterkeyhint="done"></label>
  <div class="lbl" style="margin-top:14px">Напарник${charPicker(sh.char || 'cat', 'wlChar')}</div>
  <div class="lbl" style="margin-top:14px">Цвет${colorDots(sh.color, 'wlColor')}</div>
  <div class="lbl" style="margin-top:14px">Как тренируетесь${modeSeg('wlMode')}</div>
  ${sh.mode === 'pair' ? `<div class="hint">${icon('users')}<span><b>С партнёром — даже в разных залах.</b> После старта нажмите «Подключить» на главном экране: будете видеть тренировки друг друга и переписываться.</span></div>` : `<p class="fine">Партнёра можно подключить позже в настройках.</p>`}
</div><footer class="sheet-foot"><button class="btn btn-primary btn-lg btn-block" data-act="welcomeSave">Начать</button></footer>`;

SHEETS.news = () => { const k = charOf(curProf()), mt = mateOf(S.profile, S.workouts), n = chestState().closed.length;
  return `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  <div style="display:grid;place-items:center;margin-bottom:10px">${mateCell(k, 'happy', { stage:mt.stage.k, gear:mt.gear }, 'mate-g')}</div>
  <ul class="pr-list news">
    <li>${icon('up')}<span><b>Напарник растёт</b> — пять стадий от малыша до легенды. Сейчас: ${stName(mt.stage, k).toLowerCase()}, тренировок: ${S.workouts.length}</span></li>
    <li>${icon('heart')}<span><b>Сытость</b> — после тренировки 100%, два дня отдыха без потерь. На болезнь и отпуск есть заморозка в настройках</span></li>
    <li>${icon('chest')}<span><b>Сундуки</b> — после тренировки от ${CH_MIN_SETS} подходов. Рекорды повышают шанс редкой вещи, идеальная неделя даёт золотой сундук</span></li>
    <li>${icon('shirt')}<span><b>Гардероб</b> — 60 вещей и фонов. Нажмите на напарника, чтобы переодеть. Партнёр видит обновки</span></li>
    <li>${icon('pill')}<span><b>Добавки</b> — новая вкладка: свой план приёма, галочки, курсы и запас. Видите только вы</span></li>
    <li>${icon('sound')}<span><b>Звуки</b> — подходы, отсчёт отдыха, рекорды, сундуки и голос напарника. Настраиваются в настройках</span></li>
    <li>${icon('user')}<span><b>Один или с партнёром</b> — сейчас: «${pairOn() ? 'С партнёром' : 'Один'}». Меняется в настройках</span></li>
  </ul>
  ${n ? `<p class="fine">Прошлые тренировки уже превратились в открытые сундуки. А ещё вас ждут ${n} ${plural(n, ['сундук','сундука','сундуков'])} в подарок.</p>` : ''}
</div><footer class="sheet-foot">${n ? `<button class="btn" data-act="closeSheet">Позже</button><button class="btn btn-primary" data-act="chestOpenNext">${icon('chest')} Открыть сундуки</button>` : `<button class="btn btn-primary btn-block" data-act="closeSheet">Готово</button>`}</footer>`; };

SHEETS.help = () => `${sheetHead('Как пользоваться')}<div class="sheet-body help">
  <h3>1. Установите на телефон</h3>
  <p><b>iPhone:</b> откройте ссылку в Safari → кнопка «Поделиться» (квадрат со стрелкой) → «На экран “Домой”» → «Добавить».</p>
  <p><b>Android:</b> откройте ссылку в Chrome → меню ⋮ → «Установить приложение» (или «Добавить на главный экран»).</p>
  <p>После установки «Подход» открывается с иконки, работает без интернета и не зависит ни от каких аккаунтов.</p>
  <h3>2. В зале</h3>
  <ol><li>Нажмите «Начать тренировку» или «Начать» у программы.</li><li>Серые цифры в полях — ваш прошлый результат. Сделали так же — просто жмите галочку. Сделали больше — впишите новые цифры.</li><li>Нажмите на номер подхода, чтобы отметить его как разминочный («Р») — он не идёт в статистику.</li><li>Кнопка «Разминка» в упражнении добавит разминочные подходы к рабочему весу: пустой гриф, около 50, 75 и 90% от рабочего.</li><li>После подхода отметьте запас — сколько ещё могли сделать. По нему подсказка предложит вес на следующую тренировку.</li><li>После галочки сам запускается таймер отдыха. Его длительность меняется в настройках.</li><li>В конце — «Завершить»: тренировка попадёт в журнал, начислится опыт, а задания недели продвинутся.</li></ol>
  <h3>3. Программы</h3>
  <p>Удачную тренировку сохраните кнопкой «В программы» в журнале — в следующий раз начнёте её в одно касание.</p>
  <h3>4. Резервная копия — важно</h3>
  <p>Данные хранятся только на этом устройстве. Раз в пару недель нажимайте <b>Настройки → Резервная копия → Сохранить</b> и отправляйте файл себе в «Избранное» в Telegram, в Google Диск или «Файлы». При смене телефона установите приложение заново и нажмите «Восстановить из файла».</p>
  <h3>5. С партнёром, даже в разных залах (по желанию)</h3>
  <p>Сначала выберите <b>Настройки → Как тренируетесь → С партнёром</b>.</p>
  <ol><li>Один человек открывает <b>Настройки → Синхронизация → Настроить → «Я настраиваю первым»</b> и создаёт бесплатный ключ на GitHub (приложение подскажет, куда нажать).</li><li>Затем нажимает «Код для партнёра» и отправляет код второму.</li><li>Второй открывает <b>Настройки → Синхронизация → Настроить → «У меня есть код»</b> и вставляет его.</li></ol>
  <p>После этого на главной появится «Неделя вместе»: тренировки, рекорды и уровень партнёра, а ещё реакции — огонь, сердце и звезда. Обмен идёт, когда есть интернет, а в зале всё работает и без него. Синхронизация заодно служит облачной копией: на новом телефоне подключитесь тем же кодом и выберите «Это мой профиль — …». Если код вам прислал партнёр, всегда выбирайте «Я новый участник».</p>
  <h3>6. Один телефон на двоих</h3>
  <p>Добавьте второй профиль: нажмите на кружок с буквой вверху. У каждого профиля свой напарник, гардероб и добавки.</p>
  <h3>7. Напарник и сундуки</h3>
  <p>Напарник растёт с каждой тренировкой: малыш, юный, взрослый, атлет и легенда. Сытость — 100% после тренировки, первые два дня отдыха она не падает, потом снижается на 20% в день. Болеете или в отпуске — включите <b>Настройки → Заморозка</b>.</p>
  <p>За тренировку от ${CH_MIN_SETS} рабочих подходов дают сундук (один в день) с вещью для напарника. Рекорд повышает шанс редкой вещи, все три задания недели — золотой сундук. Повторы превращаются в искры: 100 искр — обычная вещь на выбор, 300 — редкая. Нажмите на напарника, чтобы открыть гардероб.</p>
  <h3>8. Добавки</h3>
  <p>Во вкладке «Добавки» составьте свой план: доза, время приёма, дни недели, курс и запас. Отмечайте приём галочкой — за полный день +10 XP. План личный и партнёру не передаётся.</p>
</div>`;

SHEETS.sync = sh => {
  if (sh.step === 'create') return `${sheetHead('Общее пространство')}<div class="sheet-body">
    <p style="color:var(--ink-2);font-size:14px;margin-bottom:14px">Тренировки будут храниться в секретном хранилище на вашем GitHub. Это бесплатно и навсегда. Нужен ключ доступа — его создаёт GitHub.</p>
    <ol class="steps">
      <li><span><b>Откройте GitHub</b> — название ключа и галочка «gist» уже будут заполнены.<br><a class="btn btn-sm btn-soft" style="margin-top:8px" href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Podhod%20sync" target="_blank" rel="noopener">${icon('key')} Создать ключ на GitHub</a></span></li>
      <li><span>В поле <b>Expiration</b> выберите <b>No expiration</b>, внизу нажмите <b>Generate token</b> и скопируйте ключ — он начинается с <b>ghp_</b>.</span></li>
      <li><span>Вставьте ключ сюда и нажмите «Подключить».</span></li>
    </ol>
    <input class="field mono" style="margin-top:14px" id="sync-token" data-in="syncToken" value="${esc(sh.token || '')}" placeholder="ghp_…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Ключ доступа GitHub">
    ${sh.err ? `<p class="err">${esc(sh.err)}</p>` : ''}
  </div><footer class="sheet-foot"><button class="btn" data-act="syncStep" data-step="">Назад</button><button class="btn btn-primary" data-act="syncCreate"${sh.busy ? ' disabled' : ''}>${sh.busy ? 'Подключаю…' : 'Подключить'}</button></footer>`;
  if (sh.step === 'join') return `${sheetHead('Подключиться по коду')}<div class="sheet-body">
    <p style="color:var(--ink-2);font-size:14px;margin-bottom:12px">Попросите партнёра открыть у себя <b>Настройки → Синхронизация → Код для партнёра</b> и прислать вам код. Вставьте его сюда.</p>
    <textarea class="field mono" id="sync-code" data-in="syncCode" rows="4" placeholder="PDH1-…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Код партнёра">${esc(sh.code || '')}</textarea>
    ${sh.err ? `<p class="err">${esc(sh.err)}</p>` : ''}
  </div><footer class="sheet-foot"><button class="btn" data-act="syncStep" data-step="">Назад</button><button class="btn btn-primary" data-act="syncJoin"${sh.busy ? ' disabled' : ''}>${sh.busy ? 'Подключаю…' : 'Подключиться'}</button></footer>`;
  if (sh.step === 'pick') return `${sheetHead('Кто вы?')}<div class="sheet-body">
    <p style="color:var(--ink-2);font-size:14px;margin-bottom:14px">Если код вам прислал партнёр — нажмите <b>«Я новый участник»</b>. У каждого будет свой профиль, и вы будете видеть тренировки друг друга.</p>
    <div class="choice"><button class="pri" data-act="syncPickNew">${icon('plus')}<span><b>Я новый участник</b><small>Создать мой профиль рядом с партнёром</small></span></button></div>
    <p class="fine" style="margin:20px 0 8px">Только если вы переносите <b>свой</b> профиль со старого телефона:</p>
    <div class="choice">${(sh.members || []).map(m => `<button data-act="syncPickAsk" data-sid="${esc(m.id)}">${ava(m, 'lg')}<span><b>Это мой профиль — ${esc(m.name || 'без имени')}</b><small>${m.workouts.length} ${plural(m.workouts.length, ['тренировка','тренировки','тренировок'])}${m.updated ? ` · обновлялся ${agoText(m.updated)}` : ''}</small></span></button>`).join('')}</div>
  </div>`;
  if (sh.step === 'confirm') {
    const m = (sh.members || []).find(x => x.id === sh.sid) || {}, nm = esc(m.name || 'без имени'), fresh = m.updated && Date.now() - m.updated < 2 * DAY;
    return `${sheetHead(`Вы — ${nm}?`)}<div class="sheet-body">
    <p style="color:var(--ink-2);font-size:14px;margin-bottom:12px">Этот телефон станет ещё одним телефоном участника «${nm}»: его тренировки перенесутся сюда, и дальше оба телефона будут писать в один профиль.</p>
    <div class="banner warn" style="margin-top:0"><div class="banner-t">${icon('users')}<span><b>Если «${nm}» — ваш партнёр, вернитесь и выберите «Я новый участник».</b> Иначе вы окажетесь в одном профиле и не увидите друг друга.${fresh ? ` Этот профиль обновлялся ${agoText(m.updated)} — похоже, им сейчас пользуются на другом телефоне.` : ''}</span></div></div>
  </div><footer class="sheet-foot"><button class="btn" data-act="syncPickMe" data-sid="${esc(m.id || '')}">Да, я — ${nm}</button><button class="btn btn-primary" data-act="syncPickNew">Я новый участник</button></footer>`;
  }
  return `${sheetHead('Синхронизация с партнёром')}<div class="sheet-body">
    <p style="color:var(--ink-2);font-size:14px;margin-bottom:14px">Телефоны будут видеть тренировки, рекорды и уровни друг друга, даже если вы ходите в разные залы. Без интернета всё работает как обычно — обмен произойдёт, когда появится связь.</p>
    <div class="choice">
      <button data-act="syncStep" data-step="create">${icon('cloud')}<span><b>Я настраиваю первым</b><small>Создать общее пространство на своём GitHub (бесплатно)</small></span></button>
      <button data-act="syncStep" data-step="join">${icon('link')}<span><b>У меня есть код от партнёра</b><small>Подключиться к уже созданному пространству</small></span></button>
    </div>
  </div>`;
};

SHEETS.invite = () => `${sheetHead('Код для партнёра')}<div class="sheet-body">
  <p style="color:var(--ink-2);font-size:14px">Отправьте этот код второму человеку. На его телефоне: <b>Настройки → Синхронизация → Настроить → «У меня есть код»</b>.</p>
  <textarea class="field mono" id="inv-code" readonly rows="4" style="margin-top:12px;font-size:12px">${esc(inviteCode())}</textarea>
  <p class="fine">В коде — ключ к вашим общим тренировкам. Отправляйте его только партнёру. Отозвать доступ можно на GitHub: Settings → Developer settings → Personal access tokens.</p>
</div><footer class="sheet-foot"><button class="btn" data-act="copyCode">Скопировать</button>${navigator.share ? `<button class="btn btn-primary" data-act="shareCode">${icon('share')} Отправить</button>` : ''}</footer>`;

SHEETS.friend = sh => {
  const m = S.remote[sh.sid]; if (!m) return `${sheetHead('Партнёр')}<div class="sheet-body"><p class="muted">Нет данных.</p></div>`;
  const c = ctxRemote(sh.sid), st = gameStats(c), L = levelOf(totalXP(st, c)), wk = weekSummary(m.workouts), streak = goalStreak(c).n, qd = questsFor(c, weekStart(Date.now())).filter(x => x.done).length;
  const live = m.live && Date.now() - m.live.start < 4 * 3600e3;
  const body = (m.profile.body || []).slice().sort((a, b) => b.d - a.d)[0];
  return `${sheetHead(esc(m.name || 'Партнёр'), live ? 'Сейчас тренируется' : (m.workouts[0] ? 'Последняя тренировка ' + relDays(m.workouts[0].start) : 'Пока без тренировок'))}<div class="sheet-body">
    ${(() => { const mt = mateOf(c.profile, m.workouts), sat = satietyOf(m.workouts, c.profile.freeze), fz = frozenNow(c.profile.freeze), nx = STAGES[mt.stage.k + 1], k = charOf(m);
      return `<div class="fr-top" style="--accent:${pcolor(m)}">${mateCell(k, mateMood(m.workouts, c.profile.goal, live, c.profile.freeze), { color:pcolor(m), stage:mt.stage.k, gear:mt.gear, label:mateName(k) }, 'mate-f')}<div><div class="stg">${esc(mateName(k))} · ${stName(mt.stage, k)}<small>${nx ? `до «${stName(nx, k)}» ${nx.from - m.workouts.length}` : 'высшая стадия'}</small></div>${satHTML(sat, fz)}<p class="fine" style="margin:0">Гардероб: <b style="color:var(--ink)">${mt.coll.uniq} из ${ITEMS.length}</b></p></div></div>`; })()}
    <div class="lvl" style="margin-top:0;--accent:${col(m)[1]}">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%;background:${col(m)[0]}"></i></span></span><span class="lvl-xp">${L.cur}/${L.need} XP</span></div>
    <div class="kv k4" style="margin-top:12px"><div><b>${wk.n}</b><span>на этой неделе</span></div><div><b>${streak}</b><span>серия, недель</span></div><div><b>${m.workouts.length}</b><span>всего</span></div><div class="is-pr"><b>${c.D.prEvents.length}</b><span>рекордов</span></div></div>
    <p class="fine">Задания недели: <b style="color:var(--ink)">${qd} из 3</b></p>
    ${body ? `<p class="fine">Вес тела: <b style="color:var(--ink)">${nf(body.w, 1)} кг</b> · ${dShort(body.d)}</p>` : ''}
    <div class="sblock" style="border:0"><b>Последние тренировки</b>${m.workouts.length ? m.workouts.slice(0, 12).map(w => feedRow(m, w, false)).join('') : '<p class="fine">Здесь появятся тренировки.</p>'}</div>
  </div>`;
};

SHEETS.set = () => {
  const p = S.profile, m = S.meta || {}, th = m.theme || 'auto';
  const lastB = m.lastBackup ? relDays(m.lastBackup) : 'ещё не было';
  const canShare = !!(navigator.canShare && window.File);
  return `${sheetHead('Настройки', esc(pname(curProf())))}<div class="sheet-body">
    <div class="srow"><div class="srow-t"><b>Как пользоваться</b><span>Установка, работа в зале, резервные копии</span></div><button class="btn btn-sm" data-act="help">${icon('help')} Открыть</button></div>
    ${accountRowHTML()}
    <div class="sblock"><b>Оформление</b><div class="seg" role="group" aria-label="Оформление">${[['noir', 'Мрак'], ['color', 'Цветное']].map(([k, l]) => `<button data-act="setLook" data-v="${k}" aria-pressed="${lookOf() === k}">${l}</button>`).join('')}</div>
      ${lookOf() === 'noir' ? `<div class="lbl" style="margin-top:12px">Акцент${`<div class="cdots" role="group" aria-label="Акцент">${Object.entries(NOIR_ACC).map(([k, c]) => `<button class="cdot" style="--c:${c[isLight() ? 0 : 1]}" title="${c[4]}" data-act="setNoirAcc" data-c="${k}" aria-pressed="${((S.meta && S.meta.noirAcc) || 'bone') === k}" aria-label="${c[4]}"></button>`).join('')}</div>`}</div>` : `<div class="lbl" style="margin-top:12px">Цвет${colorDots(curProf().color, 'cpColor')}</div>`}
      ${lookOf() === 'noir' ? `<div class="srow" style="border:0;padding:12px 0 0"><div class="srow-t"><b>Чисто чёрный фон</b><span>Для OLED-экранов: фон ровно чёрный, экономит заряд. Только в тёмной теме</span></div><button class="switch" role="switch" aria-checked="${!!(S.meta && S.meta.oled)}" aria-label="Чисто чёрный фон" data-act="toggleOled"></button></div>` : ''}
      <div class="lbl" style="margin-top:12px">Тема${`<div class="seg" role="group" aria-label="Тема">${[['auto', 'Как в системе'], ['dark', 'Тёмная'], ['light', 'Светлая']].map(([k, l]) => `<button data-act="setTheme" data-v="${k}" aria-pressed="${((S.meta && S.meta.theme) || 'auto') === k}">${l}</button>`).join('')}</div>`}</div></div>
    <div class="sblock"><b>Как тренируетесь</b>${modeSeg('setMode')}<p class="fine" style="margin-top:8px">${syncCfg() ? 'Синхронизация включена, поэтому режим «С партнёром». Чтобы тренироваться одному, отключите её ниже.' : pairOn() ? 'Видны чат, «Неделя вместе» и подключение партнёра.' : 'Всё для одного: без чата и предложений подключить партнёра. Переключить можно в любой момент.'}</p></div>
    <div class="sblock"${pairOn() ? '' : ' style="display:none"'}><b>Синхронизация с партнёром</b>${syncCfg() ? `
      ${clashHTML(true)}<p class="fine" style="margin:0 0 10px;${S.sync.status === 'error' ? 'color:var(--bad)' : ''}">${esc(syncStatusText())}${Object.keys(S.remote).length ? ` · с вами: ${Object.values(S.remote).map(r => esc(r.name || 'партнёр')).join(', ')}` : ' · партнёр ещё не подключился'}</p>
      <div class="row"><button class="btn btn-sm btn-primary" data-act="syncInvite">${icon('link')} Код для партнёра</button><button class="btn btn-sm" data-act="syncRefresh">${icon('repeat')} Обновить</button><button class="btn btn-sm btn-danger-soft" data-act="syncOff">${S.syncOffConfirm ? 'Точно отключить?' : 'Отключить'}</button></div>
      <div class="srow" style="border:0;padding-bottom:0"><div class="srow-t"><b>Показывать вес и замеры</b><span>Партнёр увидит ваш вес тела и замеры. Фото не передаются никогда</span></div><button class="switch" role="switch" aria-checked="${shareBodyOn()}" aria-label="Показывать вес тела партнёру" data-act="toggleShareBody"></button></div>`
      : cloudPairHTML()}</div>
    <div class="srow"><div class="srow-t"><b>Профили на этом телефоне</b><span>${profiles().length > 1 ? profiles().map(pname).join(', ') : 'Если тренируетесь вдвоём с одного телефона'}</span></div><button class="btn btn-sm" data-act="profiles">${icon('users')} Открыть</button></div>
    <div class="sblock"><b>Цель на неделю</b><div class="seg" role="group" aria-label="Цель на неделю">${[1, 2, 3, 4, 5, 6].map(v => `<button data-act="setGoal" data-v="${v}" aria-pressed="${p.goal === v}">${v}</button>`).join('')}</div><p class="fine" style="margin-top:8px">Сколько тренировок в неделю вы планируете. За выполненную неделю — +60 XP и ещё одна неделя в серии.</p></div>
    <div class="sblock"><b>Заморозка</b>${(() => { const fz = frozenNow(p.freeze); if (fz) return `<p class="fine" style="margin:0 0 10px">Включена до ${dayMonth(fz.to)}: сытость напарника и серия недель на паузе.</p><button class="btn btn-sm" data-act="freezeOff">${icon('sun')} Я вернулся — снять</button>`;
      if (canFreeze(p.freeze)) return `<p class="fine" style="margin:0 0 10px">Болезнь или отпуск? Сытость напарника и серия недель встанут на паузу. Можно раз в месяц.</p><div class="seg" role="group" aria-label="Заморозка">${[3, 7, 14].map(v => `<button data-act="freezeOn" data-d="${v}">${icon('snow')} ${v} ${plural(v, ['день','дня','дней'])}</button>`).join('')}</div>`;
      const d = new Date(Date.now()); return `<p class="fine" style="margin:0">В этом месяце заморозка уже была. Следующая — с ${dayMonth(new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime())}.</p>`; })()}</div>
    <div class="sblock"><b>Отдых между подходами</b><div class="seg" role="group" aria-label="Отдых">${[60, 90, 120, 150, 180, 240].map(v => `<button data-act="setRest" data-v="${v}" aria-pressed="${p.rest === v}">${fmtClock(v)}</button>`).join('')}</div></div>
    ${motionSettings()}
    <div class="sblock"><b>Звуки</b>${(() => { const c = sndCfg(); return `<div class="srow" style="border:0;padding:2px 0 10px"><div class="srow-t"><b>Звуки в приложении</b><span>Без интернета. На iPhone в беззвучном режиме молчат, музыку не прерывают</span></div><button class="switch" role="switch" aria-checked="${c.on}" aria-label="Звуки в приложении" data-act="sndToggle"></button></div>
      ${c.on ? `<div class="seg" role="group" aria-label="Громкость">${[[1, 'Тихо'], [2, 'Средне'], [3, 'Громко']].map(([v, l]) => `<button data-act="sndVol" data-v="${v}" aria-pressed="${c.vol === v}">${l}</button>`).join('')}</div>
      <div class="chips wrap" role="group" aria-label="Какие звуки" style="margin-top:10px">${[['train', 'Тренировка'], ['game', 'Сундуки и напарник'], ['ui', 'Кнопки']].map(([k, l]) => `<button class="chip" data-act="sndCat" data-k="${k}" aria-pressed="${!!c[k]}">${l}</button>`).join('')}</div>
      <button class="btn btn-sm" style="margin-top:10px" data-act="sndDemo">${icon('sound')} Послушать</button>` : ''}`; })()}</div>
    <div class="srow"><div class="srow-t"><b>Сигнал после отдыха</b><span>Звук и вибрация, когда таймер закончился</span></div><button class="switch" role="switch" aria-checked="${!!p.sound}" aria-label="Сигнал после отдыха" data-act="toggleSound"></button></div>
    <div class="srow"><div class="srow-t"><b>Спрашивать запас повторов</b><span>После подхода: сколько ещё могли сделать. Подсказки веса станут точнее</span></div><button class="switch" role="switch" aria-checked="${p.rirAsk !== false}" aria-label="Спрашивать запас повторов" data-act="toggleRir"></button></div>
    <div class="sblock"><b>Вес грифа</b><div class="seg" role="group" aria-label="Вес грифа">${[20, 15, 10].map(v => `<button data-act="setBar" data-v="${v}" aria-pressed="${p.bar === v}">${v} кг</button>`).join('')}</div><p class="fine" style="margin-top:8px">Нужен, чтобы считать блины на каждую сторону.</p></div>
    ${p.custom.length ? `<div class="sblock"><b>Свои упражнения</b><ul class="blist">${p.custom.map(e => `<li class="swp-li" data-key="cx-${esc(e.id)}">${swOpen('cx', e.id, 'sw-cx')}<span>${esc(e.name)}</span><span class="muted" style="font-size:12px">${MUSCLES[e.muscle] || ''}</span><button class="icon-btn" data-act="cxEdit" data-id="${esc(e.id)}" aria-label="Переименовать: ${esc(e.name)}">${icon('edit')}</button><button class="icon-btn" data-act="customDel" data-id="${esc(e.id)}" aria-label="Удалить упражнение">${icon('x')}</button>${swClose()}</li>`).join('')}</ul></div>` : ''}
    <div class="sblock"><b>Резервная копия</b><p class="fine" style="margin:0 0 10px">Последняя: ${lastB}. В файл попадают все профили.</p><div class="row">${canShare ? `<button class="btn btn-sm btn-primary" data-act="backupShare">${icon('share')} Сохранить / отправить</button>` : ''}<button class="btn btn-sm${canShare ? '' : ' btn-primary'}" data-act="backupFile">${icon('download')} Скачать файл</button><label class="btn btn-sm" for="imp-file">${icon('upload')} Восстановить из файла</label><button class="btn btn-sm" data-act="exportCsv">${icon('download')} Таблица CSV</button></div></div>
    <div class="srow"><div class="srow-t"><b>Установка</b><span>${isStandalone() ? 'Приложение установлено на этот телефон' : 'Открыто в браузере. Установите на главный экран — так надёжнее и работает офлайн.'}</span></div>${isStandalone() ? `<span class="tick" style="color:var(--good)">${icon('check')}</span>` : `<button class="btn btn-sm" data-act="${S.installEvt ? 'install' : 'help'}">${S.installEvt ? 'Установить' : 'Как'}</button>`}</div>
    <div class="srow"><div class="srow-t"><b>Защита данных</b><span>${S.persisted ? 'Браузер не будет очищать данные приложения сам' : 'Попросите браузер не очищать данные приложения'}</span></div>${S.persisted ? `<span style="color:var(--good)">${icon('shield')}</span>` : `<button class="btn btn-sm" data-act="persist">Включить</button>`}</div>
    <div class="srow"><div class="srow-t"><b>Копии и журнал</b><span>Ежедневные копии данных на телефоне; журнал ошибок для поддержки</span></div><div class="row tight"><button class="btn btn-sm" data-act="snapsOpen">Копии</button><button class="btn btn-sm" data-act="errsOpen">Журнал</button></div></div>
    <p class="fine">«Подход» ${APP_VERSION}. ${accOf() ? 'Работает без интернета. Данные — на телефоне и в вашем аккаунте, фото тела — только на телефоне.' : 'Работает без интернета и без аккаунта. Все данные — только на этом устройстве.'}</p>
  </div>`;
};

/* ================= rest bar ================= */
function restHTML() {
  const t = S.rest, left = Math.max(0, Math.ceil((t.end - Date.now()) / 1000)), over = left === 0;
  const off = Math.max(0, Math.min(100, 100 * (1 - (t.end - Date.now()) / t.total)));
  return `<div class="restbar${over ? ' over' : ''}" role="timer" aria-label="Таймер отдыха">
    <svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="ring-bg"/><circle cx="18" cy="18" r="15" class="ring-fg" id="ring-fg" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${off.toFixed(2)}"/></svg>
    <div class="rest-txt"><span class="rest-lbl">${over ? 'Пора работать' : 'Отдых'}</span><span class="rest-time" id="rest-time">${fmtClock(left)}</span></div>
    ${over ? '' : `<button class="btn btn-sm" data-act="restAdj" data-d="-15">−15</button><button class="btn btn-sm" data-act="restAdj" data-d="15">+15</button>`}
    <button class="icon-btn" data-act="restSkip" aria-label="Закрыть таймер">${icon('x')}</button></div>`;
}
function renderRest() {
  document.body.classList.toggle('resting', !!S.rest.end);
  const r = $('#rest-root'), cur = r.querySelector('.restbar');
  if (!S.rest.end) { if (cur && !cur.classList.contains('out')) { cur.classList.add('out'); setTimeout(() => { if (!S.rest.end) r.innerHTML = ''; }, 220); } return; }
  const tmp = document.createElement('div'); tmp.innerHTML = restHTML();
  if (cur && !cur.classList.contains('out')) morph(cur, tmp.firstElementChild); else r.innerHTML = tmp.innerHTML;
}

/* ================= workout ops ================= */
function newEx(id, w, it) {
  const last = lastEntry(id, w.id, w.start);
  let sets;
  if (it) { sets = (last ? last.all.filter(s => s.warm).map(() => ({ warm:true })) : []); for (let i = 0; i < (it.sets || 3); i++) sets.push({}); }
  else if (last) sets = last.all.slice(0, 10).map(s => (s.warm ? { warm:true } : {}));
  else sets = [{}, {}, {}];
  return { k:uid(), ex:id, sets, target: it && it.reps != null && it.reps !== '' ? it.reps : null };
}
function startWorkout(tpl, fromW) {
  const record=Daily.read(S.profile,Daily.clock(S.profile).day);
  if(record.pain||record.mode==='sick'){toast(Daily.recovery(record));return;}
  if (S.active) { toast('Сначала завершите текущую тренировку'); go('today'); return; }
  const origin = launchOrigin(tpl,fromW);
  const w = { id:uid(), title: tpl ? tpl.name : fromW ? (fromW.title || '') : '', tpl: tpl ? tpl.id : fromW ? (fromW.tpl || null) : null, start:Date.now(), exercises:[] };
  if (tpl) tpl.items.forEach(it => { const nx = newEx(it.ex, w, it); if (it.ss) nx.ss = it.ss; if (tpl.panteraDay) nx.panteraDay = tpl.panteraDay; w.exercises.push(nx); });
  if (fromW) fromW.exercises.forEach(x => w.exercises.push({ k:uid(), ex:x.ex, sets:x.sets.filter(s => valid(s, exById(x.ex).kind)).map(s => (s.warm ? { warm:true } : {})), target:x.panteraDay ? x.target ?? null : null, ...(x.panteraDay ? { panteraDay:x.panteraDay } : {}), ...(x.ss ? { ss:x.ss } : {}) }));
  S.active = w; S.sheets = []; saveActive(true); keepAwake(true); unlockAudio(); buzz(15); sfx('start');
  go('today'); schedulePush();
  window.scrollTo(0,0); landWheel(origin);
}
function finalize(w) {
  w.exercises = (w.exercises || []).map(x => { const kind = exById(x.ex).kind; return { ...x, sets: x.sets.filter(s => valid(s, kind)).map(s => ({ ...s, done:true })) }; }).filter(x => x.sets.length);
  return w;
}
function ctx(el) {
  const w = curW(); if (!w) return null;
  const xi = +el.dataset.x, si = +el.dataset.i, x = w.exercises[xi]; if (!x) return null;
  return { w, xi, si, x, s: x.sets[si], ex: exById(x.ex) };
}
function go(v) {
  if (!VIEWS.includes(v)) v = 'today';
  if (S.view === 'editor') S.editing = null;
  const changedView = S.view !== v;
  S.view = v; if (v === 'chat') S.chatScroll = true;
  if (location.hash.slice(1) !== v) { try { history.replaceState(null, '', '#' + v); } catch (e) { /* hash blocked */ } }
  render(); if (changedView) window.scrollTo(0, 0);
}
function replaceEx(xi, id) { const w = curW(), x = w && w.exercises[xi]; if (!x) return; x.ex = id; x.target = null; delete x.panteraDay; x.sets = x.sets.map(s => (s.warm ? { warm:true } : {})); changed(); }
function fullBackup() {
  flush(); syncCur();
  const data = {}; profiles().forEach(p => { const d = S.store[p.id] || {}; data[p.id] = { profile:d.profile || null, workouts:d.workouts || [] }; });
  return { app:'podhod', version:2, exported:new Date().toISOString(), meta:{ profiles:profiles() }, data };
}
async function saveFile(name, text, mime, viaShare) {
  const blob = new Blob([text], { type:mime });
  if (viaShare && navigator.canShare && window.File) {
    try { const file = new File([blob], name, { type:mime }); if (navigator.canShare({ files:[file] })) { await navigator.share({ files:[file], title:name }); return true; } }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  try { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); return true; }
  catch (e) { toast('Не получилось сохранить файл'); return false; }
}
async function doBackup(viaShare) {
  const ok = await saveFile(`podhod-backup-${dayKey(Date.now())}.json`, JSON.stringify(fullBackup()), 'application/json', viaShare);
  if (ok) { ensureMeta().lastBackup = Date.now(); saveMeta(); toast('Резервная копия сохранена'); render(); }
}
function mergeInto(pid, src) {
  const d = S.store[pid] || (S.store[pid] = {});
  const prof = normP(d.profile), inc = normP(src.profile);
  habMerge(prof,inc); Journal4.merge(prof,inc);
  prof.plan={...inc.plan,...prof.plan};
  ['templates', 'custom'].forEach(k => { const have = new Set(prof[k].map(o => o.id)); inc[k].forEach(o => { if (o && o.id && !have.has(o.id)) prof[k].push(o); }); });
  if (!d.profile && src.profile) ['rest', 'sound', 'bar', 'goal'].forEach(k => { if (src.profile[k] != null) prof[k] = src.profile[k]; });
  { const have = new Set(prof.supps.map(o => o.id)); inc.supps.forEach(o => { if (!have.has(o.id)) prof.supps.push(o); }); }
  Object.entries(inc.slog).forEach(([k, l]) => { if (Array.isArray(l)) prof.slog[k] = [...new Set([...(prof.slog[k] || []), ...l])]; });
  prof.sfull = [...new Set([...prof.sfull, ...inc.sfull])].sort();
  inc.freeze.forEach(f => { if (f && Number.isFinite(f.from) && !prof.freeze.some(x => x.from === f.from)) prof.freeze.push(f); });
  if (!Object.keys(prof.gear).length) prof.gear = inc.gear;
  const before = new Set((d.workouts || []).map(w => w.id));
  const ws = new Map((d.workouts || []).map(w => [w.id, w])); let n = 0;
  (src.workouts || []).forEach(w => { if (w && w.id && Number.isFinite(w.start) && Array.isArray(w.exercises)) { const c = normW(w, String(w.id)); delete c.demo; ws.set(c.id, c); n++; } });
  if (inc.chest && prof.chest) { Object.entries(inc.chest.op).forEach(([k, v]) => { if (!prof.chest.op[k] && ITEM[v]) prof.chest.op[k] = v; }); inc.chest.buy.forEach(b => { if (b && ITEM[b.id] && !prof.chest.buy.some(x => x.at === b.at && x.id === b.id)) prof.chest.buy.push(b); }); }
  else if (inc.chest && !prof.chest) prof.chest = inc.chest;
  else if (prof.chest) prof.chest.imp = [...new Set([...(prof.chest.imp || []), ...[...ws.keys()].filter(id => !before.has(id))])]; // a backup from before 2.2
  d.profile = prof; d.workouts = [...ws.values()].sort((a, b) => b.start - a.start); d.active = d.active || null;
  KV.set('p:' + pid, d);
  return n;
}

function commitWorkout(w) {
  const hungry0 = satietyOf(S.workouts, S.profile.freeze).v < 60, goal0 = goalStreak().curMet;
  const st0 = gameStats(), xp0 = totalXP(st0), b0 = new Set(unlockedBadges(st0)), l0 = levelOf(xp0).k, q0 = new Set(questsFor(ctxLocal(), weekStart(w.start)).filter(x => x.done).map(x => x.id)), g0 = stageOf(S.workouts.length).k;
  saveWorkout(w);
  const st1 = gameStats(), xp1 = totalXP(st1), newBadges = unlockedBadges(st1).filter(id => !b0.has(id)), l1 = levelOf(xp1).k, g1 = stageOf(S.workouts.length).k;
  S.sheets = []; S.bubble = null; S.ateAt = Date.now(); buzz([30, 60, 30]); sfx(l1 > l0 ? 'level' : 'finish');
  const newQuests = questsFor(ctxLocal(), weekStart(w.start)).filter(x => x.done && !q0.has(x.id)).map(x => x.t);
  S.wasHungry = hungry0;
  if (g1 <= g0) { const extra = newBadges.length ? 'badge' : !goal0 && goalStreak().curMet ? 'goal' : newQuests.length ? 'quest' : null; if (extra) setTimeout(() => sfx(extra), l1 > l0 ? 1700 : 1150); }
  go('log'); openSheet({ type:'done', id:w.id, prs:D.prCount[w.id] || 0, xpGain:xp1 - xp0, xpAfter:xp1, lvlUp:l1 > l0, newBadges, newQuests });
  const nr = rankSync(); if (nr != null) setTimeout(() => { openSheet({ type:'rankup', r:nr }); sfx('rank'); confetti(innerWidth / 2, innerHeight * .35, 110); }, g1 > g0 ? 2200 : 1200);
  if (g1 > g0) { openSheet({ type:'grow', k:g1 }); setTimeout(() => confetti(innerWidth / 2, innerHeight * .35, 110), RM ? 0 : 350); setTimeout(() => sfx('grow'), 900); }
  if (isStandalone() && !S.persisted) requestPersist();
}

/* ================= actions ================= */
const A = {
  nav: el => go(el.dataset.v),
  settings: () => openSheet({ type:'set' }),
  help: () => { S.sheets = []; openSheet({ type:'help' }); },
  awards: () => openSheet({ type:'awards' }),
  closeSheet: () => closeSheet(),
  syncSetup: () => { S.sheets = []; openSheet({ type:'sync', step:'' }); },
  syncStep: el => { const sh = top(); sh.step = el.dataset.step; sh.err = ''; sh.busy = false; render(); },
  syncCreate: async () => {
    const sh = top(), token = (sh.token || '').trim();
    if (!/^(ghp_|github_pat_|gho_)/.test(token) || token.length < 20) { sh.err = 'Это не похоже на ключ GitHub. Он начинается с ghp_ — скопируйте его целиком.'; render(); return; }
    sh.busy = true; sh.err = ''; render();
    try {
      ensureSids(); flush(); syncCur();
      const files = { 'README.md': { content:'Данные синхронизации приложения «Подход». Не удаляйте этот gist — в нём общие тренировки.' } }, hs = {};
      profiles().forEach(p => { const pl = payload(p.id); hs[p.id] = hash(JSON.stringify(pl)); pl.updated = Date.now(); files[`m-${p.sid}.json`] = { content:JSON.stringify(pl) }; });
      const r = await fetch(`${GH}/gists`, { method:'POST', headers:ghHeaders(token, true), body:JSON.stringify({ description:'Подход — общие тренировки', public:false, files }) });
      if (r.status === 401) throw 'Ключ не подошёл. Проверьте, что скопировали его полностью.';
      if (r.status === 403 || r.status === 404) throw 'У ключа нет доступа к gist. Создайте ключ заново и оставьте галочку «gist».';
      if (!r.ok) throw `GitHub ответил ошибкой ${r.status}. Попробуйте ещё раз.`;
      const j = await r.json();
      const meta = ensureMeta(); meta.sync = { gist:j.id, token, on:true, shareBody:false }; meta.syncHash = hs; saveMeta();
      S.sync.etag = null; S.sync.files = new Set(profiles().map(p => p.sid)); setSync('ok'); S.sync.last = Date.now();
      S.sheets = []; openSheet({ type:'invite' }); toast('Синхронизация включена'); buzz([10, 40, 10]);
    } catch (e) { sh.busy = false; sh.err = typeof e === 'string' ? e : 'Нет связи с GitHub. Проверьте интернет и попробуйте ещё раз.'; render(); }
  },
  syncJoin: async () => {
    const sh = top(), j = parseCode(sh.code || '');
    if (!j && /ghp_|github_pat_|gho_/.test(sh.code || '')) { sh.err = 'Это ключ GitHub, а не код. Попросите партнёра открыть Настройки → Синхронизация → «Код для партнёра» и прислать код, который начинается с PDH1-.'; render(); return; }
    if (!j) { sh.err = 'Код не распознан. Скопируйте его целиком — он начинается с PDH1-.'; render(); return; }
    sh.busy = true; sh.err = ''; render();
    try {
      const r = await fetch(`${GH}/gists/${j.g}`, { headers:ghHeaders(j.t), cache:'no-store' });
      if (r.status === 401) throw 'Ключ в коде больше не работает. Попросите партнёра прислать новый код.';
      if (r.status === 404) throw 'Общее пространство не найдено. Попросите партнёра прислать код заново.';
      if (!r.ok) throw `GitHub ответил ошибкой ${r.status}.`;
      const files = await readMembers((await r.json()).files);
      const meta = ensureMeta(); meta.sync = { gist:j.g, token:j.t, on:true, shareBody:false }; meta.syncHash = {}; saveMeta();
      S.sync.etag = null; S.sync.files = null;
      const mine = new Set(profiles().map(p => p.sid).filter(Boolean));
      const members = Object.values(files).filter(m => !mine.has(m.id));
      S.sheets = [];
      if (members.length) openSheet({ type:'sync', step:'pick', members });
      else { ensureSids(); toast('Подключено!'); syncNow(true); }
    } catch (e) { sh.busy = false; sh.err = typeof e === 'string' ? e : 'Нет связи с GitHub. Проверьте интернет и попробуйте ещё раз.'; render(); }
  },
  syncPickAsk: el => { const sh = top(); sh.sid = el.dataset.sid; sh.step = 'confirm'; render(); },
  syncPickMe: el => {
    const sh = top(), m = (sh.members || []).find(x => x.id === el.dataset.sid); if (!m) return;
    const p = ensureMeta().profiles.find(x => x.id === S.pid); if (!p) return;
    p.sid = m.id; if (!p.name) p.name = m.name; if (COLORS[m.color]) p.color = m.color;
    // the old phone of the same person is expected to write here too — don't warn about it
    const c = S.meta.sync; if (c) c.trust = [...new Set([...(c.trust || []), 'n:' + lc(m.name), ...(m.dev ? ['d:' + m.dev] : [])])].slice(-20);
    saveMeta();
    flush(); syncCur(); mergeMember(S.pid, m); KV.set('p:' + S.pid, S.store[S.pid]); loadProfileData(); applyAccent();
    S.sheets = []; S.bubble = null; toast('Готово! Ваши тренировки перенесены на этот телефон'); render(); syncNow(true);
  },
  syncPickNew: () => { S.sheets = []; ensureSids(); toast('Подключено! Теперь вы видите тренировки друг друга'); buzz([10, 40, 10]); render(); syncNow(true); },
  syncSplit: el => {
    const c = syncCfg(), p = c && ensureMeta().profiles.find(x => x.id === el.dataset.id); if (!p || !p.sid) return;
    // this phone gets its own member file; the old shared file stays with the other phone (we delete it only if we wrote it last)
    const oldSid = p.sid; c.left = [...new Set([...(c.left || []), p.sid])]; p.sid = uid() + uid().slice(-4);
    const mv = myChat(oldSid).filter(x => !x.d || x.d === devId()); if (mv.length) { S.chatMine[p.sid] = mv.map(x => ({ ...x, ok:false })); S.chatMine[oldSid] = myChat(oldSid).filter(x => !mv.includes(x)); KV.set('chat-mine', S.chatMine); }
    if (c.clash) { delete c.clash[p.id]; if (!Object.keys(c.clash).length) c.clash = undefined; }
    if (S.meta.syncHash) delete S.meta.syncHash[p.id];
    saveMeta(); S.sync.etag = null; S.sync.files = null;
    toast('Готово! Теперь у вас отдельный профиль — партнёр появится через минуту'); buzz([10, 40, 10]); render(); syncNow(true);
  },
  syncTrust: el => {
    const c = syncCfg(), x = c && c.clash && c.clash[el.dataset.id]; if (!x) return;
    c.trust = [...new Set([...(c.trust || []), x.key])].slice(-20);
    delete c.clash[el.dataset.id]; if (!Object.keys(c.clash).length) c.clash = undefined;
    saveMeta(); S.sync.etag = null; render(); syncNow(true);
  },
  chatSend: () => {
    const t = (S.chatDraft || '').trim(), p = curProf(); if (!t) return;
    if (!syncCfg() && !cloudPartnersN()) { toast('Сначала подключите партнёра'); return; }
    ensureSids(); myChat(p.sid).push({ id:uid(), t:Date.now(), x:t.slice(0, 1000), d:devId() }); KV.set('chat-mine', S.chatMine);
    S.chatDraft = ''; const el = $('#chat-in'); if (el) { el.value = ''; el.style.height = ''; }
    S.chatScroll = true; buzz(8); sfx('send'); render(); clearTimeout(SY.pushT); SY.pushT = setTimeout(() => syncNow(), 300); cloudSoon(300);
  },
  openChat: () => { S.sheets = []; go('chat'); },
  applyHint: el => {
    const w = curW(), xi = +el.dataset.x, x = w && w.exercises[xi]; if (!x) return;
    const ex = exById(x.ex), h = hintFor(x, ex, lastEntry(x.ex, w.id, w.start)); if (!h) return;
    let n = 0;
    x.sets.forEach(s => { if (s.warm || s.done) return; ['w', 'r', 't'].forEach(f => { if (h[f] != null && (s[f] == null || s[f] === '')) { s[f] = h[f]; n++; } }); });
    if (!n) { toast('Свободных подходов нет — добавьте подход'); return; }
    buzz(8); changed(); render(); toast('Подставлено: ' + h.label);
  },
  wlChar: el => { top().char = el.dataset.c; buzz(6); render(); },
  cpChar: el => { const p = ensureMeta().profiles.find(x => x.id === S.pid); if (!p) return; p.char = el.dataset.c; saveMeta(); buzz(8); render(); schedulePush(); },
  syncInvite: () => { S.sheets = []; openSheet({ type:'invite' }); },
  copyCode: () => {
    const code = inviteCode(), sel = () => { const t = $('#inv-code'); if (t) { t.focus(); t.select(); } };
    try { navigator.clipboard.writeText(code).then(() => toast('Код скопирован'), () => { sel(); toast('Выделите код и скопируйте вручную'); }); } catch (e) { sel(); toast('Выделите код и скопируйте вручную'); }
  },
  shareCode: async () => { try { await navigator.share({ title:'Подход', text:`Код для общих тренировок в «Подходе»:\n${inviteCode()}\n\nОткрой «Подход» → Настройки → Синхронизация → Настроить → «У меня есть код».` }); } catch (e) { /* cancelled */ } },
  syncRefresh: () => { S.sync.etag = null; syncNow(true); },
  syncOff: () => {
    if (!S.syncOffConfirm) { S.syncOffConfirm = true; render(); setTimeout(() => { if (S.syncOffConfirm) { S.syncOffConfirm = false; render(); } }, 4000); return; }
    S.syncOffConfirm = false; S.meta.sync = null; S.remote = Object.assign({}, S.cremote || {}); S.rd = {}; rebuildCustom(); KV.del('remote'); S.chatAll = []; KV.del('chat-all'); saveMeta(); setSync('off'); toast('Синхронизация отключена'); render();
  },
  toggleShareBody: () => { const m = ensureMeta(), v = !shareBodyOn(); m.shareBody = v; if (m.sync) m.sync.shareBody = v; saveMeta(); buzz(8); render(); schedulePush(); },
  friend: el => openSheet({ type:'friend', sid:el.dataset.sid }),
  rwd: el => openSheet({ type:'wd', id:el.dataset.id, sid:el.dataset.sid }),
  kudo: el => {
    const key = el.dataset.sid + '/' + el.dataset.id, k = el.dataset.k;
    if (S.profile.kudos[key] === k) delete S.profile.kudos[key];
    else { S.profile.kudos[key] = k; buzz([8, 30, 8]); sfx('like'); }
    saveProfile(); render();
  },
  hidePair: () => { ensureMeta().pairHide = Date.now() + 30 * DAY; saveMeta(); render(); },
  poke: el => {
    S.poke = (S.poke + 1) % 2 || 2; buzz([10, 30, 10]); sfx('mate');
    const m = moodNow(), lines = ['Готов работать.', 'Разминка 5 минут — и в бой.', 'Вода, сон, белок.', 'Техника важнее веса.', 'Сегодня хороший день для рекорда.', 'Без спешки: подход за подходом.'];
    S.bubble = { mood:bubbleKey(m), pid:S.pid, n:m.n, text:pick(lines) }; render();
    const svg = el.querySelector('.ch'); if (svg) { svg.classList.remove('poke'); void svg.getBoundingClientRect(); svg.classList.add('poke'); }
  },
  profiles: () => { S.sheets = []; openSheet({ type:'prof', adding:false, newName:'', newColor:nextColor(), confirm:false }); },
  switchProf: el => {
    const id = el.dataset.id; if (id === S.pid) { if (top() && top().type === 'prof') closeSheet(); return; }
    const p = profiles().find(x => x.id === id); S.sheets = []; switchProfile(id); toast(`Профиль: ${pname(p)}`);
  },
  profAddStart: () => { const sh = top(); sh.adding = true; render(); const n = $('#np-name'); if (n) n.focus(); },
  profAddCancel: () => { top().adding = false; render(); },
  npColor: el => { top().newColor = el.dataset.c; render(); },
  profCreate: () => {
    const sh = top(), name = (sh.newName || '').trim();
    if (!name) { toast('Введите имя для профиля'); const n = $('#np-name'); if (n) n.focus(); return; }
    const id = uid(); ensureMeta().profiles.push({ id, name, color:sh.newColor || nextColor() }); S.store[id] = {}; saveMeta();
    S.sheets = []; switchProfile(id); toast(`Профиль «${name}» создан`);
  },
  cpColor: el => { const p = ensureMeta().profiles.find(x => x.id === S.pid); if (!p) return; p.color = el.dataset.c; saveMeta(); applyAccent(); buzz(8); render(); schedulePush(); },
  profDel: () => {
    const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; }
    const pid = S.pid; if (pid === 'main') return;
    const p = curProf(); dirty = false; delete S.meta.owners4?.[pid]; delete S.meta.accs?.[pid]; KV.del('p:' + pid); delete S.store[pid];
    const c = syncCfg(); if (c && p.sid) fetch(`${GH}/gists/${c.gist}`, { method:'PATCH', headers:ghHeaders(c.token, true), body:JSON.stringify({ files:{ [`m-${p.sid}.json`]: null } }) }).catch(() => {});
    S.meta.profiles = S.meta.profiles.filter(x => x.id !== pid); saveMeta();
    S.sheets = []; S.pid = 'main'; S.meta.cur = 'main'; saveMeta(); loadProfileData(); applyAccent(); render(); toast(`Профиль «${pname(p)}» удалён`);
  },
  wlColor: el => { top().color = el.dataset.c; applyAccent(el.dataset.c); render(); },
  welcomeSave: () => {
    const sh = top(), name = (sh.name || '').trim(), keepAcc = S.meta && S.meta.accs, keepOwners=S.meta?.owners4, keepDev = S.meta && S.meta.dev;
    S.meta = { owners4:keepOwners, profiles:[{ id:'main', name, color:sh.color || 'lime', char:sh.char || 'cat' }], cur:'main', theme:'auto', mode:sh.mode === 'pair' ? 'pair' : 'solo', v2seen:true, v22seen:true, v23seen:true, v24seen:true, v25seen:true, v26seen:true, v27seen:true, v271seen:true, v28seen:true, chatSeen:Date.now() }; if (keepAcc) { S.meta.accs = keepAcc; S.meta.dev = keepDev; saveMeta(); cloudSoon(300); } saveMeta(); applyAccent();
    S.sheets = []; S.bubble = null; render(); buzz([10, 40, 10]); toast(name ? `Привет, ${name}! Поехали` : 'Поехали!');
  },
  startEmpty: () => startWorkout(null),
  startTpl: el => { const t = S.profile.templates.find(t => t.id === el.dataset.id); if (t) startWorkout(t); },
  addEx: () => openSheet({ type:'pick', mode:'add', q:'', m:'all', sel:[] }),
  pickM: el => { top().m = el.dataset.m; render(); },
  pickToggle: el => {
    const sh = top(), id = el.dataset.id;
    if (sh.mode === 'replace') { replaceEx(sh.x, id); S.sheets.pop(); render(); return; }
    const i = sh.sel.indexOf(id); if (i >= 0) sh.sel.splice(i, 1); else { sh.sel.push(id); buzz(6); } render();
  },
  pickConfirm: () => {
    const sh = top(); if (!sh.sel.length) return;
    if (sh.mode === 'tpl') { const t = S.sheets[S.sheets.length - 2]; sh.sel.forEach(id => { const k = exById(id).kind; t.draft.items.push({ ex:id, sets:3, reps: k === 'time' ? 60 : k === 'cardio' ? 30 : 10 }); }); S.sheets.pop(); render(); return; }
    const w = curW(); const n = w.exercises.length; sh.sel.forEach(id => w.exercises.push(newEx(id, w))); S.sheets.pop(); changed(); render();
    const cards = $$('.xcard'); if (cards[n]) setTimeout(() => cards[n].scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block:'start' }), 260);
  },
  pickCreateStart: () => { top().creating = true; render(); const n = $('#cr-name'); if (n) n.focus(); },
  pickCreate: () => {
    const sh = top(), name = ($('#cr-name').value || '').trim();
    if (!name) { toast('Введите название упражнения'); return; }
    const ex = { id:'c-' + uid(), name, muscle:$('#cr-m').value, equip:$('#cr-e').value, kind:$('#cr-k').value };
    S.profile.custom.push(ex); saveProfile(); sh.creating = false; sh.q = '';
    if (sh.mode === 'replace') { replaceEx(sh.x, ex.id); S.sheets.pop(); render(); return; }
    sh.sel.push(ex.id); render(); toast('Упражнение «' + name + '» создано');
  },
  setDone: el => {
    unlockAudio();
    const c = ctx(el); if (!c) return; const { w, x, s, xi, si, ex } = c;
    if (s.done) { s.done = false; if (S.rirAsk === x.k + ':' + si) S.rirAsk = null; sfx('unset'); changed(); render(); return; }
    const gh = ghost(w, x, si, ex.kind);
    KINDS[ex.kind].f.forEach(([f]) => { if (s[f] == null && gh[f] != null) s[f] = gh[f]; });
    if (!valid(s, ex.kind)) { toast(ex.kind === 'cardio' ? 'Введите дистанцию или время' : ex.kind === 'time' ? 'Введите время в секундах' : 'Введите количество повторов'); const f = KINDS[ex.kind].f[1][0]; const inp = document.getElementById(`s-${x.k}-${si}-${f}`); if (inp) inp.focus(); return; }
    const before = livePRs(w); s.done = true; const after = livePRs(w), key = xi + ':' + si;
    S.justKey = x.k + ':' + si;
    S.rirAsk = !s.warm && (ex.kind === 'wr' || ex.kind === 'bw') && S.profile.rirAsk !== false ? x.k + ':' + si : null;
    const isNewPr = after.has(key) && !before.has(key);
    if (isNewPr) {
      toast(`Новый рекорд · ${ex.name} · ${setLong(s, ex.kind)}`, 'pr'); S.bumpPr = true; buzz([20, 50, 30]); sfx('pr');
      const r = el.getBoundingClientRect(); setTimeout(() => confetti(r.left + r.width / 2, r.top + r.height / 2, 60), 120);
    } else { buzz(12); sfx('set'); }
    if (isLive(w)) { const nx = !s.warm && w.exercises[xi + 1] && x.ss && w.exercises[xi + 1].ss === x.ss ? xi + 1 : null; if (nx != null) ssGo(w, nx); else { const r = restFor(x); startRest(s.warm ? Math.min(60, r) : r); } }
    changed(); render(); S.bumpPr = false;
    if (isLive(w)) setImpulse(xi,si,isNewPr);
  },
  setWarm: el => { const c = ctx(el); if (!c) return; c.s.warm = !c.s.warm; buzz(6); sfx('tick'); changed(); render(); },
  setDel: el => {
    const c = ctx(el); if (!c) return; const row = el.closest('.set-row');
    if (row) { if (row.classList.contains('leaving')) return; row.classList.add('leaving'); }
    setTimeout(() => { const i = c.x.sets.indexOf(c.s); if (i >= 0) c.x.sets.splice(i, 1); changed(); render(); }, RM ? 0 : 180);
  },
  setAdd: el => {
    const w = curW(), x = w && w.exercises[+el.dataset.x]; if (!x) return;
    const src = [...x.sets].reverse().find(s => !s.warm && (s.w != null || s.r != null || s.t != null || s.d != null));
    const n = {}; if (src) ['w', 'r', 't', 'd'].forEach(f => { if (src[f] != null) n[f] = src[f]; });
    x.sets.push(n); buzz(6); changed(); render();
  },
  copyPrev: el => {
    const c = ctx(el); if (!c) return; const p = prevSet(lastEntry(c.x.ex, c.w.id, c.w.start), c.x, c.si); if (!p) return;
    ['w', 'r', 't', 'd'].forEach(f => { if (p[f] != null) c.s[f] = p[f]; else delete c.s[f]; }); buzz(6); changed(); render();
  },
  exMenu: el => openSheet({ type:'xm', x:+el.dataset.x }),
  exNoteOpen: () => { const sh = top(), x = curW().exercises[sh.x]; if (x.note == null) x.note = ''; S.sheets.pop(); changed(); render(); const t = document.getElementById('xn-' + x.k); if (t) { t.focus(); t.scrollIntoView({ block:'center' }); } },
  exReplace: () => { const sh = top(); S.sheets.pop(); openSheet({ type:'pick', mode:'replace', x:sh.x, q:'', m:'all', sel:[] }); },
  exMove: el => { const sh = top(), w = curW(), i = sh.x, j = i + +el.dataset.d; if (j < 0 || j >= w.exercises.length) return; [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]]; ssClean(w); S.sheets.pop(); changed(); render(); },
  exRemove: () => { const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; } curW().exercises.splice(sh.x, 1); ssClean(curW()); S.sheets.pop(); changed(); render(); },
  finishOpen: () => openSheet({ type:'fin', feel:null, note:'' }),
  finFeel: el => { const sh = top(), v = +el.dataset.v; sh.feel = sh.feel === v ? null : v; render(); },
  finishSave: () => {
    const sh = top(); const w = finalize(clone(S.active)); w.end = Date.now();
    const note = (sh.note || '').trim(); if (note) w.note = note; if (sh.feel) w.feel = sh.feel;
    if (!w.exercises.length) { toast('Нет ни одного заполненного подхода'); return; }
    S.active = null; S.rest = { end:0, total:0, alerted:false }; keepAwake(false);
    commitWorkout(w);
  },
  doneDetail: () => { const id = top().id; S.sheets = []; openSheet({ type:'wd', id }); },
  discardOpen: () => openSheet({ type:'disc' }),
  discardConfirm: () => { S.active = null; S.rest = { end:0, total:0, alerted:false }; saveActive(true); keepAwake(false); S.sheets = []; toast('Тренировка отменена'); render(); schedulePush(); },
  restAdj: el => { const d = +el.dataset.d * 1000; S.rest.end = Math.max(Date.now() + 1000, S.rest.end + d); S.rest.total = Math.max(S.rest.total + d, S.rest.end - Date.now()); buzz(6); renderRest(); },
  restSkip: () => { S.rest = { end:0, total:0, alerted:false }; renderRest(); },
  openWorkout: el => openSheet({ type:'wd', id:el.dataset.id }),
  wRepeat: () => { const w = S.workouts.find(x => x.id === top().id); if (w) startWorkout(null, w); },
  wAsTpl: () => {
    const w = S.workouts.find(x => x.id === top().id); if (!w) return;
    const items = w.exercises.map(x => { const k = exById(x.ex).kind, ws = x.sets.filter(s => !s.warm && valid(s, k)); const vals = ws.map(s => k === 'time' ? num(s.t) : k === 'cardio' ? Math.round((num(s.t) || 0) / 60) : num(s.r)); const mode = [...vals].sort((a, b) => vals.filter(v => v === b).length - vals.filter(v => v === a).length)[0]; return { ex:x.ex, sets:Math.max(1, ws.length), reps:mode ?? null, ...(x.ss ? { ss:x.ss } : {}) }; });
    const name = w.title || 'Программа ' + (S.profile.templates.length + 1);
    S.profile.templates.push({ id:uid(), name, items }); saveProfile(); toast(`Программа «${name}» сохранена`); render();
  },
  wEdit: () => { const w = S.workouts.find(x => x.id === top().id); if (!w) return; S.editing = clone(w); S.sheets = []; S.view = 'editor'; render(); window.scrollTo(0, 0); },
  wDel: () => { const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; } deleteWorkout(sh.id); S.sheets = []; toast('Тренировка удалена'); render(); },
  addPast: () => { const end = Math.floor(Date.now() / 60000) * 60000; S.editing = { id:uid(), title:'', tpl:null, start:end - 3600000, end, exercises:[], isNew:true }; S.view = 'editor'; render(); window.scrollTo(0, 0); },
  editSave: () => {
    const w = finalize(clone(S.editing)); if (!w.exercises.length) { toast('Добавьте хотя бы один заполненный подход'); return; }
    if (!(w.end > w.start)) w.end = w.start + 3600000;
    const isNew = S.editing.isNew; if (isNew) w.ad = Date.now(); saveWorkout(w); S.editing = null; S.view = 'log';
    try { history.replaceState(null, '', '#log'); } catch (e) { /* hash blocked */ }
    toast(isNew ? 'Тренировка добавлена в журнал' : 'Изменения сохранены'); render(); window.scrollTo(0, 0);
  },
  editCancel: () => { S.editing = null; go('log'); },
  tplNew: () => openSheet({ type:'tpl', draft:{ id:uid(), name:'', items:[] }, isNew:true }),
  tplEdit: el => { const t = S.profile.templates.find(t => t.id === el.dataset.id); if (t) openSheet({ type:'tpl', draft:clone(t), isNew:false }); },
  tplSets: el => { const it = top().draft.items[+el.dataset.i]; it.sets = Math.max(1, Math.min(12, (it.sets || 3) + +el.dataset.d)); buzz(5); render(); },
  tplItemDel: el => { top().draft.items.splice(+el.dataset.i, 1); render(); },
  tplAddEx: () => openSheet({ type:'pick', mode:'tpl', q:'', m:'all', sel:[] }),
  tplSave: () => {
    const sh = top(), d = clone(sh.draft); d.name = (d.name || '').trim() || 'Программа';
    if (!d.items.length) { toast('Добавьте хотя бы одно упражнение'); return; }
    if (d.panteraDay && d.items.some(it => typeof it.reps === 'string' && (!/^[1-9]\d{0,2}-[1-9]\d{0,2}$/.test(it.reps) || +it.reps.split('-')[0] > +it.reps.split('-')[1]))) {
      toast('Укажите повторы числом или диапазоном, например 8–12'); return;
    }
    const i = S.profile.templates.findIndex(t => t.id === d.id); if (i >= 0) S.profile.templates[i] = d; else S.profile.templates.push(d);
    saveProfile(); S.sheets.pop(); toast('Программа сохранена'); render();
  },
  tplDel: () => { const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; } S.profile.templates = S.profile.templates.filter(t => t.id !== sh.draft.id); saveProfile(); S.sheets.pop(); toast('Программа удалена'); render(); },
  setGoal: el => { S.profile.goal = +el.dataset.v; S.bubble = null; saveProfile(); buzz(6); render(); },
  setRest: el => { S.profile.rest = +el.dataset.v; saveProfile(); render(); },
  toggleSound: () => { S.profile.sound = !S.profile.sound; saveProfile(); unlockAudio(); buzz(8); render(); },
  setBar: el => { S.profile.bar = +el.dataset.v; saveProfile(); render(); },
  setTheme: el => { ensureMeta().theme = el.dataset.v; saveMeta(); applyTheme(); render(); },
  toggleOled: () => { const m = ensureMeta(); m.oled = !m.oled; saveMeta(); applyTheme(); render(); },
  setNoirAcc: el => { ensureMeta().noirAcc = NOIR_ACC[el.dataset.c] ? el.dataset.c : 'bone'; saveMeta(); applyAccent(); render(); },
  setLook: el => { ensureMeta().look = el.dataset.v === 'color' ? 'color' : 'noir'; saveMeta(); applyTheme(); applyAccent(); render(); },
  customDel: el => { const id = el.dataset.id; if (D.usage[id]) { toast('Это упражнение уже есть в журнале, поэтому его нельзя удалить'); return; } S.profile.custom = S.profile.custom.filter(e => e.id !== id); saveProfile(); render(); },
  backupShare: () => doBackup(true),
  backupFile: () => doBackup(false),
  snoozeBackup: () => { ensureMeta().backupSnooze = Date.now() + 3 * DAY; saveMeta(); render(); },
  hideInstall: () => { ensureMeta().installHide = Date.now() + 14 * DAY; saveMeta(); render(); },
  install: async () => { const e = S.installEvt; if (!e) { A.help(); return; } try { e.prompt(); const r = await e.userChoice; if (r && r.outcome === 'accepted') S.installEvt = null; } catch (err) { /* prompt unavailable */ } render(); },
  persist: async () => { await requestPersist(); toast(S.persisted ? 'Готово: браузер не будет очищать данные' : 'Браузер не разрешил. Установите приложение на главный экран — после этого попробуйте ещё раз.'); render(); },
  applyUpdate: () => { flush(); const w = S.updateReady; if (w) w.postMessage('skip'); else location.reload(); },
  exportCsv: () => {
    const c = v => { const raw=String(v??''); const s=/^\s*[=+@-]/.test(raw)?"'"+raw:raw; return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const dn = v => v == null ? '' : String(v).replace('.', ',');
    const rows = [['Дата', 'Время', 'Тренировка', 'Упражнение', 'Группа', 'Подход', 'Разминка', 'Вес, кг', 'Повторы', 'Время, сек', 'Дистанция, км']];
    [...S.workouts].reverse().forEach(w => w.exercises.forEach(x => { const ex = exById(x.ex); x.sets.forEach((s, i) => rows.push([dayKey(w.start), hm(w.start), w.title || 'Тренировка', ex.name, MUSCLES[ex.muscle] || '', i + 1, s.warm ? 'да' : '', dn(s.w), dn(s.r), dn(s.t), dn(s.d)])); }));
    saveFile(`podhod-${pname(curProf())}-${dayKey(Date.now())}.csv`, '﻿' + rows.map(r => r.map(c).join(';')).join('\n'), 'text/csv', !!navigator.canShare);
  },
  bodyAdd: () => {
    const raw=$('#b-w').value.trim(), v=/^\d+(?:[.,]\d+)?$/.test(raw)?Number(raw.replace(',','.')):NaN, dv=$('#b-date').value;
    if (!(v >= 20 && v <= 400)) { toast('Введите вес в килограммах, например 58,5'); $('#b-w').focus(); return; }
    const d = dv ? new Date(dv + 'T08:00').getTime() : Date.now(); if (!Number.isFinite(d)) { toast('Проверьте дату'); return; }
    const k = dayKey(d); if(k>Daily.clock(S.profile).day) return toast('Проверьте дату');
    Daily.measure(S.profile,k,'w',Math.round(v*10)/10); Daily.stamp(S.profile,k,'removed_body',false);
    $('#b-w').value = ''; saveProfile(); buzz(10); toast(`Записано: ${nf(v, 1)} кг`); render();
  },
  bodyDel: el => { const row=S.profile.body.find(e=>e.id===el.dataset.id); if(row)Daily.stamp(S.profile,Daily.entryDate(S.profile,row),'deleted_body_'+row.id,true); S.profile.body = S.profile.body.filter(e => e.id !== el.dataset.id); saveProfile(); render(); },
  bodyTab: el => { S.bodyTab = el.dataset.t; buzz(6); render(); },
  measKey: el => { S.measKey = el.dataset.k; render(); },
  measAdd: () => {
    const dv = ($('#m-date') || {}).value, d = dv ? new Date(dv + 'T08:00').getTime() : Date.now();
    if (!Number.isFinite(d)) { toast('Проверьте дату'); return; }
    const e = { id:uid(), d }; let n = 0, bad = '';
    MEAS.forEach(([k, l]) => { const el = $('#m-' + k), v = el?.value.trim()?Number(el.value.trim().replace(',','.')):null; if (v == null) return; if (!Daily.validate(k,v)) { bad = bad || l; return; } e[k] = Math.round(v * 10) / 10; n++; });
    if (bad) { toast(`Проверьте поле «${bad}»: нужны сантиметры, например 72,5`); return; }
    if (!n) { toast('Заполните хотя бы один замер'); const f = $('#m-waist'); if (f) f.focus(); return; }
    const k=dayKey(d); if(k>Daily.clock(S.profile).day) return toast('Проверьте дату');
    MEAS.forEach(([key])=>{if(e[key]) Daily.measure(S.profile,k,key,e[key]);});
    Daily.stamp(S.profile,k,'removed_meas',false);
    MEAS.forEach(([k2]) => { const el = $('#m-' + k2); if (el) el.value = ''; });
    saveProfile(); buzz(10); toast('Замеры записаны'); render();
  },
  measDel: el => { const row=S.profile.meas.find(e=>e.id===el.dataset.id); if(row)Daily.stamp(S.profile,Daily.entryDate(S.profile,row),'deleted_meas_'+row.id,true); S.profile.meas = S.profile.meas.filter(e => e.id !== el.dataset.id); saveProfile(); render(); },
  phOpen: el => openSheet({ type:'ph', id:el.dataset.id, confirm:false }),
  phCmp: el => { if (!S.photos) return; S.photos.cmp[+el.dataset.i] = el.dataset.id; S.sheets = []; buzz(8); render(); },
  phDel: async el => {
    const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; }
    const id = el.dataset.id, P = S.photos; if (!P) return;
    const date=dayKey(P.list.find(p=>p.id===id)?.d);
    P.list = P.list.filter(p => p.id !== id); P.cmp = P.cmp.map(x => x === id ? null : x);
    await KV.set('ph:' + P.pid, P.list); KV.del('pb:' + id);
    if(S.pid===P.pid&&Daily.validDate(date)&&!P.list.some(p=>dayKey(p.d)===date)){Daily.stamp(S.profile,date,'photo',false);saveProfile();}
    const u = PHURL.get(id); if (u) { URL.revokeObjectURL(u); PHURL.delete(id); }
    S.sheets = []; toast('Фото удалено'); render();
  },
  warmup: el => {
    const w = curW(), xi = +el.dataset.x, x = w && w.exercises[xi]; if (!x) return;
    const ex = exById(x.ex), W = topWeight(w, x, ex.kind);
    if (!(W > 0)) { toast('Сначала введите рабочий вес'); return; }
    const ws = warmupSets(W, ex, S.profile.bar || 20);
    if (!ws.length) { toast('Вес небольшой — отдельная разминка не нужна'); return; }
    x.sets = [...ws.map(q => ({ warm:true, w:q.w, r:q.r })), ...x.sets.filter(q => !q.warm)];
    buzz(8); changed(); render(); toast(`Разминка к ${nf(W, 2)} кг: ${ws.map(q => `${nf(q.w, 2)}×${q.r}`).join(', ')}`);
  },
  setRir: el => { const c = ctx(el); if (!c) return; c.s.rir = +el.dataset.v; S.rirAsk = null; buzz(6); changed(); render(); },
  rirSkip: () => { S.rirAsk = null; render(); },
  toggleRir: () => { S.profile.rirAsk = S.profile.rirAsk === false; saveProfile(); buzz(8); render(); },
  period: el => { S.prog.period = el.dataset.p; S.countUp = true; render(); },
  metric: el => { S.prog.metric = el.dataset.m; render(); },
};

/* ================= inputs ================= */
const IN = {
  set: el => {
    const c = ctx(el); if (!c) return; const { w, x, s, ex } = c, f = el.dataset.f;
    let v = parseNum(el.value); if (v != null && f === 't' && ex.kind === 'cardio') v = Math.round(v * 60); if (v != null && f === 'r') v = Math.round(v);
    if (v == null) delete s[f]; else s[f] = v;
    changed(); liveStats(w);
    if (f === 'w' && ex.equip === 'barbell') { const pl = document.getElementById('pl-' + x.k); if (pl) pl.innerHTML = platesHTML(v ?? topWeight(w, x, ex.kind), S.profile.bar); }
  },
  title: el => { const w = curW(); if (w) { w.title = el.value; changed(); } },
  exNote: el => { const w = curW(), x = w && w.exercises[+el.dataset.x]; if (x) { x.note = el.value; changed(); } },
  pickQ: el => { const sh = top(); sh.q = el.value; sh.creating = false; const l = $('#pick-list'); if (l) { const tmp = document.createElement('div'); tmp.innerHTML = pickList(sh); morphChildren(l, tmp); l.scrollTop = 0; } },
  finNote: el => { top().note = el.value; },
  tplName: el => { top().draft.name = el.value; },
  tplReps: el => {
    const d = top().draft, it = d.items[+el.dataset.i], raw = el.value.trim();
    if (d.panteraDay && /[-–—]/.test(raw)) {
      it.reps = raw.replace(/[–—]/g, '-').replace(/\s/g, ''); return;
    }
    const v = parseNum(raw); it.reps = v == null ? null : Math.round(v);
  },
  npName: el => { top().newName = el.value; },
  syncToken: el => { top().token = el.value; },
  syncCode: el => { top().code = el.value; },
  chatText: el => { S.chatDraft = el.value; el.style.height = 'auto'; el.style.height = Math.min(120, el.scrollHeight) + 'px'; },
  wlName: el => { top().name = el.value; },
  edStart: el => { const w = S.editing; if (!w) return; const ms = new Date(el.value).getTime(); if (Number.isFinite(ms)) { const dur = w.end - w.start; w.start = ms; w.end = ms + dur; } },
  edDur: el => { const w = S.editing; if (!w) return; const m = parseNum(el.value); if (m > 0) w.end = w.start + Math.round(m) * 60000; },
};
const CHG = {
  progEx: el => { S.prog.ex = el.value; S.prog.metric = null; render(); },
  phAdd: async el => {
    const file = el.files && el.files[0]; el.value = ''; if (!file) return;
    if (!KV.db) { toast('В этом браузере фото сохранить не получится'); return; }
    try {
      toast('Сохраняю фото…');
      const pid=S.pid, side=$('#ph-side')?.value, dv=$('#ph-date')?.value, id=uid();
      if(!Daily.validDate(dv)||dv>Daily.clock(S.profile).day) return toast('Проверьте дату');
      const blob = await shrinkImage(file,1440,.82); if(pid!==S.pid)return;
      const d = dv ? new Date(dv + 'T12:00').getTime() : Date.now();
      if(!await KV.set('pb:' + id, blob)) throw Error('Storage');
      const list = (S.photos && S.photos.pid === pid) ? S.photos.list : ((await KV.get('ph:' + pid)) || []);
      list.push({ id, d, side }); list.sort((a, b) => a.d - b.d);
      if(!await KV.set('ph:'+pid,list)){await KV.del('pb:'+id);throw Error('Storage');}
      if(pid!==S.pid)return;
      Daily.stamp(S.profile,dv,'photo',true);saveProfile();
      PHURL.set(id, URL.createObjectURL(blob));
      S.photos = { pid, list, cmp:(S.photos && S.photos.pid === pid && S.photos.cmp) || [] }; buzz(10); toast('Фото добавлено'); render();
    } catch (e) { toast('Не получилось добавить фото. Попробуйте другое изображение'); }
  },
  cpName: el => { const p = ensureMeta().profiles.find(x => x.id === S.pid); if (!p) return; p.name = el.value.trim().slice(0, 24); saveMeta(); S.bubble = null; render(); schedulePush(); },
  imp: el => {
    const file = el.files && el.files[0]; el.value = ''; if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      let d; try { d = JSON.parse(rd.result); } catch (e) { toast('Не получилось прочитать файл: это не резервная копия'); return; }
      if (!d || d.app !== 'podhod') { toast('Это не файл резервной копии «Подхода»'); return; }
      flush(); syncCur(); let n = 0, np = 0;
      if (d.version === 2 && d.data && d.meta && Array.isArray(d.meta.profiles)) {
        const meta = ensureMeta();
        d.meta.profiles.forEach(p => {
          if (!p || !p.id || !d.data[p.id]) return;
          if (!meta.profiles.some(x => x.id === p.id)) { meta.profiles.push({ id:p.id, name:p.name || '', color:COLORS[p.color] ? p.color : nextColor() }); np++; }
          n += mergeInto(p.id, d.data[p.id]);
        });
        saveMeta();
      } else if (Array.isArray(d.workouts)) {
        n += mergeInto(S.pid, d);
      } else { toast('В файле нет тренировок'); return; }
      loadProfileData(); S.sheets = []; S.bubble = null;
      toast(`Восстановлено: ${n} ${plural(n, ['тренировка','тренировки','тренировок'])}${np ? `, профилей: ${np}` : ''}`); render();
    };
    rd.readAsText(file);
  },
};

/* ================= 2.2: companion growth, satiety, chests, wardrobe ================= */
/* Debug mode (?debug=1): shift «today» by whole days, add test workouts, open all chests. Invisible otherwise. */
const DBG = (() => { try { return /[?&]debug=1(&|$)/.test(location.search); } catch (e) { return false; } })();
const dbgShift = () => { try { return +(localStorage.getItem('podhod-dbg-shift') || 0) || 0; } catch (e) { return 0; } };
if (DBG) { const realNow = Date.now.bind(Date); Date.now = () => realNow() + dbgShift() * DAY; }

const mulberry32 = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const seed32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
const keyDay = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1).getTime(); };

/* ---- freeze: once a month, for illness or a holiday — satiety and the week streak stop ---- */
const freezeOf = p => (p && Array.isArray(p.freeze) ? p.freeze : []).filter(f => f && Number.isFinite(f.from) && Number.isFinite(f.to));
function frozenNow(fr, now = Date.now()) { const d = startOfDay(now); return freezeOf({ freeze:fr }).find(f => d >= startOfDay(f.from) && d <= startOfDay(f.to)) || null; }
function canFreeze(fr, now = Date.now()) { const d = new Date(now), m0 = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); return !frozenNow(fr, now) && !freezeOf({ freeze:fr }).some(f => f.from >= m0); }
function frozenDays(a, b, fr) { let n = 0; freezeOf({ freeze:fr }).forEach(f => { const x = Math.max(a, startOfDay(f.from)), y = Math.min(b, startOfDay(f.to)); if (y >= x) n += daysBetween(x, y) + 1; }); return n; }
function weekFrozen(ws, fr) {
  return freezeOf({ freeze:fr }).some(f => { const len = daysBetween(f.from, f.to) + 1; if (len < 1) return false; const a = Math.max(ws, startOfDay(f.from)), b = Math.min(addDays(ws, 6), startOfDay(f.to)); return b >= a && daysBetween(a, b) + 1 >= Math.min(3, len); });
}

/* ---- satiety: derived from workout dates only. 100 after a workout, two free days, then −20 a day ---- */
function satietyOf(list, fr, now = Date.now()) {
  const last = list && list[0]; if (!last) return { v:100, days:null, state:'new' };
  let days = daysBetween(last.start, now);
  if (days > 0) days -= frozenDays(addDays(startOfDay(last.start), 1), startOfDay(now), fr);
  days = Math.max(0, days);
  const v = days <= 2 ? 100 : Math.max(0, 100 - 20 * (days - 2));
  return { v, days, state: days >= 7 ? 'sleep' : v < 30 ? 'sad' : v < 60 ? 'hungry' : 'fed' };
}
function mateMood(list, goal, live, fr) {
  if (live) return 'fire';
  const s = satietyOf(list, fr);
  if (s.state === 'sleep') return 'sleepy';
  if (s.state === 'hungry' || s.state === 'sad') return 'calm';
  const m = moodOf(list, goal, false); return m === 'sleepy' ? 'calm' : m;
}

/* ---- chests: one per real workout (6+ working sets), one per calendar day; the contents follow from the workout id ---- */
const CH_MIN_SETS = 6;
const SHOP_COST = { c:100, r:300, e:700 };
const CCACHE = new WeakMap();
function workoutChests(c) {
  const goal = c.profile.goal || 3, hit = CCACHE.get(c.D);
  if (hit && hit.n === c.workouts.length && hit.goal === goal) return hit.list;
  const asc = [...c.workouts].sort((a, b) => a.start - b.start), days = new Set(), list = [];
  asc.forEach(w => {
    if (wStats(w).sets < CH_MIN_SETS) return;
    if (w.ad && daysBetween(w.start, w.ad) > 2) return; // added via «Прошедшая» more than two days later
    const dk = dayKey(w.start); if (days.has(dk)) return; days.add(dk);
    list.push({ id:w.id, start:w.start, title:w.title || '', prs:c.D.prCount[w.id] || 0, gold:false });
  });
  // golden chest: the first chest after the moment all weekly quests were done
  const byWeek = new Map(); list.forEach(ch => { const ws = weekStart(ch.start); if (!byWeek.has(ws)) byWeek.set(ws, []); byWeek.get(ws).push(ch); });
  byWeek.forEach((chs, ws) => {
    if (!questsFor(c, ws).every(q => q.done)) return;
    const wk = inWeek(c.workouts, ws).sort((a, b) => a.start - b.start), done = wk.find(w => questsFor(c, ws, w.start).every(q => q.done));
    const g = done && chs.find(ch => ch.start >= done.start); if (g) g.gold = true;
  });
  CCACHE.set(c.D, { n:c.workouts.length, goal, list });
  return list;
}
function chestState(c = ctxLocal()) {
  const ch = c.profile.chest || {}, op = ch.op || {};
  const st = (Array.isArray(ch.st) ? ch.st : []).map(id => { const m = /^rk-(\d+)-/.exec(id); return { id, start:ch.at || 0, title:'', prs:0, gold:!!m, starter:true, rank:m ? +m[1] : null, gift:id.startsWith('gf-') }; });
  const all = [...st, ...workoutChests(c)];
  return { all, closed:all.filter(x => !op[x.id]), op };
}
function rollChest(ch) {
  const r = mulberry32(seed32(ch.id + 'chest')), x = r(), at = ch.start || Date.now();
  let L = .03, E = .07, R = .22;
  if (ch.prs >= 1) { L = .05; E = .1; R = .27; }
  if (ch.prs >= 3) { L = .07; E = .12; R = .3; }
  if (ch.gold) { L = Math.max(L, .1); E = Math.max(E, .2); R = 1 - L - E; }
  const rar = x < L ? 'l' : x < L + E ? 'e' : x < L + E + R ? 'r' : 'c', pool = POOL[rar].filter(i => inSeason(i, at));
  return pool[Math.floor(r() * pool.length)].id;
}
/* collection: items from opened chests + bought; duplicates turn into sparks (10 each) */
function collOf(prof, workouts) {
  const ch = (prof && prof.chest) || {}, op = ch.op || {}, ids = new Set((workouts || []).map(w => w.id)), cnt = {};
  let total = 0, opened = 0;
  Object.entries(op).forEach(([cid, it]) => { if (!ITEM[it] || (!/^(st|rk|gf)-/.test(cid) && !ids.has(cid))) return; cnt[it] = (cnt[it] || 0) + 1; total++; opened++; });
  const buy = (Array.isArray(ch.buy) ? ch.buy : []).filter(b => b && ITEM[b.id]);
  buy.forEach(b => { cnt[b.id] = (cnt[b.id] || 0) + 1; total++; });
  const uniq = Object.keys(cnt).length, spent = buy.reduce((a, b) => a + (+b.c || 0), 0);
  const gift = ch.gift && +ch.gift.s > 0 ? +ch.gift.s : 0;
  return { cnt, uniq, total, opened, old:+ch.old || 0, sparks:Math.max(0, (total - uniq) * 10 + gift - spent), has:id => !!cnt[id] };
}
function gearOf(prof, coll) {
  const g = {}, src = (prof && prof.gear && typeof prof.gear === 'object') ? prof.gear : {};
  SLOT_ORDER.forEach(s => { const id = src[s]; if (typeof id === 'string' && ITEM[id] && ITEM[id].s === s && (!coll || coll.has(id))) g[s] = id; });
  return g;
}
const mateOf = (prof, workouts) => { const coll = collOf(prof, workouts); return { coll, stage:stageOf((workouts || []).length), gear:gearOf(prof, coll) }; };
/* first run of 2.2 for a profile: past workouts count as already opened chests, plus three starter chests */
function ensureChest() {
  const p = S.profile; let ch = false;
  if (!p.chest || !p.chest.v || typeof p.chest.op !== 'object') {
    const op = {}; workoutChests(ctxLocal()).forEach(c => { op[c.id] = rollChest(c); });
    p.chest = { v:1, at:Date.now(), st:[1, 2, 3].map(() => 'st-' + uid()), op, buy:[], old:Object.keys(op).length };
    ch = true;
  } else if (Array.isArray(p.chest.imp) && p.chest.imp.length) { // workouts restored from an old backup or an older phone — no chest avalanche
    const imp = new Set(p.chest.imp); workoutChests(ctxLocal()).forEach(c => { if (imp.has(c.id) && !p.chest.op[c.id]) { p.chest.op[c.id] = rollChest(c); p.chest.old = (+p.chest.old || 0) + 1; } });
    delete p.chest.imp; ch = true;
  }
  if (ch) markDirty();
  return ch;
}
const mateName = k => CHARS[k] ? CHARS[k].name : 'Напарник';
const GROW_TXT = ['', 'Подрос и окреп — больше не малыш.', 'Плечи шире, шаг увереннее.', 'Повязка чемпиона и пресс кубиками.', 'Сияние и искры — так выглядит легенда.', 'Второй круг сияния и звёздная пыль.', 'Золотое сияние — навсегда.'];
const bubbleKey = m => m.mood + '|' + (m.sd ? m.sd.done + '/' + m.sd.due.length : '');
const cntW = n => `${n} ${plural(n, ['тренировка','тренировки','тренировок'])}`;

/* ================= supplements: a private daily plan ================= */
const SUP_WHEN = [['am','Утро'],['day','День'],['pm','Вечер'],['pre','До тренировки'],['post','После тренировки'],['any','В любое время']];
const SUP_UNITS = ['г','мг','мкг','МЕ','капс.','таб.','мл','ложка','порция'];
const SUP_QUICK = [['Креатин','5','г','am'],['Протеин','30','г','post'],['Витамин D','2000','МЕ','am'],['Омега-3','2','капс.','day'],['Магний','400','мг','pm'],['Цинк','25','мг','pm'],['Мультивитамины','1','таб.','am'],['Коллаген','10','г','am']];
const WD_ORDER = [1, 2, 3, 4, 5, 6, 0];
const supDose = s => { const v = parseNum(s && s.dose); return v > 0 ? v : null; };
const doseTxt = s => s.dose ? `${String(s.dose).replace('.', ',')} ${s.unit || ''}`.trim() : '';
function supDue(s, day) {
  if (!s || s.off || swHid(s.id)) return false;
  if (Array.isArray(s.days) && s.days.length && !s.days.includes(new Date(day).getDay())) return false;
  if (s.cf) { const a = startOfDay(s.cf); if (day < a || (s.cd > 0 && day >= addDays(a, s.cd))) return false; }
  return true;
}
function supCourse(s, day) { if (!s.cf || !(s.cd > 0)) return null; const a = startOfDay(s.cf), b = addDays(a, s.cd); return day < a ? { st:'soon', a, b } : day >= b ? { st:'over', a, b } : { st:'on', a, b, n:daysBetween(a, day) + 1 }; }
function supDay(p, day) {
  const due = (p.supps || []).filter(s => supDue(s, day)), taken = new Set((p.slog || {})[dayKey(day)] || []);
  const done = due.filter(s => taken.has(s.id)).length;
  return { due, taken, done, full:due.length > 0 && done === due.length };
}
function supLeft(s) { if (s.stock == null) return null; const d = supDose(s); if (!d) return null; const perDay = d * ((Array.isArray(s.days) && s.days.length ? s.days.length : 7) / 7); return Math.floor(s.stock / perDay + 1e-9); }
const SBC = { k:'', v:0 };
function supBest(p) {
  const full = [...new Set(p.sfull || [])].sort(), k = full.length + '|' + full[0] + '|' + full[full.length - 1] + '|' + JSON.stringify((p.supps || []).map(s => [s.days, s.cf, s.cd, s.off]));
  if (SBC.k === k) return SBC.v;
  let best = 0, run = 0, prev = null;
  full.forEach(dk => {
    const d = keyDay(dk);
    if (prev != null) { let gap = false; for (let x = addDays(prev, 1); x < d; x = addDays(x, 1)) if ((p.supps || []).some(s => supDue(s, x))) { gap = true; break; } run = gap ? 1 : run + 1; } else run = 1;
    best = Math.max(best, run); prev = d;
  });
  SBC.k = k; SBC.v = best; return best;
}
function supStreak(p, now = Date.now()) {
  const full = new Set(p.sfull || []); if (!full.size) return 0;
  const first = keyDay([...full].sort()[0]);
  let day = startOfDay(now), n = 0;
  if (!full.has(dayKey(day))) day = addDays(day, -1); // today is still in progress
  while (day >= first) { const k = dayKey(day); if (full.has(k)) n++; else if ((p.supps || []).some(s => supDue(s, day))) break; day = addDays(day, -1); }
  return n;
}
const supXP = p => (Array.isArray(p.sfull) ? p.sfull.length : 0) * 10;
const supShared = p => supXP(p) + [7, 30].filter(n => supBest(p) >= n).length * 30; // the partner only gets this number
function supToggle(id, day) {
  const p = S.profile, k = dayKey(day), s = p.supps.find(x => x.id === id); if (!s) return null;
  const list = p.slog[k] || (p.slog[k] = []), i = list.indexOf(id), d = supDose(s), on = i < 0;
  if (!on) { list.splice(i, 1); if (s.stock != null && d) s.stock = Math.round((s.stock + d) * 1000) / 1000; }
  else { list.push(id); if (s.stock != null && d) s.stock = Math.max(0, Math.round((s.stock - d) * 1000) / 1000); }
  if (!list.length) delete p.slog[k];
  const st = supDay(p, day), f = new Set(p.sfull); if (st.full) f.add(k); else f.delete(k); p.sfull = [...f].sort();
  saveProfile();
  return { on, full:st.full };
}
function supSub(s, day) {
  const parts = [], dose = doseTxt(s); if (dose) parts.push(dose);
  if (s.note) parts.push(s.note);
  if (Array.isArray(s.days) && s.days.length && s.days.length < 7) parts.push(WD_ORDER.filter(d => s.days.includes(d)).map(d => WD[d]).join(', '));
  const c = supCourse(s, day);
  if (c) parts.push(c.st === 'on' ? `курс: день ${c.n} из ${s.cd}` : c.st === 'soon' ? `курс с ${dShort(c.a)}` : 'курс завершён');
  const left = supLeft(s);
  if (s.stock != null) parts.push(s.stock <= 0 ? 'запас закончился' : `осталось ${nf(s.stock, 2)} ${s.unit || ''}${left != null ? ` ≈ ${left} ${plural(left, ['день','дня','дней'])}` : ''}`.trim());
  if (s.off) parts.push('на паузе');
  return parts.join(' · ');
}
const supLow = p => (p.supps || []).filter(s => !s.off && s.stock != null && (s.stock <= 0 || (supLeft(s) != null && supLeft(s) <= 7)));

/* ================= 2.2 views ================= */
function hungerHTML() {
  const fz = frozenNow(S.profile.freeze), k = charOf(curProf()), nm = esc(mateName(k));
  if (fz) return `<div class="calm" data-key="calm-fz">${icon('snow')}<span><b>Заморозка до ${dayMonth(fz.to)}.</b> Сытость и серия недель на паузе — выздоравливайте и отдыхайте спокойно.</span></div>`;
  const s = satietyOf(S.workouts, S.profile.freeze); if (s.state === 'new' || s.state === 'fed') return '';
  const d = `${s.days} ${plural(s.days, ['день','дня','дней'])} без тренировки`;
  if (s.state === 'sleep') return `<div class="calm" data-key="calm-s">${icon('moon')}<span><b>${nm} ${vb(k, 'уснул', 'уснула')}</b> — ${d}. Любая тренировка разбудит, и сытость сразу станет 100%.</span></div>`;
  return `<div class="calm" data-key="calm-h">${icon('heart')}<span><b>${nm} ${vb(k, 'проголодался', 'проголодалась')}</b> — ${d}. Лёгкая тренировка вернёт в форму.</span></div>`;
}
function satHTML(sat, fz) {
  const v = sat.state === 'new' ? 0 : sat.v, cls = fz ? 'frz' : sat.v < 30 ? 'low' : sat.v < 60 ? 'mid' : '';
  return `<div class="sat"><div class="sat-top"><span>Сытость${fz ? ' · заморожено' : ''}</span><b>${sat.state === 'new' ? '—' : sat.v + '%'}</b></div><div class="sat-bar" role="progressbar" aria-label="Сытость" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"><i class="${cls}" style="width:${v}%"></i></div></div>`;
}
function supCardHTML() {
  const p = S.profile; if (!p.supps.length) return '';
  const day = startOfDay(Date.now()), st = supDay(p, day), low = supLow(p);
  if (!st.due.length && !low.length) return '';
  const chips = st.due.map(s => { const on = st.taken.has(s.id); return `<button class="sup-chip${on ? ' on' : ''}" data-key="sc-${esc(s.id)}" data-act="supTake" data-id="${esc(s.id)}" data-day="${day}" aria-pressed="${on}" aria-label="${esc(s.name)}${on ? ', принято' : ''}">${icon(on ? 'check' : 'pill')}<span>${esc(s.name)}${s.dose ? `<small>${esc(doseTxt(s))}</small>` : ''}</span></button>`; }).join('');
  return `<section class="sec"><div class="sec-head"><h2 class="h2">${st.due.length ? `Добавки · ${st.done} из ${st.due.length}` : 'Добавки'}</h2><button class="btn btn-sm btn-ghost" data-act="nav" data-v="supp">Все ${icon('chevron')}</button></div>
    ${chips ? `<div class="sup-chips">${chips}</div>` : ''}${low.length ? `<p class="sup-low">${icon('box')}<span>Заканчивается: ${low.map(s => esc(s.name)).join(', ')}</span></p>` : ''}</section>`;
}
function dbgHTML() {
  if (!DBG) return '';
  const sh = dbgShift();
  return `<section class="dbg" aria-label="Режим отладки"><b>Отладка</b><span>Сегодня: ${dayMonth(Date.now())} (${sh >= 0 ? '+' : ''}${sh} дн.)</span>
    <div class="row"><button class="btn btn-sm" data-act="dbgDay" data-d="-1">−1 день</button><button class="btn btn-sm" data-act="dbgDay" data-d="1">+1 день</button><button class="btn btn-sm" data-act="dbgDay" data-d="0">Сброс</button>
    <button class="btn btn-sm" data-act="dbgWorkout">+ тренировка</button><button class="btn btn-sm" data-act="dbgChests">+3 сундука</button><button class="btn btn-sm" data-act="dbgOpenAll">Открыть все</button></div></section>`;
}
function tileHTML(it, own, on, act, extra = '') {
  return `<button class="tile${on ? ' on' : ''}${own ? '' : ' lock'}${it.s === 'bg' ? ' bgt' : ''}" style="--rc:${RAR[it.r].col}" data-key="t-${it.id}" data-act="${act}" data-id="${it.id}" aria-pressed="${!!on}" aria-label="${own ? esc(it.n) : 'Не найдена'}: ${RAR[it.r].n.toLowerCase()}, ${SLOTS[it.s].toLowerCase()}${on ? ', сейчас на напарнике' : ''}"><i class="rd"></i>${thumbSVG(it.id, null, !own)}<span>${own ? esc(it.n) : '???'}</span><small>${extra || (it.mo && !own ? 'сезон' : RAR[it.r].s)}</small></button>`;
}

function viewSupp() {
  const head = headHTML('Добавки', `${icon('pill')} Свой план приёма`);
  if (!ready()) return head + loadingHTML();
  const p = S.profile, today = startOfDay(Date.now());
  if (!p.supps.length) {
    return `${head}<div class="empty sup-empty"><h3>Составьте свой план</h3><p>Креатин, витамины, протеин — отмечайте приём галочкой каждый день. Доза, время, дни недели, курсы и запас — как вам удобно. План видите только вы.</p></div>
      <section class="sec"><div class="sec-head"><h2 class="h2">Быстрый старт</h2></div><div class="sup-quick">${SUP_QUICK.map(([n, d, u], i) => `<button class="chip" data-act="supQuick" data-i="${i}">${icon('plus')} ${esc(n)} <small>${esc(d)} ${esc(u)}</small></button>`).join('')}</div>
      <button class="btn btn-primary btn-block" style="margin-top:14px" data-act="supNew">${icon('plus')} Своя добавка</button></section>`;
  }
  if (S.supOrder) {
    const rows = p.supps.map((s, i) => `<div class="sup-ord" data-key="so-${esc(s.id)}"><span class="sup-ord-n">${i + 1}</span><span class="sup-ord-t"><b>${esc(s.name)}</b><small>${esc((SUP_WHEN.find(w => w[0] === s.when) || SUP_WHEN[5])[1])}${s.dose ? ' · ' + esc(doseTxt(s)) : ''}</small></span><button class="icon-btn" data-act="supMove" data-i="${i}" data-d="-1" aria-label="Выше: ${esc(s.name)}"${i ? '' : ' disabled'}>${icon('up')}</button><button class="icon-btn" data-act="supMove" data-i="${i}" data-d="1" aria-label="Ниже: ${esc(s.name)}"${i < p.supps.length - 1 ? '' : ' disabled'}>${icon('down')}</button></div>`).join('');
    return `${head}<section class="sec" style="margin-top:4px"><div class="sec-head"><h2 class="h2">Порядок приёма</h2><button class="btn btn-sm btn-primary" data-act="supOrder">Готово</button></div><div class="panel sup-list">${rows}</div><p class="fine">В этом порядке добавки стоят в списке внутри каждого времени приёма.</p></section>`;
  }
  const day = Math.max(addDays(today, -6), Math.min(today, S.supDay || today)), st = supDay(p, day), streak = supStreak(p), low = supLow(p);
  const lbl = day === today ? 'Сегодня' : day === addDays(today, -1) ? 'Вчера' : `${WD_FULL[new Date(day).getDay()]}, ${dayMonth(day)}`;
  const row = (s, on) => `${swOpen('s', s.id)}<div class="sup-row${on ? ' on' : ''}" data-key="sp-${esc(s.id)}"><button class="sup-check" data-act="supTake" data-id="${esc(s.id)}" data-day="${day}" aria-pressed="${on}" aria-label="${on ? 'Отменить приём' : 'Принял'}: ${esc(s.name)}">${icon('check')}</button><button class="sup-main" data-act="supEdit" data-id="${esc(s.id)}" aria-label="Изменить: ${esc(s.name)}"><b>${esc(s.name)}</b>${supSub(s, day) ? `<small>${esc(supSub(s, day))}</small>` : ''}</button></div>${swClose()}`;
  const groups = SUP_WHEN.map(([k, l]) => { const items = st.due.filter(s => (SUP_WHEN.some(w => w[0] === s.when) ? s.when : 'any') === k); return items.length ? `<section class="sec" data-key="sg-${k}"><div class="sec-head"><h2 class="h2">${l}</h2><span class="h2">${items.filter(s => st.taken.has(s.id)).length}/${items.length}</span></div><div class="panel sup-list">${items.map(s => row(s, st.taken.has(s.id))).join('')}</div></section>` : ''; }).join('');
  const rest = p.supps.filter(s => !st.due.includes(s) && !swHid(s.id));
  const restH = rest.length ? `<section class="sec" data-key="sg-off"><div class="sec-head"><h2 class="h2">Не в этот день</h2></div><div class="panel sup-list">${rest.map(s => `<div class="sup-row off" data-key="sx-${esc(s.id)}"><span class="sup-check" aria-hidden="true">${icon('moon')}</span><button class="sup-main" data-act="supEdit" data-id="${esc(s.id)}" aria-label="Изменить: ${esc(s.name)}"><b>${esc(s.name)}</b>${supSub(s, day) ? `<small>${esc(supSub(s, day))}</small>` : ''}</button></div>`).join('')}</div></section>` : '';
  const pct = st.due.length ? st.done / st.due.length * 100 : 0;
  return `${head}
    <div class="sup-day"><button class="icon-btn" data-act="supDayShift" data-d="-1" aria-label="Предыдущий день"${day <= addDays(today, -6) ? ' disabled' : ''}>${icon('back')}</button><b>${lbl}</b><button class="icon-btn" data-act="supDayShift" data-d="1" aria-label="Следующий день"${day >= today ? ' disabled' : ''}>${icon('chevron')}</button></div>
    <section class="panel sup-sum${st.full ? ' full' : ''}"><div class="sup-sum-top"><div class="hs"><b>${st.done}<small>/${st.due.length}</small></b><span>принято</span></div><div class="hs"><b>${icon('flame')}${streak}</b><span>${plural(streak, ['день','дня','дней'])} подряд</span></div><div class="hs"><b>+10</b><span>XP за полный день</span></div></div>
      <span class="q-bar"><i style="width:${pct.toFixed(1)}%"></i></span>${st.full ? `<p class="sup-done">${icon('check')} План на ${day === today ? 'сегодня' : 'этот день'} выполнен</p>` : !st.due.length ? '<p class="sup-done muted">В этот день по плану ничего нет</p>' : ''}</section>
    ${low.length ? `<div class="banner warn">${'<div class="banner-t">' + icon('box') + `<span><b>Заканчивается запас:</b> ${low.map(s => esc(s.name) + (s.stock <= 0 ? ' — закончился' : ` — ≈ ${supLeft(s)} ${plural(supLeft(s), ['день','дня','дней'])}`)).join(', ')}. Обновите запас в карточке добавки.</span></div>`}</div>` : ''}
    ${groups}${restH}
    <div class="row sup-actions"><button class="btn btn-add" data-act="supNew">${icon('plus')} Добавить</button>${p.supps.length > 1 ? `<button class="btn" data-act="supOrder">${icon('swap')} Порядок</button>` : ''}</div>
    <p class="fine">План видите только вы — партнёру он не передаётся. Полный день по плану — +10 XP, 7 и 30 дней подряд — достижения.</p>`;
}

/* ================= 2.2 sheets ================= */
SHEETS.ward = sh => {
  const p = curProf(), kind = charOf(p), m = mateOf(S.profile, S.workouts), coll = m.coll, cs = chestState(), slot = sh.slot || 'all';
  const own = Object.keys(coll.cnt), cnt = s => own.filter(id => ITEM[id].s === s).length;
  const tiles = ITEMS.filter(it => slot === 'all' || it.s === slot).map(it => tileHTML(it, coll.has(it.id), m.gear[it.s] === it.id, 'wear', coll.cnt[it.id] > 1 ? `×${coll.cnt[it.id]} · ${RAR[it.r].s}` : '')).join('');
  return `${sheetHead('Гардероб', `${esc(mateName(kind))} · ${stName(m.stage, kind)}`)}<div class="sheet-body">
    <div class="wardtop">${mateCell(kind, 'happy', { stage:m.stage.k, gear:m.gear, label:`${mateName(kind)} в гардеробе` }, 'mate-l')}<div class="wt-main">
      <div class="wstat"><b>${coll.uniq} / ${ITEMS.length}</b><span>собрано вещей</span></div><div class="wbar"><i style="width:${(coll.uniq / ITEMS.length * 100).toFixed(1)}%"></i></div>
      <div class="spark">${icon('spark', 'ic-f')} ${coll.sparks} ${plural(coll.sparks, ['искра','искры','искр'])}</div>
      <div class="row"><button class="btn btn-sm" data-act="shop">Обменять искры</button>${cs.closed.length ? `<button class="btn btn-sm btn-primary" data-act="chestOpenNext">${icon('chest')} Сундуки: ${cs.closed.length}</button>` : ''}</div></div></div>
    <div class="chips slots" role="group" aria-label="Слот">${[['all', 'Все', own.length], ...SLOT_ORDER.map(s => [s, SLOTS[s], cnt(s)])].map(([k, l, n]) => `<button class="chip" data-act="wardSlot" data-s="${k}" aria-pressed="${slot === k}">${l} ${n}</button>`).join('')}</div>
    <div class="tiles">${tiles}</div>
    <p class="hint2">Нажмите на вещь, чтобы надеть или снять. Рекорд в тренировке повышает шанс редкой вещи. Повторы и подарки дня дают искры: 100 — обычная вещь, 300 — редкая, 700 — эпическая. Сундук — за тренировку от ${CH_MIN_SETS} рабочих подходов (один в день), за каждый новый ранг и за каждый седьмой подарок дня. Сезонные вещи выпадают только в свой месяц.</p></div>`;
};
SHEETS.shop = sh => {
  const coll = collOf(S.profile, S.workouts), sel = sh.sel && ITEM[sh.sel], cost = sel ? SHOP_COST[sel.r] : 0;
  const sec = (r, c) => { const list = POOL[r].filter(it => !coll.has(it.id) && inSeason(it)); return `<div class="sblock"><b>${r === 'c' ? 'Обычные' : r === 'r' ? 'Редкие' : 'Эпические'} · ${c} искр</b>${list.length ? `<div class="tiles">${list.map(it => tileHTML(it, true, sh.sel === it.id, 'shopSel', `${c} искр`)).join('')}</div>` : '<p class="fine">Все уже собраны.</p>'}</div>`; };
  return `${sheetHead('Обмен искр', `${icon('spark', 'ic-f')} ${coll.sparks} ${plural(coll.sparks, ['искра','искры','искр'])}`)}<div class="sheet-body">
    <p class="fine" style="margin-top:0">Повтор из сундука — 10 искр, подарок дня — от 5 до 15. Выберите вещь, которой ещё нет. Легендарные — только из сундуков, сезонные — только в свой месяц.</p>
    ${sec('c', 100)}${sec('r', 300)}${sec('e', 700)}</div>
    <footer class="sheet-foot"><button class="btn" data-act="closeSheet">Назад</button><button class="btn btn-primary" data-act="shopBuy"${sel && coll.sparks >= cost ? '' : ' disabled'}>${sel ? (coll.sparks >= cost ? `Взять «${esc(sel.n)}» за ${cost}` : `Нужно ${cost} искр`) : 'Выберите вещь'}</button></footer>`;
};
SHEETS.chest = sh => {
  const cs = chestState(), ch = cs.all.find(x => x.id === sh.cid);
  if (!ch) return `${sheetHead('Сундук')}<div class="sheet-body"><p class="muted">Этот сундук больше не доступен: тренировку удалили.</p></div>`;
  const kind = charOf(curProf()), m = mateOf(S.profile, S.workouts), type = ch.gold ? 'gold' : 'std';
  const from = ch.rank != null ? `За ранг «${esc(rankName(ch.rank * 5 + 1))}»` : ch.gift ? 'Подарок за 7 дней' : ch.starter ? 'Стартовый сундук' : `За «${esc(ch.title || 'Тренировка')}» · ${dayMonth(ch.start)}`;
  const left = cs.closed.filter(x => x.id !== ch.id).length;
  if (sh.phase !== 'open') {
    const why = ch.rank != null ? 'Награда за новый ранг. Внутри минимум редкая вещь, а шанс эпической и легендарной выше.' : ch.gift ? 'Каждый седьмой подарок дня — сундук.' : ch.gold ? 'Золотой сундук — за неделю со всеми заданиями. Внутри минимум редкая вещь.' : ch.prs ? `Рекорд${ch.prs > 1 ? 'ы' : ''} в тренировке ${ch.prs > 1 ? 'подняли' : 'поднял'} шанс редкой вещи.` : ch.starter ? 'Подарок к новой версии: напарник может носить вещи.' : 'Внутри — вещь для напарника.';
    return `${closeOnly()}<div class="sheet-body"><div class="reveal"><button class="chest-tap${sh.phase === 'shake' ? ' busy' : ''}" data-act="chestOpen" aria-label="Открыть сундук">${chestSVG(type, false, sh.phase === 'shake' && ITEM[cs.op[ch.id]] ? ITEM[cs.op[ch.id]].r : 'c', sh.phase === 'shake' ? 'shake' : 'idle')}</button>
      <div class="eyebrow">${from}</div><h2 id="sheet-title" class="big-title">${ch.gold ? 'Золотой сундук' : 'Сундук'}</h2><p>${why}</p></div></div>
      <footer class="sheet-foot"><button class="btn btn-primary btn-lg btn-block" data-act="chestOpen"${sh.phase === 'shake' ? ' disabled' : ''}>${sh.phase === 'shake' ? 'Открываем…' : 'Открыть'}</button></footer>`;
  }
  const id = cs.op[ch.id], it = ITEM[id]; if (!it) return `${sheetHead('Сундук')}<div class="sheet-body"><p class="muted">Пусто.</p></div>`;
  const preview = { ...m.gear, [it.s]:id }, on = m.gear[it.s] === id;
  return `${closeOnly()}<div class="sheet-body"><div class="reveal rr-${it.r}">${chestSVG(type, true, it.r)}${mateCell(kind, 'fire', { stage:m.stage.k, gear:preview, still:true }, 'mate-r')}
    <span class="rch" style="--rc:${RAR[it.r].col}">${RAR[it.r].n} · ${SLOTS[it.s]}</span><h2 id="sheet-title" class="big-title">${esc(it.n)}</h2>
    <p>${sh.dup ? 'Такая вещь уже была — повтор превратился в 10 искр.' : 'Новая вещь в гардеробе.'}</p></div></div>
    <footer class="sheet-foot">${on ? `<button class="btn" disabled>${icon('check')} На напарнике</button>` : `<button class="btn" data-act="chestWear" data-id="${id}">Надеть</button>`}${left ? `<button class="btn btn-primary" data-act="chestOpenNext">Ещё сундук · ${left}</button>` : `<button class="btn btn-primary" data-act="closeSheet">Готово</button>`}</footer>`;
};
SHEETS.grow = sh => {
  const kind = charOf(curProf()), m = mateOf(S.profile, S.workouts), st = STAGES[sh.k] || STAGES[0], nx = STAGES[sh.k + 1], n = S.workouts.length;
  return `${closeOnly()}<div class="sheet-body"><div class="done-hero grow-hero">${mateCell(kind, 'fire', { stage:st.k, gear:m.gear }, 'mate-g')}
    <h2 id="sheet-title" class="big-title">${esc(mateName(kind))} ${vb(kind, 'вырос', 'выросла')}: ${stName(st, kind).toLowerCase()}!</h2><p>${GROW_TXT[st.k] || ''}</p>
    ${nx ? `<span class="xp-chip">До «${stName(nx, kind)}» — ${cntW(nx.from - n)}</span>` : '<span class="xp-chip">Высшая стадия</span>'}</div></div>
    <footer class="sheet-foot"><button class="btn btn-primary btn-lg btn-block" data-act="closeSheet">Ура!</button></footer>`;
};
SHEETS.sup = sh => {
  const d = sh.d, unitOk = SUP_UNITS.includes(d.unit);
  return `${sheetHead(sh.isNew ? 'Новая добавка' : 'Добавка')}<div class="sheet-body">
    <label class="lbl">Название<input class="field" id="sup-name" data-in="supF" data-f="name" value="${esc(d.name)}" placeholder="Например, креатин" autocomplete="off" maxlength="40"></label>
    <div class="sup-dose"><label class="lbl">Доза<input class="field" id="sup-dose" data-in="supF" data-f="dose" value="${esc(d.dose)}" placeholder="5" inputmode="decimal" autocomplete="off" maxlength="8"></label>
      <div class="lbl">Единица<div class="chips wrap" role="group" aria-label="Единица">${SUP_UNITS.map(u => `<button class="chip" data-act="supSet" data-f="unit" data-v="${esc(u)}" aria-pressed="${d.unit === u}">${esc(u)}</button>`).join('')}${!unitOk && d.unit ? `<button class="chip" aria-pressed="true" disabled>${esc(d.unit)}</button>` : ''}</div></div></div>
    <div class="lbl" style="margin-top:12px">Когда принимать<div class="chips wrap" role="group" aria-label="Время приёма">${SUP_WHEN.map(([k, l]) => `<button class="chip" data-act="supSet" data-f="when" data-v="${k}" aria-pressed="${d.when === k}">${l}</button>`).join('')}</div></div>
    <div class="lbl" style="margin-top:12px">Дни недели<div class="chips wrap" role="group" aria-label="Дни недели"><button class="chip" data-act="supAllDays" aria-pressed="${!d.days.length}">Каждый день</button>${WD_ORDER.map(n => `<button class="chip" data-act="supDayT" data-v="${n}" aria-pressed="${d.days.includes(n)}">${WD[n]}</button>`).join('')}</div></div>
    <div class="srow"><div class="srow-t"><b>Курс</b><span>${d.course ? 'Добавка появляется в плане только на время курса' : 'Без срока — принимать постоянно'}</span></div><button class="switch" role="switch" aria-checked="${!!d.course}" aria-label="Курс" data-act="supCourseT"></button></div>
    ${d.course ? `<div class="sup-course"><label class="lbl">Начало<input class="field" type="date" id="sup-cf" data-in="supF" data-f="cf" value="${esc(d.cf)}"></label><div class="lbl">Длительность<div class="chips wrap" role="group" aria-label="Длительность курса">${[2, 4, 6, 8, 12].map(n => `<button class="chip" data-act="supSet" data-f="cw" data-v="${n}" aria-pressed="${+d.cw === n}">${n} нед.</button>`).join('')}</div></div></div>` : ''}
    <label class="lbl" style="margin-top:12px">Запас<input class="field" id="sup-stock" data-in="supF" data-f="stock" value="${esc(d.stock)}" placeholder="Например, 300" inputmode="decimal" autocomplete="off" maxlength="9"></label>
    <p class="fine" style="margin-top:6px">В тех же единицах, что и доза${d.unit ? ` (${esc(d.unit)})` : ''}. Каждая галочка уменьшает запас на дозу, а за неделю до конца появится напоминание. Пусто — не считать.</p>
    <label class="lbl" style="margin-top:12px">Заметка<input class="field" id="sup-note" data-in="supF" data-f="note" value="${esc(d.note)}" placeholder="После еды, запивать водой" autocomplete="off" maxlength="60"></label>
    ${sh.isNew ? '' : `<div class="srow"><div class="srow-t"><b>Пауза</b><span>Не показывать в плане, пока не включите снова</span></div><button class="switch" role="switch" aria-checked="${!!d.off}" aria-label="Пауза" data-act="supOffT"></button></div>`}
  </div><footer class="sheet-foot">${sh.isNew ? '' : `<button class="btn ${sh.confirm ? 'btn-danger' : 'btn-danger-soft'}" data-act="supDel">${sh.confirm ? 'Точно удалить' : 'Удалить'}</button>`}<button class="btn btn-primary" data-act="supSave">Сохранить</button></footer>`;
};

/* ================= 2.2 actions ================= */
function supDraft(s) {
  const cf = s && s.cf ? s.cf : null;
  return { name:s ? s.name : '', dose:s && s.dose != null ? String(s.dose) : '', unit:s ? (s.unit || '') : 'г', when:s ? (s.when || 'any') : 'am', days:s && Array.isArray(s.days) ? [...s.days] : [],
    course:!!(s && s.cf && s.cd), cf: cf ? dayKey(cf) : dayKey(Date.now()), cw: s && s.cd ? Math.max(1, Math.round(s.cd / 7)) : 8, stock:s && s.stock != null ? fmtIn(s.stock) : '', note:s ? (s.note || '') : '', off:!!(s && s.off) };
}
function wardPoke() { const svg = $('#sheet-root .mate-l .ch'); if (svg && !RM) { svg.classList.remove('poke'); void svg.getBoundingClientRect(); svg.classList.add('poke'); } }
function chestOpenId(cid) {
  const cs = chestState(), ch = cs.all.find(x => x.id === cid); if (!ch) return;
  S.sheets = S.sheets.filter(x => x.type !== 'chest');
  openSheet({ type:'chest', cid, phase: cs.op[cid] ? 'open' : 'closed', dup:false });
}
Object.assign(A, {
  mate: el => { A.poke(el); setTimeout(() => { if (!S.sheets.length) openSheet({ type:'ward', slot:'all' }); }, RM ? 0 : 420); },
  ward: () => { if (top() && top().type === 'prof') S.sheets = []; openSheet({ type:'ward', slot:'all' }); },
  wardSlot: el => { top().slot = el.dataset.s; render(); },
  wear: el => {
    const id = el.dataset.id, it = ITEM[id]; if (!it) return;
    const coll = collOf(S.profile, S.workouts);
    if (!coll.has(id)) { toast(`Пока не найдено · ${RAR[it.r].n.toLowerCase()} вещь`); buzz(6); sfx('locked'); return; }
    const g = S.profile.gear = gearOf(S.profile, coll);
    if (g[it.s] === id) delete g[it.s]; else g[it.s] = id;
    buzz(10); sfx('equip'); saveProfile(); render(); wardPoke();
  },
  shop: () => openSheet({ type:'shop', sel:null }),
  shopSel: el => { const sh = top(); sh.sel = sh.sel === el.dataset.id ? null : el.dataset.id; buzz(6); render(); },
  shopBuy: () => {
    const sh = top(), it = ITEM[sh.sel]; if (!it || it.r === 'l') return;
    const coll = collOf(S.profile, S.workouts), cost = SHOP_COST[it.r];
    if (coll.has(it.id) || coll.sparks < cost) return;
    S.profile.chest.buy.push({ id:it.id, at:Date.now(), c:cost });
    S.profile.gear = Object.assign(gearOf(S.profile, collOf(S.profile, S.workouts)), { [it.s]:it.id });
    saveProfile(); S.sheets.pop(); buzz([10, 40, 10]); sfx('buy'); toast(`«${it.n}» в гардеробе — уже на напарнике`); render(); wardPoke();
  },
  chestOpenNext: () => { const cs = chestState(); if (cs.closed.length) chestOpenId(cs.closed[0].id); },
  chestOpenFor: el => chestOpenId(el.dataset.id),
  chestOpen: () => {
    const sh = top(); if (!sh || sh.type !== 'chest' || sh.phase !== 'closed') return;
    const cs = chestState(), ch = cs.all.find(x => x.id === sh.cid); if (!ch) return;
    if (!cs.op[ch.id]) {
      const id = rollChest(ch), had = collOf(S.profile, S.workouts).has(id);
      S.profile.chest.op[ch.id] = id; sh.dup = had; saveProfile();
    }
    const it = ITEM[S.profile.chest.op[ch.id]], reveal = () => {
      if (top() !== sh) return;
      sh.phase = 'open'; render(); chestFlash(it.r);
      buzz(it.r === 'l' ? [40, 60, 40, 60, 120] : it.r === 'r' ? [30, 50, 30, 50, 60] : [20, 40, 20]); sfx('open' + it.r);
      if (it.r !== 'c') { const r = $('#sheet-root .reveal .chest'); const b = r ? r.getBoundingClientRect() : { left:innerWidth / 2, top:innerHeight / 3, width:0, height:0 }; confetti(b.left + b.width / 2, b.top + b.height / 2, it.r === 'l' ? 110 : 60); }
    };
    if (RM) { reveal(); return; }
    sh.phase = 'shake'; buzz(12); sfx('shake'); render(); setTimeout(reveal, 1350);
  },
  chestWear: el => {
    const id = el.dataset.id, it = ITEM[id]; if (!it) return;
    S.profile.gear = Object.assign(gearOf(S.profile, collOf(S.profile, S.workouts)), { [it.s]:id });
    saveProfile(); buzz(10); sfx('equip'); toast(`${mateName(charOf(curProf()))} в обновке: «${it.n}»`); render();
  },
  freezeOn: el => {
    const n = +el.dataset.d; if (!(n >= 1 && n <= 14) || !canFreeze(S.profile.freeze)) return;
    const a = startOfDay(Date.now()); S.profile.freeze.push({ from:a, to:addDays(a, n - 1) });
    saveProfile(); buzz([10, 40, 10]); toast(`Заморозка до ${dayMonth(addDays(a, n - 1))}`); render();
  },
  freezeOff: () => { const f = frozenNow(S.profile.freeze); if (!f) return; f.to = addDays(startOfDay(Date.now()), -1); saveProfile(); toast('Заморозка снята. С возвращением!'); render(); },
  /* supplements */
  supTake: el => {
    const r = supToggle(el.dataset.id, +el.dataset.day || startOfDay(Date.now())); if (!r) return;
    if (r.on) buzz(r.full ? [10, 40, 10] : 10); sfx(r.full ? 'supFull' : r.on ? 'sup' : 'unset'); if (r.full) toast('Все добавки по плану · +10 XP');
    S.bubble = null; render();
  },
  supDayShift: el => { const today = startOfDay(Date.now()), cur = Math.min(today, S.supDay || today); S.supDay = Math.max(addDays(today, -6), Math.min(today, addDays(cur, +el.dataset.d))); render(); },
  supNew: () => openSheet({ type:'sup', isNew:true, id:uid(), d:supDraft(null), confirm:false }),
  supQuick: el => { const q = SUP_QUICK[+el.dataset.i]; if (!q) return; const d = supDraft(null); d.name = q[0]; d.dose = q[1]; d.unit = q[2]; d.when = q[3]; openSheet({ type:'sup', isNew:true, id:uid(), d, confirm:false }); },
  supEdit: el => { const s = S.profile.supps.find(x => x.id === el.dataset.id); if (s) openSheet({ type:'sup', isNew:false, id:s.id, d:supDraft(s), confirm:false }); },
  supSet: el => { const sh = top(); sh.d[el.dataset.f] = el.dataset.v; render(); },
  supAllDays: () => { top().d.days = []; render(); },
  supDayT: el => { const d = top().d, v = +el.dataset.v, i = d.days.indexOf(v); if (i >= 0) d.days.splice(i, 1); else d.days.push(v); if (d.days.length === 7) d.days = []; render(); },
  supCourseT: () => { const d = top().d; d.course = !d.course; render(); },
  supOffT: () => { const d = top().d; d.off = !d.off; render(); },
  supSave: () => {
    const sh = top(), d = sh.d, name = (d.name || '').trim();
    if (!name) { toast('Введите название'); const n = $('#sup-name'); if (n) n.focus(); return; }
    const dose = parseNum(d.dose), stock = String(d.stock).trim() === '' ? null : parseNum(d.stock);
    const cf = d.course ? keyDay(d.cf || dayKey(Date.now())) : null;
    const s = { id:sh.id, name:name.slice(0, 40), dose: dose != null ? dose : (String(d.dose).trim() || ''), unit:String(d.unit || '').slice(0, 12), when:d.when || 'any', days:[...d.days].sort(), note:(d.note || '').trim().slice(0, 60) };
    if (d.course && Number.isFinite(cf)) { s.cf = cf; s.cd = Math.max(1, +d.cw || 8) * 7; }
    if (stock != null) s.stock = stock;
    if (d.off) s.off = true;
    const list = S.profile.supps, i = list.findIndex(x => x.id === sh.id);
    if (i >= 0) list[i] = s; else list.push(s);
    // the plan for today may have changed: refresh «full day» for today only, past days stay as they were
    const today = startOfDay(Date.now()), st = supDay(S.profile, today), f = new Set(S.profile.sfull); if (st.full) f.add(dayKey(today)); else f.delete(dayKey(today)); S.profile.sfull = [...f].sort();
    saveProfile(); S.sheets.pop(); buzz(10); toast(i >= 0 ? 'Сохранено' : `«${s.name}» в плане`); render();
  },
  supDel: () => {
    const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; }
    supRemove(sh.id); S.sheets.pop(); toast('Добавка удалена'); render();
  },
  supOrder: () => { S.supOrder = !S.supOrder; render(); },
  supMove: el => { const l = S.profile.supps, i = +el.dataset.i, j = i + +el.dataset.d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; buzz(6); saveProfile(); render(); },
  /* debug */
  dbgDay: el => { const d = +el.dataset.d; try { localStorage.setItem('podhod-dbg-shift', String(d ? dbgShift() + d : 0)); } catch (e) { /* storage off */ } S.bubble = null; render(); toast(`Сегодня: ${dayMonth(Date.now())}`); },
  dbgWorkout: () => {
    const now = Date.now(), w = { id:uid(), title:'Тест', tpl:null, start:now - 3600000, end:now, exercises:[{ k:uid(), ex:'bench', sets:Array.from({ length:4 }, () => ({ w:60, r:8, done:true })) }, { k:uid(), ex:'squat', sets:Array.from({ length:4 }, () => ({ w:80, r:6, done:true })) }] };
    commitWorkout(w);
  },
  dbgChests: () => { S.profile.chest.st.push(...[1, 2, 3].map(() => 'st-' + uid())); saveProfile(); toast('+3 сундука'); render(); },
  dbgOpenAll: () => { const cs = chestState(); cs.closed.forEach(ch => { S.profile.chest.op[ch.id] = rollChest(ch); }); saveProfile(); toast(`Открыто: ${cs.closed.length}`); render(); },
});
Object.assign(IN, {
  supF: el => { const sh = top(); if (sh && sh.d) sh.d[el.dataset.f] = el.value; },
});

SHEETS.news23 = () => `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  <ul class="pr-list news">
    <li>${icon('sound')}<span><b>Звуки</b> — щелчок подхода, отсчёт 3-2-1 в конце отдыха, фанфары за рекорд, сундуки и голос напарника. Громкость и выключатель — в настройках</span></li>
    <li>${icon('user')}<span><b>Один или с партнёром</b> — без партнёра нет чата и лишних предложений. Поменять можно в любой момент в настройках</span></li>
  </ul>
  <div class="lbl" style="margin-top:16px">Как тренируетесь${modeSeg('setMode')}</div>
</div><footer class="sheet-foot"><button class="btn" data-act="sndDemo">${icon('sound')} Послушать</button><button class="btn btn-primary" data-act="closeSheet">Готово</button></footer>`;
Object.assign(A, {
  setMode: el => {
    const v = el.dataset.v; if (v === 'solo' && (syncCfg() || cloudPartnersN())) { toast('Сначала отключите партнёра в настройках'); return; }
    ensureMeta().mode = v; saveMeta(); if (v === 'solo' && S.view === 'chat') S.view = 'today';
    buzz(8); render(); toast(v === 'pair' ? 'Режим «С партнёром»: подключить можно в настройках' : 'Режим «Один»');
  },
  wlMode: el => { top().mode = el.dataset.v; buzz(6); render(); },
  sndToggle: () => { const m = ensureMeta(), c = sndCfg(); m.snd = Object.assign(c, { on:!c.on }); saveMeta(); render(); if (m.snd.on) sfx('toggle'); },
  sndVol: el => { const m = ensureMeta(); m.snd = Object.assign(sndCfg(), { vol:+el.dataset.v }); saveMeta(); render(); sfx('set'); },
  sndCat: el => { const m = ensureMeta(), c = sndCfg(), k = el.dataset.k; c[k] = !c[k]; m.snd = c; saveMeta(); render(); sfx(k === 'train' ? 'set' : k === 'game' ? 'mate' : 'tap'); },
  sndDemo: () => { const m = ensureMeta(); if (!sndCfg().on) { m.snd = Object.assign(sndCfg(), { on:true }); saveMeta(); render(); } sfx('pr'); setTimeout(() => sfx('openr'), 900); setTimeout(() => sfx('mate'), 2000); },
});
/* ================= 2.4: ranks with rewards, daily gift ================= */
/* every new rank (5 levels) brings a golden chest; the first run gives one chest for the current rank */
function rankSync() {
  const ch = S.profile.chest; if (!ch) return null;
  const r = rankIdx(levelOf(totalXP(gameStats())).k);
  if (ch.rk == null) { ch.rk = r; ch.st.push(`rk-${r}-${uid()}`); markDirty(); schedulePush(); return null; }
  if (r <= ch.rk) return null;
  for (let i = ch.rk + 1; i <= r; i++) ch.st.push(`rk-${i}-${uid()}`);
  ch.rk = r; saveProfile(); return r;
}
const giftToday = () => { const ch = S.profile.chest; return !!ch && ((ch.gift || {}).d || '') !== dayKey(Date.now()); };
function rankLadder(k, xp) {
  const cur = rankIdx(k), last = Math.max(RANKS.length - 1, cur);
  const rows = Array.from({ length:last + 1 }, (_, i) => { const lv = i * 5 + 1, on = k >= lv; return `<div class="rkrow${on ? ' on' : ''}${i === cur ? ' cur' : ''}">${rankBadge(lv)}<span><b>${esc(rankName(lv))}</b><small>уровни ${lv}–${lv + 4}${i === cur ? ' · вы здесь' : on ? ' · пройден' : ` · ещё ${nf(lvlNeed(lv) - xp, 0)} XP`}</small></span></div>`; }).join('');
  return `<div class="sblock"><b>Лестница рангов · ${cur + 1} из ${last + 1}</b><p class="fine" style="margin:4px 0 0">Каждый ранг — 5 уровней и золотой сундук в награду. После «Олимпийца» начинаются ранги «Бессмертный» без потолка.</p><div class="ranks">${rows}</div></div>`;
}
const levelXP = () => totalXP(gameStats());
SHEETS.rankup = sh => {
  const k = sh.r * 5 + 1, cs = chestState(), ch = cs.closed.find(x => x.rank === sh.r), nx = k + 5;
  return `${closeOnly()}<div class="sheet-body"><div class="done-hero rank-hero">${rankBadge(k, 'big')}<div class="eyebrow">Новый ранг</div><h2 id="sheet-title" class="big-title">${esc(rankName(k))}</h2>
    <p>Уровень ${k}. Следующий ранг — «${esc(rankName(nx))}» на ${nx} уровне.</p><span class="xp-chip">Награда: золотой сундук</span></div></div>
    <footer class="sheet-foot">${ch ? `<button class="btn" data-act="closeSheet">Позже</button><button class="btn btn-primary" data-act="chestOpenFor" data-id="${esc(ch.id)}">${icon('chest')} Открыть сундук</button>` : '<button class="btn btn-primary btn-block" data-act="closeSheet">Отлично</button>'}</footer>`;
};
SHEETS.news24 = () => {
  const L = levelOf(levelXP()), k = charOf(curProf()), mt = mateOf(S.profile, S.workouts), n = chestState().closed.length;
  return `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  <div class="news-top">${rankBadge(L.k, 'big')}<div><div class="eyebrow">Ваш ранг</div><b class="news-rank">${esc(L.title)}</b><span class="fine">Уровень ${L.k} из 100 · дальше «Бессмертный»</span></div></div>
  <ul class="pr-list news">
    <li>${icon('trophy')}<span><b>100 уровней и 20 рангов</b> — от новичка через разряды, КМС и мастера спорта до олимпийца. За каждый ранг — золотой сундук</span></li>
    <li>${icon('shirt')}<span><b>${ITEMS.length} вещей</b> — новые слоты: спина (плащи и крылья), спутник и аура. Эпическая редкость и сезонные вещи</span></li>
    <li>${icon('gift')}<span><b>Подарок дня</b> — заходите за искрами, каждый седьмой подарок — сундук. Пропуски ничего не сжигают</span></li>
    <li>${icon('star')}<span><b>Новые стадии</b> — «Мифический» после 300 тренировок и «Бессмертный» после 500</span></li>
  </ul>
  <div style="display:grid;place-items:center;margin-top:12px">${mateCell(k, 'happy', { stage:mt.stage.k, gear:mt.gear }, 'mate-g')}</div>
</div><footer class="sheet-foot">${n ? `<button class="btn" data-act="closeSheet">Позже</button><button class="btn btn-primary" data-act="chestOpenNext">${icon('chest')} Сундуки · ${n}</button>` : '<button class="btn btn-primary btn-block" data-act="closeSheet">Готово</button>'}</footer>`;
};
Object.assign(A, {
  gift: () => {
    const ch = S.profile.chest; if (!ch || !giftToday()) return;
    const g = ch.gift = Object.assign({ d:'', n:0, s:0 }, ch.gift || {}); g.d = dayKey(Date.now()); g.n = (+g.n || 0) + 1;
    if (g.n % 7 === 0) { ch.st.push('gf-' + uid()); sfx('openc'); toast('Подарок дня: сундук! Каждый седьмой подарок — сундук'); }
    else { const v = 5 + Math.floor(mulberry32(seed32((curProf().sid || S.pid) + g.d))() * 11); g.s = (+g.s || 0) + v; sfx('gift'); toast(`Подарок дня: +${v} искр · до сундука ${7 - g.n % 7}`); }
    buzz([10, 30, 10]); saveProfile(); render();
  },
});

/* ================= 2.5: recovery map, balance, forecasts, monthly report ================= */
/* secondary muscles of compound lifts (share of a set) */
const SECOND = (() => {
  const o = {}, put = (ids, m) => ids.split(' ').forEach(id => { o[id] = Object.assign(o[id] || {}, m); });
  put('bench incline-bench db-bench incline-db chest-press dips pushup', { shoulders:.5, arms:.5 });
  put('fly crossover', { shoulders:.3 });
  put('deadlift', { legs:.5, glutes:.5, core:.3 });
  put('rdl', { glutes:.5, back:.3 });
  put('hyperext', { glutes:.4 });
  put('pullup assist-pullup row db-row lat-pulldown cable-row t-row', { arms:.5, shoulders:.3 });
  put('squat front-squat goblet leg-press lunge bulgarian', { glutes:.5, core:.3 });
  put('hip-thrust glute-bridge step-up', { legs:.4 });
  put('ohp db-press', { arms:.5, core:.2 });
  put('cg-bench', { chest:.5, shoulders:.3 });
  put('face-pull rear-delt', { back:.3 });
  put('shrug', { back:.4 });
  put('row-erg', { back:.3, legs:.3 });
  put('run treadmill stairs bike ellipse jump-rope', { legs:.3 });
  return o;
})();
const MAIN_M = ['chest', 'back', 'shoulders', 'arms', 'core', 'legs', 'glutes'];
const MBIG = { chest:1, back:1, legs:1, glutes:1 };
const PULL_EX = new Set('pullup assist-pullup row db-row lat-pulldown cable-row t-row curl db-curl hammer face-pull rear-delt shrug deadlift'.split(' '));
const PUSH_EX = new Set('bench incline-bench db-bench incline-db fly crossover chest-press dips pushup ohp db-press lateral triceps-push skull cg-bench'.split(' '));
const pushPull = (id, e) => PULL_EX.has(id) ? 'pull' : PUSH_EX.has(id) ? 'push' : e.muscle === 'chest' || e.muscle === 'shoulders' ? 'push' : e.muscle === 'back' ? 'pull' : null;
const RCACHE = { k:'', v:null };
/* recovery: each session tires the muscles it worked; big muscles need longer, more sets — longer, «на пределе» — longer still */
function recoveryOf(list, now = Date.now()) {
  const key = (list[0] ? list[0].id + list[0].u : '') + list.length + '|' + Math.floor(now / 6e5);
  if (RCACHE.k === key) return RCACHE.v;
  const out = {}; MAIN_M.forEach(m => { out[m] = { pct:100, left:0, last:null, days:null }; });
  for (const w of list) {
    const end = w.end || w.start, h = (now - end) / 3600e3; if (h < 0) continue;
    const load = {};
    workSets(w, (e, s, x) => { load[e.muscle] = (load[e.muscle] || 0) + 1; const sec = SECOND[x.ex]; if (sec) for (const m in sec) load[m] = (load[m] || 0) + sec[m]; });
    for (const m in load) {
      if (!out[m]) continue;
      if (out[m].last == null) { out[m].last = end; out[m].days = Math.floor(h / 24); }
      if (h > 120) continue;
      const k = w.feel === 4 ? 1.15 : w.feel === 1 ? .85 : 1, need = ((MBIG[m] ? 24 : 18) + Math.min(MBIG[m] ? 48 : 36, load[m] * (MBIG[m] ? 3.5 : 3))) * k;
      const pct = Math.max(0, Math.min(100, h / need * 100));
      if (pct < out[m].pct) Object.assign(out[m], { pct, left:Math.max(0, need - h) });
    }
    if (MAIN_M.every(m => out[m].last != null) && h > 120) break;
  }
  RCACHE.k = key; RCACHE.v = out; return out;
}
const recState = r => r.last == null || r.days >= 10 ? 'idle' : r.pct >= 90 ? 'ok' : r.pct >= 50 ? 'mid' : 'low';
const hoursTxt = h => h < 1 ? 'меньше часа' : h < 24 ? `${Math.round(h)} ч` : `${Math.round(h / 24)} ${plural(Math.round(h / 24), ['день','дня','дней'])}`;
function recTip(r) {
  const ready = MAIN_M.filter(m => r[m].pct >= 90).sort((a, b) => (r[b].days ?? 99) - (r[a].days ?? 99));
  const best = ready.slice(0, 3).map(m => MUSCLES[m]);
  const tired = MAIN_M.filter(m => r[m].pct < 90).sort((a, b) => r[b].left - r[a].left);
  return { best, tired, text: best.length ? `Сегодня лучше всего: ${best.join(', ')}` : 'Мышцы ещё восстанавливаются — подойдёт лёгкая тренировка или кардио' };
}
/* stylised body, front and back; every region coloured by its muscle */
function bodySVG(r, cls = '') {
  const c = m => `rg rg-${recState(r[m])}`, n = 'rg rg-n';
  const front = `<circle class="${n}" cx="30" cy="10" r="7"/><rect class="${n}" x="27" y="16" width="6" height="5"/>
    <ellipse class="${c('shoulders')}" cx="16.5" cy="26" rx="6" ry="5.2"/><ellipse class="${c('shoulders')}" cx="43.5" cy="26" rx="6" ry="5.2"/>
    <path class="${c('chest')}" d="M20.5 22 Q29.5 20.5 29.5 22.5 V33 Q24 36.5 19.5 32.5Z M39.5 22 Q30.5 20.5 30.5 22.5 V33 Q36 36.5 40.5 32.5Z"/>
    <rect class="${c('arms')}" x="8.5" y="30" width="6.5" height="18" rx="3.2"/><rect class="${c('arms')}" x="45" y="30" width="6.5" height="18" rx="3.2"/>
    <rect class="${c('arms')}" x="6.5" y="49.5" width="5.5" height="16" rx="2.7"/><rect class="${c('arms')}" x="48" y="49.5" width="5.5" height="16" rx="2.7"/>
    <rect class="${c('core')}" x="22" y="35.5" width="16" height="22" rx="4"/>
    <path class="${n}" d="M21.5 58 H38.5 L39.5 65 H20.5Z"/>
    <rect class="${c('legs')}" x="19.5" y="64" width="9.5" height="29" rx="4.6"/><rect class="${c('legs')}" x="31" y="64" width="9.5" height="29" rx="4.6"/>
    <rect class="${n}" x="20.5" y="95" width="7.5" height="27" rx="3.6"/><rect class="${n}" x="32" y="95" width="7.5" height="27" rx="3.6"/>`;
  const back = `<circle class="${n}" cx="30" cy="10" r="7"/><rect class="${n}" x="27" y="16" width="6" height="5"/>
    <ellipse class="${c('shoulders')}" cx="16.5" cy="26" rx="6" ry="5.2"/><ellipse class="${c('shoulders')}" cx="43.5" cy="26" rx="6" ry="5.2"/>
    <path class="${c('back')}" d="M21 21 Q30 18.5 39 21 L40.5 34 Q36 46 32 52 H28 Q24 46 19.5 34Z"/>
    <rect class="${c('back')}" x="24" y="51" width="12" height="7" rx="2"/>
    <rect class="${c('arms')}" x="8.5" y="30" width="6.5" height="18" rx="3.2"/><rect class="${c('arms')}" x="45" y="30" width="6.5" height="18" rx="3.2"/>
    <rect class="${n}" x="6.5" y="49.5" width="5.5" height="16" rx="2.7"/><rect class="${n}" x="48" y="49.5" width="5.5" height="16" rx="2.7"/>
    <circle class="${c('glutes')}" cx="24.6" cy="64" r="6.6"/><circle class="${c('glutes')}" cx="35.4" cy="64" r="6.6"/>
    <rect class="${c('legs')}" x="19.5" y="70" width="9.5" height="23" rx="4.6"/><rect class="${c('legs')}" x="31" y="70" width="9.5" height="23" rx="4.6"/>
    <rect class="${c('legs')}" x="20.5" y="95" width="7.5" height="27" rx="3.6"/><rect class="${c('legs')}" x="32" y="95" width="7.5" height="27" rx="3.6"/>`;
  return `<svg class="body${cls ? ' ' + cls : ''}" viewBox="0 0 136 126" role="img" aria-label="Карта восстановления мышц"><g>${front}</g><g transform="translate(76 0)">${back}</g><text x="30" y="125.5" text-anchor="middle" class="body-t">спереди</text><text x="106" y="125.5" text-anchor="middle" class="body-t">сзади</text></svg>`;
}
function recRows(r) {
  return MAIN_M.map(m => { const x = r[m], st = recState(x); return `<div class="rr" data-key="rr-${m}"><span>${MUSCLES[m]}</span><span class="rr-t"><i class="rg-${st}" style="width:${st === 'idle' ? 100 : Math.max(4, x.pct).toFixed(0)}%"></i></span><span class="rr-v">${st === 'idle' ? (x.last == null ? 'не было' : `${x.days} дн.`) : x.pct >= 100 ? 'готово' : 'через ' + hoursTxt(x.left)}</span></div>`; }).join('');
}
function recoveryHTML() {
  if (!S.workouts.length) return '';
  const r = recoveryOf(S.workouts), t = recTip(r);
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Готовность мышц</h2><span class="h2">сейчас</span></div><div class="panel rec">
    <div class="rec-fig">${bodySVG(r)}</div><div class="rec-side"><p class="rec-tip">${icon('target')}<span>${esc(t.text)}</span></p><div class="rrs">${recRows(r)}</div></div>
    <div class="rec-legend"><span><i class="rg-ok"></i>готово</span><span><i class="rg-mid"></i>восстанавливается</span><span><i class="rg-low"></i>устали</span><span><i class="rg-idle"></i>давно не было</span></div>
    <p class="footnote">Оценка: крупным мышцам нужно 1–3 суток, мелким — 1–2, больше подходов и «на пределе» — дольше. Сложные упражнения нагружают и соседние мышцы.</p></div></section>`;
}
function recCardHTML() {
  if (!S.workouts.length) return '';
  const r = recoveryOf(S.workouts), t = recTip(r), soon = t.tired.filter(m => recState(r[m]) !== 'idle')[0];
  return `<section class="sec"><button class="panel rec-mini" data-act="recOpen" aria-label="Готовность мышц: ${esc(t.text)}">${bodySVG(r, 'mini')}<span class="rec-mini-t"><b>${esc(t.text)}</b>${soon ? `<small>${MUSCLES[soon]} восстановятся через ${hoursTxt(r[soon].left)}</small>` : '<small>Все мышцы отдохнули</small>'}</span>${icon('chevron')}</button></section>`;
}
/* balance over four weeks: pushes vs pulls, upper vs lower, lagging muscles */
function balanceHTML() {
  const from = Date.now() - 28 * DAY, list = S.workouts.filter(w => w.start >= from); if (!list.length) return '';
  const m = {}, pp = { push:0, pull:0 };
  list.forEach(w => workSets(w, (e, s, x) => { m[e.muscle] = (m[e.muscle] || 0) + 1; const k = pushPull(x.ex, e); if (k) pp[k]++; }));
  const upper = ['chest', 'back', 'shoulders', 'arms'].reduce((a, k) => a + (m[k] || 0), 0), lower = (m.legs || 0) + (m.glutes || 0);
  const split = (a, b, la, lb) => { const t = a + b || 1, pa = Math.round(a / t * 100); return `<div class="split"><div class="split-l"><span>${la} · ${a}</span><span>${lb} · ${b}</span></div><div class="split-b"><i style="width:${pa}%"></i><i style="width:${100 - pa}%"></i></div></div>`; };
  const ratio = pp.push ? pp.pull / pp.push : null, tips = [];
  if (pp.push + pp.pull >= 12 && ratio != null) tips.push(ratio < .8 ? ['warn', 'Тяговых упражнений меньше, чем жимовых. Добавьте тяги и подтягивания — это бережёт плечи и осанку.'] : ratio > 1.3 ? ['warn', 'Жимов заметно меньше, чем тяг. Добавьте жимы лёжа или стоя.'] : ['ok', 'Жимы и тяги в балансе.']);
  if (upper + lower >= 16) tips.push(lower / Math.max(1, upper) < .45 ? ['warn', 'Ноги и ягодицы отстают от верха. Хотя бы одна тренировка ног в неделю.'] : ['ok', 'Верх и низ нагружены равномерно.']);
  const lag = MAIN_M.filter(k => k !== 'core').map(k => [k, (m[k] || 0) / 4]).filter(([, v]) => v < 6).sort((a, b) => a[1] - b[1]);
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Баланс · 4 недели</h2><span class="h2">рабочие подходы</span></div><div class="panel bal">
    ${split(pp.push, pp.pull, 'Жимы', 'Тяги')}${split(upper, lower, 'Верх', 'Низ')}
    ${tips.map(([k, t]) => `<p class="bal-tip ${k}">${icon(k === 'ok' ? 'check' : 'up')}<span>${t}</span></p>`).join('')}
    ${(() => { const l = lagMuscles(); return l.length ? `<p class="bal-lag"><b>Мало нагрузки:</b> ${l.map(([k, v]) => `${MUS[k][0].toLowerCase()} — ${nf(v, 1)} подх. в неделю`).join(', ')}. Для роста обычно нужно хотя бы 6–10 подходов в неделю на мышцу.</p>` : ''; })()}</div></section>`;
}
/* forecast: a straight line through the best e1RM of every session over the last 4 months */
function forecastOf(id, now = Date.now()) {
  const h = (D.hist[id] || []).filter(x => x.topE > 0 && now - x.start < 120 * DAY); if (h.length < 4) return null;
  const xs = h.map(x => (x.start - h[0].start) / (7 * DAY)), ys = h.map(x => x.topE), n = xs.length;
  const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0); if (sxx < 1) return null;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx, nowX = (now - h[0].start) / (7 * DAY);
  const curFit = my + slope * (nowX - mx), best = Math.max(...ys), cur = Math.max(curFit, ys[n - 1] * .97);
  const stepT = best >= 100 ? 10 : 5, target = Math.ceil((best + .01) / stepT) * stepT, weeks = slope > .05 ? (target - cur) / slope : null;
  return { slope, cur, best, month:cur + slope * 4.3, target, date: weeks != null && weeks > 0 && weeks < 52 ? now + weeks * 7 * DAY : null };
}
function forecastHTML() {
  const ids = Object.keys(D.hist).filter(id => exById(id).kind === 'wr').sort((a, b) => (D.usage[b] || 0) - (D.usage[a] || 0)).slice(0, 6);
  const rows = ids.map(id => [id, forecastOf(id)]).filter(([, f]) => f).slice(0, 3); if (!rows.length) return '';
  return `<section class="sec"><div class="sec-head"><h2 class="h2">Прогноз рекордов</h2><span class="h2">e1RM</span></div><div class="panel fc">
    ${rows.map(([id, f]) => `<div class="fc-row"><b>${esc(exById(id).name)}</b><span class="fc-now">${nf(f.cur, 1)} кг <small>${f.slope > .05 ? `+${nf(f.slope, 1)} кг в неделю` : f.slope < -.05 ? 'снижается' : 'держится'}</small></span>
      <span class="fc-tip">${f.slope > .05 ? `Через месяц ≈ ${nf(f.month, 1)} кг.${f.date ? ` ${f.target} кг — примерно к ${dayMonth(f.date)}.` : ''}` : f.slope < -.05 ? 'Результат проседает: проверьте сон, питание и восстановление или сделайте разгрузочную неделю.' : 'Плато. Помогает смена схемы: другие повторы, пауза внизу или новое упражнение.'}</span></div>`).join('')}
    <p class="footnote">Прогноз строится по линии через лучший расчётный максимум каждой тренировки за 4 месяца. Это ориентир, а не обещание.</p></div></section>`;
}
/* monthly report */
const monthStart = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
const monthAdd = (ms, n) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
function monthStats(a) {
  const b = monthAdd(a, 1), list = S.workouts.filter(w => w.start >= a && w.start < b), st = agg(list), days = new Set(list.map(w => dayKey(w.start))).size;
  const prs = D.prEvents.filter(p => p.start >= a && p.start < b), exs = {}, mus = {};
  list.forEach(w => workSets(w, (e, s, x) => { exs[x.ex] = (exs[x.ex] || 0) + 1; mus[e.muscle] = (mus[e.muscle] || 0) + 1; }));
  const topEx = Object.entries(exs).sort((p, q) => q[1] - p[1])[0], topM = Object.entries(mus).sort((p, q) => q[1] - p[1])[0];
  const best = list.reduce((x, w) => !x || wStats(w).vol > wStats(x).vol ? w : x, null), xp = list.reduce((x, w) => x + workoutXP(w), 0);
  const op = (S.profile.chest || {}).op || {}, chests = list.filter(w => op[w.id]).length;
  const sup = S.profile.supps.length ? (S.profile.sfull || []).filter(k => { const t = keyDay(k); return t >= a && t < b; }).length : null;
  return { a, b, list, st, days, prs, topEx, topM, best, xp, chests, sup };
}
SHEETS.report = sh => {
  const m = monthStats(sh.m), p = monthStats(monthAdd(sh.m, -1)), d = new Date(sh.m), first = S.workouts.length ? monthStart(S.workouts[S.workouts.length - 1].start) : sh.m;
  const dl = (x, y) => !y ? '' : `<small class="${x >= y ? 'up' : 'down'}">${x >= y ? '+' : '−'}${Math.abs(Math.round((x - y) / y * 100))}%</small>`;
  const live = sh.m >= monthStart(Date.now()), kpi = (l, v, f, pv) => `<div><b>${f(v)}</b><span>${l}</span>${pv != null && !live ? dl(v, pv) : ''}</div>`;
  const nav = `<div class="sup-day" style="margin:0 0 12px"><button class="icon-btn" data-act="repShift" data-d="-1" aria-label="Предыдущий месяц"${sh.m <= first ? ' disabled' : ''}>${icon('back')}</button><b>${MON_NOM[d.getMonth()]} ${d.getFullYear()}</b><button class="icon-btn" data-act="repShift" data-d="1" aria-label="Следующий месяц"${sh.m >= monthStart(Date.now()) ? ' disabled' : ''}>${icon('chevron')}</button></div>`;
  if (!m.list.length) return `${sheetHead('Отчёт за месяц')}<div class="sheet-body">${nav}<div class="empty"><h3>В этом месяце тренировок нет</h3><p>Отчёт появится после первой тренировки месяца.</p></div></div>`;
  return `${sheetHead('Отчёт за месяц', esc(pname(curProf())))}<div class="sheet-body">${nav}
    <div class="kv k4 rep">${kpi('тренировок', m.list.length, v => nf(v, 0), p.list.length)}${kpi('тоннаж', m.st.vol, ton, p.st.vol)}${kpi('в зале', m.st.dur, v => nf(v / 3.6e6, 1) + ' ч', p.st.dur)}${kpi('рекордов', m.prs.length, v => nf(v, 0), p.prs.length)}</div>
    ${live ? '<p class="fine" style="margin:8px 0 0">Месяц ещё идёт — сравнение с прошлым появится, когда он закончится.</p>' : ''}
    <ul class="pr-list news" style="margin-top:14px">
      <li>${icon('today')}<span><b>${m.days} ${plural(m.days, ['день','дня','дней'])} в зале</b> · ${nf(m.list.length / ((Math.min(Date.now(), m.b) - m.a) / (7 * DAY)), 1)} тренировки в неделю</span></li>
      ${m.topEx ? `<li>${icon('repeat')}<span><b>Главное упражнение:</b> ${esc(exById(m.topEx[0]).name)} — ${m.topEx[1]} ${plural(m.topEx[1], ['подход','подхода','подходов'])}</span></li>` : ''}
      ${m.topM ? `<li>${icon('target')}<span><b>Больше всего:</b> ${MUSCLES[m.topM[0]] || m.topM[0]} — ${m.topM[1]} ${plural(m.topM[1], ['подход','подхода','подходов'])}</span></li>` : ''}
      ${m.best ? `<li>${icon('flame')}<span><b>Самая объёмная:</b> «${esc(m.best.title || 'Тренировка')}», ${dayMonth(m.best.start)} — ${ton(wStats(m.best).vol)}</span></li>` : ''}
      <li>${icon('star')}<span><b>+${nf(m.xp, 0)} XP</b> за тренировки${m.chests ? ` · ${m.chests} ${plural(m.chests, ['сундук','сундука','сундуков'])} открыто` : ''}</span></li>
      ${m.sup != null ? `<li>${icon('pill')}<span><b>Добавки:</b> ${m.sup} ${plural(m.sup, ['полный день','полных дня','полных дней'])} по плану</span></li>` : ''}
    </ul>
    ${m.prs.length ? `<div class="sblock" style="border:0;padding-bottom:0"><b>Рекорды месяца</b><ul class="prs">${m.prs.slice(0, 6).map(x => { const e = exById(x.ex); return `<li><span class="d">${dShort(x.start)}</span><span class="nv"><span class="n">${esc(e.name)}</span><span class="v">${esc(setLong(x.set, e.kind))}</span></span></li>`; }).join('')}</ul></div>` : ''}
  </div>${navigator.share ? `<footer class="sheet-foot"><button class="btn btn-primary btn-block" data-act="repShare">${icon('share')} Поделиться</button></footer>` : ''}`;
};
function reportBanner() {
  const now = new Date(Date.now()); if (now.getDate() > 7) return '';
  const pm = monthAdd(monthStart(Date.now()), -1), k = dayKey(pm).slice(0, 7), m = S.meta || {};
  if (m.repSeen === k || !S.workouts.some(w => w.start >= pm && w.start < monthStart(Date.now()))) return '';
  const st = monthStats(pm), mn = MON_NOM[new Date(pm).getMonth()].toLowerCase();
  return `<div class="banner"><div class="banner-t">${icon('progress')}<span><b>Готов отчёт за ${mn}.</b> ${st.list.length} ${plural(st.list.length, ['тренировка','тренировки','тренировок'])}, ${ton(st.st.vol)}${st.prs.length ? `, ${st.prs.length} ${plural(st.prs.length, ['рекорд','рекорда','рекордов'])}` : ''}.</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="repOpen" data-m="${pm}">Открыть</button></div></div>`;
}
Object.assign(A, {
  recOpen: () => go('progress'),
  repOpen: el => { const m = el && el.dataset && el.dataset.m ? +el.dataset.m : monthStart(Date.now()); const k = dayKey(m).slice(0, 7); if (el && el.dataset && el.dataset.m) { ensureMeta().repSeen = k; saveMeta(); } openSheet({ type:'report', m }); },
  repShift: el => { const sh = top(); sh.m = monthAdd(sh.m, +el.dataset.d); render(); },
  repShare: async () => {
    const sh = top(), m = monthStats(sh.m), d = new Date(sh.m);
    const t = `«Подход» · ${MON_NOM[d.getMonth()]} ${d.getFullYear()}: ${m.list.length} ${plural(m.list.length, ['тренировка','тренировки','тренировок'])}, ${ton(m.st.vol)}, ${nf(m.st.dur / 3.6e6, 1)} ч в зале, ${m.prs.length} ${plural(m.prs.length, ['рекорд','рекорда','рекордов'])}.`;
    try { await navigator.share({ text:t }); } catch (e) { /* cancelled */ }
  },
});
SHEETS.news25 = () => `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  ${S.workouts.length ? `<div style="display:grid;place-items:center;margin-bottom:12px">${bodySVG(recoveryOf(S.workouts), 'news')}</div>` : ''}
  <ul class="pr-list news">
    <li>${icon('target')}<span><b>Готовность мышц</b> — карта тела: какие мышцы отдохнули, а каким нужно ещё время, и что лучше тренировать сегодня</span></li>
    <li>${icon('swap')}<span><b>Баланс</b> — жимы и тяги, верх и низ, отстающие группы мышц за 4 недели</span></li>
    <li>${icon('up')}<span><b>Прогноз рекордов</b> — куда идёт расчётный максимум в главных упражнениях и когда ждать круглую цифру</span></li>
    <li>${icon('progress')}<span><b>Отчёт за месяц</b> — итоги, сравнение с прошлым месяцем и рекорды. Можно поделиться</span></li>
  </ul></div><footer class="sheet-foot"><button class="btn" data-act="closeSheet">Готово</button><button class="btn btn-primary" data-act="newsProgress">Посмотреть</button></footer>`;
Object.assign(A, { newsProgress: () => { S.sheets = []; go('progress'); } });

/* ================= 2.6: technique, supersets, rest per exercise, weekly plan ================= */
const TECH = (() => { const t = {}, a = (id, ...c) => { t[id] = c; };
  a('bench', 'Лопатки сведены и опущены, лёгкий прогиб в пояснице, стопы упираются в пол.', 'Гриф опускайте на низ груди, локти примерно под 45° к корпусу.', 'Выжимайте вверх и чуть к стойкам, таз не отрывайте от скамьи.');
  a('incline-bench', 'Наклон скамьи 30–45°, лопатки сведены.', 'Гриф касается верха груди под ключицами.', 'Локти под грифом, не разводите их в стороны на 90°.');
  a('db-bench', 'Опускайте гантели до уровня груди, локти около 45°.', 'Вверху не стучите гантелями друг о друга.', 'Лопатки прижаты к скамье всё движение.');
  a('incline-db', 'Скамья 30–45°, гантели над верхом груди.', 'Опускайте подконтрольно, 2–3 секунды.', 'Таз остаётся на скамье, без сильного прогиба в пояснице.');
  a('fly', 'Локти слегка согнуты и не меняют угол.', 'Опускайте до лёгкого растяжения в груди, не ниже плеч.', 'Сводите руки по дуге, будто обнимаете бочку.');
  a('crossover', 'Корпус немного наклонён вперёд, одна нога впереди.', 'Сводите руки по дуге перед собой, локти мягкие.', 'Секунда паузы в сведении, возвращайте медленно.');
  a('chest-press', 'Сиденье так, чтобы рукояти были на уровне середины груди.', 'Лопатки прижаты к спинке.', 'Не выпрямляйте локти до щелчка.');
  a('dips', 'Корпус немного наклонён вперёд — больше работает грудь.', 'Опускайтесь, пока плечо не станет параллельно полу, без боли в плечах.', 'Без раскачки, локти назад, а не в стороны.');
  a('pushup', 'Тело — прямая линия от пяток до головы, пресс напряжён.', 'Ладони чуть шире плеч, локти около 45° к корпусу.', 'Опускайтесь почти до пола и выжимайтесь полностью.');
  a('deadlift', 'Гриф над серединой стопы, голени почти касаются грифа.', 'Спина нейтральная, вдох и напряжение пресса до старта.', 'Толкайте пол ногами, гриф скользит по ногам; наверху не заваливайтесь назад.');
  a('pullup', 'Начинайте из полного виса, плечи опустите вниз.', 'Тяните локти к рёбрам, грудь к перекладине.', 'Без рывков и раскачки, опускайтесь до конца.');
  a('assist-pullup', 'Подберите противовес, чтобы делать 6–12 чистых повторов.', 'Тяните локтями вниз, грудь вперёд.', 'Уменьшайте противовес по мере прогресса.');
  a('row', 'Наклон корпуса 30–45°, спина прямая, колени чуть согнуты.', 'Тяните гриф к низу живота, локти назад.', 'Не помогайте корпусом, опускайте под контролем.');
  a('db-row', 'Опора рукой и коленом на скамью, спина ровная.', 'Тяните гантель к поясу, локоть вдоль корпуса.', 'Не скручивайте корпус в верхней точке.');
  a('lat-pulldown', 'Хват чуть шире плеч, бёдра под валиками.', 'Тяните рукоять к верху груди, сводя лопатки.', 'Не отклоняйтесь сильно назад и не тяните за голову.');
  a('cable-row', 'Спина прямая, колени слегка согнуты.', 'Тяните рукоять к животу, в конце сводите лопатки.', 'Не раскачивайтесь корпусом вперёд-назад.');
  a('t-row', 'Наклон корпуса 30–45°, спина прямая.', 'Тяните к груди или животу, сжимая лопатки.', 'Не округляйте поясницу.');
  a('hyperext', 'Валик под тазовыми костями.', 'Опускайтесь с прямой спиной и поднимайтесь до прямой линии тела.', 'Не переразгибайтесь в верхней точке.');
  a('squat', 'Стопы на ширине плеч, носки чуть врозь, гриф на трапециях.', 'Таз назад и вниз, колени идут по направлению носков.', 'Глубина — пока поясница остаётся ровной; вставайте, толкая пол всей стопой.');
  a('front-squat', 'Гриф на передних дельтах, локти высоко.', 'Корпус вертикальный, колени вперёд по линии носков.', 'Если локти падают — снизьте вес.');
  a('goblet', 'Гантель у груди, внизу локти внутри коленей.', 'Садитесь между ног, корпус прямой.', 'Пятки не отрываются от пола.');
  a('leg-press', 'Стопы на платформе на ширине плеч.', 'Опускайте, пока таз не начнёт отрываться от спинки.', 'Не выпрямляйте колени до щелчка.');
  a('rdl', 'Колени чуть согнуты и почти не меняют угол.', 'Таз уходит назад, гриф скользит по бёдрам до середины голени.', 'Спина прямая, растяжение — в задней поверхности бедра.');
  a('lunge', 'Длинный шаг, корпус прямой.', 'Опускайтесь до 90° в обоих коленях, заднее колено почти касается пола.', 'Переднее колено идёт по линии носка.');
  a('bulgarian', 'Задняя нога на скамье, передняя — на шаг вперёд.', 'Опускайтесь вертикально вниз, корпус чуть наклонён.', 'Толкайтесь пяткой передней ноги.');
  a('leg-ext', 'Ось тренажёра на уровне колена.', 'Разгибайте до прямых ног и задержитесь на секунду.', 'Опускайте медленно, без рывков.');
  a('leg-curl', 'Ось тренажёра на уровне колена, бёдра прижаты.', 'Сгибайте до упора, не отрывая таз.', 'Возвращайте медленно, не бросая вес.');
  a('calf', 'Полная амплитуда: внизу растяжение, вверху на носках.', 'Пауза 1–2 секунды наверху.', 'Колени почти прямые, без пружинящих отскоков.');
  a('hip-thrust', 'Лопатки на краю скамьи, гриф на сгибе бёдер с подкладкой.', 'Поднимайте таз до прямой линии от колен до плеч, голени вертикальны.', 'Сжимайте ягодицы наверху, подбородок к груди, поясницу не прогибайте.');
  a('glute-bridge', 'Лёжа на спине, стопы ближе к тазу.', 'Поднимайте таз, сжимая ягодицы, до прямой линии.', 'Задержитесь на 1–2 секунды наверху.');
  a('glute-kick', 'Корпус немного наклонён, опора на тренажёр.', 'Отводите ногу назад ягодицей, без прогиба в пояснице.', 'Возвращайте медленно.');
  a('hip-abd', 'Сядьте ровно, спина прижата.', 'Разводите ноги силой ягодиц, пауза в крайней точке.', 'Возвращайте под контролем, не бросая вес.');
  a('hip-add', 'Спина прижата, движение плавное.', 'Сводите ноги до касания подушек.', 'Не используйте инерцию.');
  a('step-up', 'Тумба примерно на высоте колена.', 'Толкайтесь ногой на тумбе, не отталкиваясь нижней.', 'Корпус прямой, колено по линии носка.');
  a('ohp', 'Хват чуть шире плеч, пресс и ягодицы напряжены.', 'Выжимайте гриф вертикально: голова чуть назад, затем под гриф.', 'Не прогибайтесь в пояснице.');
  a('db-press', 'Спинка скамьи почти вертикальна.', 'Гантели от уровня ушей вверх, не стучите ими.', 'Локти чуть впереди корпуса.');
  a('lateral', 'Лёгкий наклон корпуса, локти чуть согнуты.', 'Поднимайте до уровня плеч, ведите локтями.', 'Без рывков и раскачки корпусом.');
  a('rear-delt', 'Корпус почти параллелен полу.', 'Разводите руки локтями в стороны, в конце сводите лопатки.', 'Небольшой вес и чистая техника.');
  a('face-pull', 'Канат на уровне лица.', 'Тяните к лбу, разводя руки и локти в стороны и вверх.', 'Пауза в конце, плечи опущены.');
  a('shrug', 'Руки прямые, поднимайте плечи вертикально вверх.', 'Пауза 1 секунда наверху.', 'Не вращайте плечами.');
  a('curl', 'Локти прижаты к корпусу и не уходят вперёд.', 'Поднимайте без раскачки корпусом.', 'Опускайте медленно почти до прямых рук.');
  a('db-curl', 'Вверху разворачивайте кисть мизинцем вверх.', 'Локти неподвижны.', 'Опускание медленное, 2–3 секунды.');
  a('hammer', 'Нейтральный хват: ладони смотрят друг на друга.', 'Локти прижаты.', 'Без раскачки.');
  a('triceps-push', 'Локти прижаты к бокам и неподвижны.', 'Разгибайте до прямых рук, сжимая трицепс.', 'Возвращайте до угла 90°.');
  a('skull', 'Локти смотрят вверх и не расходятся.', 'Опускайте гриф ко лбу или за голову под контролем.', 'Двигаются только предплечья.');
  a('cg-bench', 'Хват на ширине плеч, не уже.', 'Локти вдоль корпуса.', 'Опускайте гриф на низ груди.');
  a('plank', 'Тело — прямая линия, пресс и ягодицы напряжены.', 'Локти под плечами.', 'Не проваливайте поясницу и не поднимайте таз.');
  a('crunch', 'Скручивайтесь, поднимая лопатки; шею руками не тяните.', 'Поясница прижата к полу.', 'Выдох на подъёме.');
  a('leg-raise', 'Без раскачки: ноги поднимает пресс.', 'Вверху подкручивайте таз.', 'Опускайте медленно.');
  a('ab-wheel', 'Начните с колен.', 'Катите вперёд с напряжённым прессом, не прогибая поясницу.', 'Возвращайтесь прессом, а не руками.');
  a('run', 'Короткий шаг, приземление под центр тяжести.', 'Плечи расслаблены, руки работают вперёд-назад.', 'Большая часть бега — в темпе, при котором можно разговаривать.');
  a('treadmill', 'Наклон около 1% похож на бег на улице.', 'Не держитесь за поручни.', 'Разминка 5 минут шагом.');
  a('bike', 'Седло: в нижней точке нога почти прямая.', 'Ровный каденс 80–95 оборотов в минуту.', 'Сопротивление — чтобы можно было говорить фразами.');
  a('ellipse', 'Спина прямая, не наваливайтесь на поручни.', 'Толкайте педали всей стопой.', 'Меняйте направление для разнообразия.');
  a('row-erg', 'Порядок: ноги — корпус — руки, обратно наоборот.', 'Спина прямая, не округляйте её.', 'Основная сила — от ног.');
  a('stairs', 'Не опирайтесь на поручни.', 'Наступайте на всю стопу.', 'Держите корпус прямо.');
  a('walk', 'Быстрый шаг, руки работают.', '8–10 тысяч шагов в день — хорошая база.', 'Подъём в горку добавит нагрузки.');
  a('jump-rope', 'Прыгайте на носках, невысоко.', 'Вращайте скакалку кистями, локти у корпуса.', 'Начинайте с коротких интервалов.');
  return t; })();
const restFor = x => +((S.profile.rx || {})[x.ex]) || panItem(x)?.[3] || S.profile.rest || 90;
/* supersets: neighbouring exercises with the same ss id */
function ssGroups(w) { const ids = []; (w.exercises || []).forEach((x, i, a) => { if (x.ss && a[i + 1] && a[i + 1].ss === x.ss && !ids.includes(x.ss)) ids.push(x.ss); }); return ids; }
function ssOf(w, xi) {
  const xs = w.exercises, x = xs[xi]; if (!x || !x.ss) return null;
  const same = j => xs[j] && xs[j].ss === x.ss; if (!same(xi - 1) && !same(xi + 1)) return null;
  const i = ssGroups(w).indexOf(x.ss); return { letter:'АБВГДЕЖИ'[Math.max(0, i)] || '·', first:!same(xi - 1), last:!same(xi + 1) };
}
function ssClean(w) { const n = {}; w.exercises.forEach((x, i, a) => { if (x.ss && ((a[i - 1] && a[i - 1].ss === x.ss) || (a[i + 1] && a[i + 1].ss === x.ss))) n[i] = 1; }); w.exercises.forEach((x, i) => { if (x.ss && !n[i]) delete x.ss; }); }
function ssGo(w, nx) {
  const x = w.exercises[nx]; if (!x) return;
  toast(`Суперсет · дальше: ${exById(x.ex).name}`);
  setTimeout(() => { const c = $$('.xcard')[nx]; if (c) c.scrollIntoView({ behavior:RM ? 'auto' : 'smooth', block:'start' }); }, 260);
}
function planTodayHTML() {
  const t=Daily.template(S.profile,Daily.clock(S.profile).day), id=t?.id; if (!t) return freeStart();
  const done = S.workouts.some(w => dayKey(w.start) === dayKey(Date.now()) && (!t.panteraDay || w.tpl === t.id));
  const plan = `<div class="plan-today fx-plan${done ? ' done' : ''}">${done ? '' : flywheel('plan')}<span><small>${done ? 'План на сегодня выполнен' : 'По плану сегодня'}</small><b>${esc(t.name)}</b></span>${done ? icon('check') : `<button class="btn btn-primary btn-sm" data-act="startTpl" data-id="${esc(t.id)}">${icon('play', 'ic-f')} Начать</button>`}</div>`;
  return startControl(plan,done);
}
SHEETS.xm = sh => {
  const w = curW(), x = w && w.exercises[sh.x]; if (!x) return sheetHead('Упражнение');
  const ex = exById(x.ex), nx = w.exercises[sh.x + 1], linked = nx && x.ss && nx.ss === x.ss, cur = +((S.profile.rx || {})[x.ex]) || 0;
  return `${sheetHead(esc(ex.name), 'Упражнение')}<div class="sheet-body"><div class="menu">
    <button data-act="techOpen" data-id="${esc(x.ex)}">${icon('help')} Техника выполнения</button>
    <button data-act="exNoteOpen">${icon('note')} ${x.note != null ? 'Перейти к заметке' : 'Добавить заметку'}</button>
    <button data-act="exReplace">${icon('swap')} Заменить упражнение</button>
    ${nx ? (linked ? `<button data-act="ssUnlink">${icon('link')} Разъединить суперсет</button>` : `<button data-act="ssLink">${icon('link')} Суперсет со следующим: ${esc(exById(nx.ex).name)}</button>`) : ''}
    <button data-act="exMove" data-d="-1"${sh.x === 0 ? ' disabled' : ''}>${icon('up')} Переместить выше</button>
    <button data-act="exMove" data-d="1"${sh.x === w.exercises.length - 1 ? ' disabled' : ''}>${icon('down')} Переместить ниже</button>
    <button class="danger" data-act="exRemove">${icon('trash')} ${sh.confirm ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить из тренировки'}</button>
  </div>
  <div class="sblock"><b>Отдых после подхода</b><div class="seg wrap" role="group" aria-label="Отдых для упражнения">${[0, 45, 60, 90, 120, 180, 240].map(v => `<button data-act="exRest" data-v="${v}" aria-pressed="${cur === v}">${v ? fmtClock(v) : panItem(x) ? 'По плану' : 'Общий'}</button>`).join('')}</div>
  <p class="fine" style="margin-top:8px">Запомнится для «${esc(ex.name)}» во всех тренировках. ${panItem(x) ? '«По плану» — ' + fmtClock(panItem(x)[3]) + ' в этой программе.' : '«Общий» — ' + fmtClock(S.profile.rest) + ' из настроек.'} В суперсете отдых начинается после последнего упражнения круга.</p></div></div>`;
};
SHEETS.tech = sh => {
  const ex = exById(sh.id), t = TECH[sh.id];
  return `${sheetHead(esc(ex.name), 'Техника')}<div class="sheet-body">${t ? `<ol class="tech">${t.map(c => `<li>${esc(c)}</li>`).join('')}</ol>` : '<p class="fine" style="margin-top:0">Для своих упражнений подсказок нет. Запишите ориентиры в заметку к упражнению — она сохранится в тренировке.</p>'}
    <div class="hint">${icon('shield')}<span><b>Общее правило.</b> Рабочий вес — тот, с которым остаётся 1–3 повтора в запасе и техника не ломается. Боль в суставах — сигнал остановиться и снизить вес.</span></div></div>`;
};
SHEETS.plan = () => {
  const t = S.profile.templates, p = S.profile.plan || {}, n = Object.values(p).filter(id => t.some(x => x.id === id)).length;
  if (!t.length) return `${sheetHead('План на неделю')}<div class="sheet-body"><div class="empty"><h3>Сначала создайте программу</h3><p>Например, «Верх» и «Низ». Потом расставьте их по дням недели.</p></div></div><footer class="sheet-foot"><button class="btn btn-primary btn-block" data-act="tplNew">${icon('plus')} Новая программа</button></footer>`;
  return `${sheetHead('План на неделю', `${n} ${plural(n, ['тренировка','тренировки','тренировок'])} в неделю`)}<div class="sheet-body">
    ${WD_ORDER.map(d => `<label class="plan-row"><b>${WD_FULL[d]}</b><select class="field" data-ch="planDay" data-d="${d}" aria-label="${WD_FULL[d]}"><option value="">Отдых</option>${t.map(x => `<option value="${esc(x.id)}"${p[d] === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`).join('')}
    <p class="fine">В эти дни на главной появится «По плану сегодня». Тренироваться можно и в другие дни — пропуск ничего не сжигает.</p>
    ${n && n !== S.profile.goal && n <= 6 ? `<button class="btn btn-sm" style="margin-top:6px" data-act="planGoal" data-v="${n}">${icon('target')} Сделать цель недели = ${n}</button>` : ''}
  </div>`;
};
SHEETS.news26 = () => `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body"><ul class="pr-list news">
    <li>${icon('today')}<span><b>План на неделю</b> — расставьте программы по дням; на главной будет «По плану сегодня» с кнопкой «Начать»</span></li>
    <li>${icon('link')}<span><b>Суперсеты</b> — объедините упражнения: после подхода приложение подскажет следующее, а отдых начнётся в конце круга</span></li>
    <li>${icon('clock')}<span><b>Свой отдых</b> — для каждого упражнения: присед 3 минуты, махи 45 секунд</span></li>
    <li>${icon('help')}<span><b>Техника</b> — подсказки для всех встроенных упражнений: меню «⋯» у упражнения</span></li>
  </ul></div><footer class="sheet-foot"><button class="btn btn-primary btn-block" data-act="closeSheet">Готово</button></footer>`;
Object.assign(A, {
  techOpen: el => openSheet({ type:'tech', id:el.dataset.id }),
  exRest: el => { const sh = top(), w = curW(), x = w && w.exercises[sh.x]; if (!x) return; const v = +el.dataset.v, rx = S.profile.rx || (S.profile.rx = {}); if (v) rx[x.ex] = v; else delete rx[x.ex]; saveProfile(); render(); },
  ssLink: () => { const sh = top(), w = curW(), a = w.exercises[sh.x], b = w.exercises[sh.x + 1]; if (!a || !b) return; const id = a.ss || b.ss || uid(); if (b.ss && b.ss !== id) { const old = b.ss; w.exercises.forEach(e => { if (e.ss === old) e.ss = id; }); } a.ss = id; b.ss = id; S.sheets.pop(); changed(); render(); toast('Суперсет: упражнения идут по кругу'); },
  ssUnlink: () => { const sh = top(), w = curW(), a = w.exercises[sh.x]; if (!a || !a.ss) return; const id = a.ss, nid = uid(); for (let j = sh.x + 1; j < w.exercises.length && w.exercises[j].ss === id; j++) w.exercises[j].ss = nid; ssClean(w); S.sheets.pop(); changed(); render(); },
  planOpen: () => openSheet({ type:'plan' }),
  planGoal: el => { S.profile.goal = +el.dataset.v; saveProfile(); toast(`Цель недели: ${el.dataset.v}`); render(); },
});
Object.assign(CHG, {
  planDay: el => { const p = S.profile.plan || (S.profile.plan = {}), d = el.dataset.d; if (el.value) p[d] = el.value; else delete p[d]; saveProfile(); render(); },
});
/* rename own exercises (name, muscle, equipment; the kind stays — old sets keep their meaning) */
SHEETS.cx = sh => `${sheetHead('Своё упражнение')}<div class="sheet-body">
  <label class="lbl">Название<input class="field" id="cx-name" data-in="cxF" data-f="name" value="${esc(sh.d.name)}" autocomplete="off" maxlength="40"></label>
  <label class="lbl" style="margin-top:12px">Группа мышц<select class="field" data-ch="cxSel" data-f="muscle">${Object.entries(MUSCLES).map(([k, l]) => `<option value="${k}"${sh.d.muscle === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  <label class="lbl" style="margin-top:12px">Снаряд<select class="field" data-ch="cxSel" data-f="equip">${Object.entries(EQUIP).map(([k, l]) => `<option value="${k}"${sh.d.equip === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  <p class="fine">Новое название появится и в прошлых тренировках, рекорды и графики сохранятся.</p>
</div><footer class="sheet-foot"><button class="btn" data-act="closeSheet">Отмена</button><button class="btn btn-primary" data-act="cxSave">Сохранить</button></footer>`;
/* log search: every word must be found in the title, an exercise name or a note; ё = е */
const normQ = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
function logMatch(w, words) {
  const hay = normQ([w.title, w.note, ...(w.exercises || []).map(x => exById(x.ex).name + ' ' + (x.note || ''))].join(' '));
  return words.every(t => hay.includes(t));
}
Object.assign(A, {
  cxEdit: el => { const e = S.profile.custom.find(x => x.id === el.dataset.id); if (e) openSheet({ type:'cx', id:e.id, d:{ name:e.name, muscle:e.muscle, equip:e.equip } }); },
  cxSave: () => { const sh = top(), e = S.profile.custom.find(x => x.id === sh.id), name = (sh.d.name || '').trim(); if (!e) return; if (!name) { toast('Введите название'); return; } Object.assign(e, { name:name.slice(0, 40), muscle:sh.d.muscle, equip:sh.d.equip }); saveProfile(); S.sheets.pop(); toast('Упражнение переименовано'); render(); },
  logClear: () => { S.logQ = ''; render(); const i = $('#log-q'); if (i) i.focus(); },
});
Object.assign(IN, { cxF: el => { top().d[el.dataset.f] = el.value; }, logQ: el => { S.logQ = el.value; render(); } });
Object.assign(CHG, { cxSel: el => { top().d[el.dataset.f] = el.value; } });
/* game-like chest reveal: light leaking from the lid while it shakes, a flash, the item flying out */
function chestFlash(r) {
  if (RM || r === 'c') return;
  const f = document.createElement('div'); f.className = 'flash'; f.style.setProperty('--rc', RAR[r].col); document.body.appendChild(f); setTimeout(() => f.remove(), 800);
  if (r === 'l') { const s = $('#sheet-root .sheet'); if (s) { s.classList.remove('jolt'); void s.offsetWidth; s.classList.add('jolt'); setTimeout(() => s.classList.remove('jolt'), 600); } }
}

const ANAT = {mf:[["","M297.69 1008.37c-7.27 7.29-16.34 3.42-19.64-5.18q-6.18-16.11-9.57-30.68c-1.99-8.6-2.24-19.68 9.72-19.91q13.12-.24 26.05 2.15 1.71.32 3.29 1.02a1.17 1.15 4.2 01.63.72c3.17 10.27 2.5 23.36.05 33.69q-2.37 10.01-10.53 18.19z"],["","M288.03 1059.54c-6.99-5.81 13.75-46.43 17.3-53.91q7.3-15.38 10.9-32.01c.74-3.42 2-6.31 4.18-8.64a1.36 1.35 54.7 012.23.39c3.97 9.09 1.66 13.86-1.67 24.65q-10.23 33.19-27.2 63.57-1.8 3.23-4.2 5.84a1.13 1.12-49 01-1.54.11z"],["","M430.44 1008.31c-12.92-12.62-14.34-33.49-10.92-50.31.31-1.53 1.09-2.53 2.73-2.86q11.44-2.25 23.08-2.59c14.13-.42 17.31 5.67 14.54 18.63q-3.13 14.69-9.12 30.37c-3.45 9.03-11.63 15.25-20.31 6.76z"],["","M438.96 1059.52q-2.25-1.89-3.8-4.64-20.15-35.92-31.06-75.66-2.11-7.68 1.95-14.16a1.16 1.16 0 011.91-.08c2.26 3.06 3.4 5.4 4.26 9.37 3.98 18.54 10.94 32.53 20.07 51.09 3.51 7.14 11.38 26.16 8.5 33.61a1.16 1.16 0 01-1.83.47z"],["","M100.98 745.85c-9.03-6.62-15.78-13.18-13.3-24.59 2.67-12.29 15.01-20.6 25.37-26.21 7.76-4.21 18.22-1.68 26.15.97 7.14 2.39 11.11 6.16 11.1 13.86q-.04 18.51-4.75 36.37c-5.47 20.76-34.48 6.99-44.57-.4z"],["","M53.81 746.32a.91.91 0 01-.74-.95c.14-2.49-.23-6.34 2.25-7.8 4.66-2.71 11.37-5.53 14.15-10.3q6.32-10.86 16.56-20.3 1.27-1.17.64.44c-1.45 3.73-2.86 7.21-3.87 11.59-2.76 11.9-14.62 30-28.99 27.32z"],["","M87.21 745.05c1.44.46 8.14 2.66 8.61 4.55 1.26 5.12-4.42 8.54-7 12.25-7.73 11.1-15.12 23.38-24.25 33.28a1.22 1.22 0 01-2.11-.86c.11-3.93.38-7.1 2.43-10.65q10.27-17.71 19.31-36.11.32-.65 2.13-2.27.38-.35.88-.19z"],["","M108.11 758.12a2.16 2.16 0 011.07 2.87q-10.49 22.55-19.92 45.81c-1.45 3.56-4.37 5.15-7.82 6.04a1.35 1.34-8.1 01-1.69-1.26c-.11-3.05.37-5.87 1.58-8.9q8.1-20.28 15.15-40.96c.41-1.2.62-3.33 1.69-4.85a1.21 1.21 0 01.91-.49q4.72-.21 9.03 1.74z"],["","M134.09 799.9q-1.16-1.7-1.41-3.73-2.1-17.07-1.18-34.29.03-.6.61-.75l6.93-1.85q.68-.19.65.52-.51 10.9-.85 21.71c-.28 8.58.1 12.65-4.17 18.4a.36.36 0 01-.58-.01z"],["","M108.13 814.65a1.48 1.48 0 01-1.62-1.47c-.02-2.83-.14-5.66.32-8.53q2.9-17.79 5.4-35.65.53-3.84 1.58-7.56a.66.66 0 01.76-.48l7.26 1.24a.97.97 0 01.78 1.14q-4.76 23.96-9.1 46.26-.9 4.64-5.38 5.05z"],["","M591.31 755.99c-8.06-2.93-8.66-9.76-10.28-17.06q-3.22-14.42-3.1-29.3.04-4.06 1.46-6.55c4.34-7.57 18.16-9.91 25.63-10.35 8.75-.51 18.37 6.96 24.99 12.27q8.92 7.17 10.74 17.52c2.45 13.89-12.11 23.41-22.7 29.04-6.95 3.69-18.63 7.39-26.74 4.43z"],["","M641.97 706.78q10.85 9.65 17.61 21.91c1.63 2.97 9.74 6.76 12.87 8.59 2.9 1.7 3.03 4.81 2.55 8.5q-.06.42-.48.49c-8.16 1.32-11.99-1.93-17.72-7.23-10.35-9.58-10.5-20.33-15.33-31.9q-.54-1.29.5-.36z"],["","M638 760.07c-2.54-3.42-7.52-6.03-5.44-11.11q.18-.44.61-.63l7.41-3.3q1.29-.58 2.05.62 3.33 5.23 5.69 10.04 6.84 13.94 14.71 27.33c1.35 2.29 4.28 10.16 2.25 12.11a1.22 1.22 0 01-1.77-.08c-9.43-10.98-16.85-23.36-25.51-34.98z"],["","M647.83 812.68c-4 .24-7.71-2.87-9.11-6.38q-9.28-23.27-19.74-45.33a2.05 2.05 0 01.92-2.71q4.5-2.28 9.62-1.7a1.09 1.07 83.8 01.89.73q7.5 23.06 16.57 45.5 1.8 4.46 1.5 9.24a.7.7 0 01-.65.65z"],["","M596.17 761.18a.84.84 0 01.62.81c-.01 4.86.95 35.3-2.71 37.67q-.49.32-.82-.17-3.41-5.21-3.51-8.49-.45-15.62-1.16-31.23-.03-.72.66-.52l6.92 1.93z"],["","M621.09 814.28c-4.35 1.91-5.92-3.77-6.5-6.56q-4.52-21.91-8.88-43.95a1.41 1.41 0 011.14-1.66l6.8-1.18a.92.92 0 011.06.76q2.79 16.32 5.09 32.91c.85 6.17 2.2 12.25 1.8 18.95q-.03.52-.51.73z"],["","M291.88 1208.11c5.48-1.03 11.85 5.55 13.38 10.37q2.45 7.74 1.47 16.83-.09.83-.45.08c-4.31-9.05-8-16.99-15.39-23.88a1.98 1.98 0 01.99-3.4z"],["","M275.88 1270.94c-4.41-3.87-7.4-7.17-4.91-13.37q4.78-11.92 5.49-21.32.62-8.27 6.22-12.84c9-7.33 20.8 15 23.1 22.1 2.55 7.91 4.83 16.36 4.49 24.5-.31 7.14-2.02 17.4-6.49 23.1q-.3.38-.53-.05c-5.67-10.74-18.6-14.41-27.37-22.12z"],["","M430.92 1209.12c2.24-1.35 10.54-2.02 6.02 2.65q-9.99 10.32-14.82 23.8a.28.28 0 01-.55-.08c-.52-10.27-.48-20.45 9.35-26.37z"],["","M445.01 1223.26c8.45 6.56 6.46 16.66 9.35 25.59q1.76 5.43 3.47 10.88c3.84 12.26-27.75 21.49-32.21 32.42q-1.02 2.51-2.17.05c-6.91-14.82-6.79-29.36-1.78-44.58q2.82-8.57 8.02-16.04c3.02-4.35 9.61-12.76 15.32-8.32z"],["","M264.5 1334.5c-3.98-.34-18.59-4.25-19.04-9.44a1.4 1.4 0 01.27-.94c9.66-13.03 20.9-25.49 28.65-39.78q.25-.47.78-.37 9.76 1.78 17.73 7.65a1.19 1.18 43 01.07 1.86c-1.32 1.11-1.65 2.62-1.06 4.35 2.96 8.57-.92 16.55-4.81 25.34-1.79 4.06-1.76 8.99-2.81 13.62a1.56 1.56 0 01-1.99 1.14q-8.36-2.64-17.79-3.43z"],["","M291.87 1340.12c-2.25-2.64-2.07-5.93-.78-9.35q3.34-8.88 4.02-18.35.43-6.02 1.25-8.74 1.32-4.37 3.45-8.22a.66.65 53.7 011.21.19q1.97 9.26 6.28 17.3c2.59 4.85-.82 11.49-2.92 16.14a1.81 1.78-35.8 00-.16.94q.42 4.3-1.9 7.94-.22.33-.61.43l-8.79 2.06a1.06 1.06 0 01-1.05-.34z"],["","M444.66 1337.65q-1.08-1.3-1.28-3.09c-.52-4.48-.73-8.39-2.77-12.64-3.51-7.31-7.06-16.37-4.43-23.19.77-1.99.92-3.79-.76-5.13a1.29 1.28 46.4 01.04-2.04q7.96-5.76 17.59-7.64.46-.1.69.32c7.25 13.1 17.21 24.83 26.45 36.56q1.11 1.41 2.51 3.8a1.17 1.14-51 01.09.95c-1.75 5.01-12.93 7.89-17.77 8.55q-9.87 1.36-19.54 3.82a.82.8-26.2 01-.82-.27z"],["","M426.94 1338.55c-2.01-.34-2.96-5.48-3-7.12-.15-6.02-6.29-11.65-3.12-17.89q4.35-8.53 6.34-17.75a.78.78 0 011.47-.17c2.12 4.52 4.18 9.08 4.35 14.33q.35 10.43 3.97 20.24c1.19 3.22 1.52 5.83.39 8.78a2.32 2.31 19.3 01-2.87 1.38q-3.44-1.09-7.53-1.8z"],["","M 418.91 167.68 c 3.92 -1.77 6.58 0.47 7.06 4.32 c 1.48 11.93 -4.92 26.67 -11.75 36.45 c -2.21 3.17 -3.86 0.17 -4.74 -1.76 a 0.38 0.38 0 0 0 -0.73 0.16 c 0.02 8.31 1.01 17.01 -3.36 24.53 c -0.167 0.293 -4.39 4.62 -10.799 9.508 c -23.591 18.112 -41.591 16.112 -61.446 -0.797 c -4.736 -3.649 -5.925 -5.041 -8.805 -7.621 c -5.66 -5.07 -5.28 -17.38 -4.47 -24.92 c 0.05 -0.51 -0.468 -0.892 -0.933 -0.687 a 0.653 0.653 0 0 0 -0.357 0.397 c -0.57 1.69 -2.24 4.05 -4.07 1.48 c -6.2 -8.71 -16.02 -28.53 -11.19 -38.98 c 1.68 -3.627 3.733 -3.91 6.16 -0.85 a 182.853 182.853 0 0 1 3.78 23.29 a 1.02 1.02 0 0 0 1.56 0.77 c 2.79 -1.75 2.61 -18.93 2.63 -24.22 c 0.02 -4.53 1.12 -8.94 3.8 -13.1 c 4.36 -6.76 4.86 -11.51 5.57 -19.82 c 0.47 -5.53 4.34 -8.12 9.77 -8.21 c 6.39 -0.12 12.69 -0.07 19 -0.93 c 4.02 -0.55 7.4 -1.43 11.53 -0.75 c 6.7 1.1 13.44 1.64 20.22 1.62 c 4.607 -0.013 7.523 0.227 8.75 0.72 c 5.96 2.37 5.56 9.73 6.11 15.22 c 0.44 4.34 2.097 8.447 4.97 12.32 c 6.57 8.88 2.19 25.6 5.64 36.36 a 1.14 1.14 0 0 0 2.22 -0.23 c 0.887 -8.36 2.18 -16.45 3.88 -24.27 z z z z"],["","M418.91 167.68q-2.55 11.73-3.88 24.27a1.14 1.14 0 01-2.22.23c-3.45-10.76.93-27.48-5.64-36.36q-4.31-5.81-4.97-12.32c-.55-5.49-.15-12.85-6.11-15.22q-1.84-.74-8.75-.72-10.17.03-20.22-1.62c-4.13-.68-7.51.2-11.53.75-6.31.86-12.61.81-19 .93-5.43.09-9.3 2.68-9.77 8.21-.71 8.31-1.21 13.06-5.57 19.82-2.68 4.16-3.78 8.57-3.8 13.1-.02 5.29.16 22.47-2.63 24.22a1.02 1.02 0 01-1.56-.77q-1.14-11.78-3.78-23.29-1.48-6.99-1.9-9.7c-2.49-15.94.13-40.13 13.53-51.15 9.39-7.72 28.53-11.63 40.37-11.51 4.2.05 8.74-.3 12.68.22 13.82 1.82 31.67 5.83 39.42 18.92 9.01 15.21 9.88 35.14 5.33 51.99z"],["neck","M362.65 290.52q-1.14-1.37-1.86-3.41-5.33-15.15-12.14-29.75c-2.37-5.06-1.07-9.07-7.92-10.99q-1.01-.28.02-.47c5.98-1.08 15.25.91 21.33 2q2.37.42 4.81-.09 10.09-2.13 20.45-2.12a.37.37 0 01.08.73c-6.34 1.46-5.45 5.64-7.57 10.21q-6.1 13.1-11 26.69-1.3 3.62-2.9 6.81a1.99 1.99 0 01-3.3.39z"],["neck","M354.01 315.07q-3.49-3.65-5.9-8.23c-6.46-12.3-11.03-25.42-16.12-38.77-2.92-7.66-1.98-19.44-1.61-27.6q.03-.58.47-.21c9.06 7.39 11.33 17.46 15.67 27.62 5.4 12.61 15.4 33.31 9.11 46.92a1 .99 35.5 01-1.62.27z"],["neck","M345.77 316c-4.12-1.96-12.78-6.76-15.07-11.38-4.29-8.65-2.69-16.02-2.28-25.25a1 1 0 011.95-.28c4.29 12.42 10.5 24.4 15.71 36.61q.23.55-.31.3z"],["neck","M372.75 314.71c-5.78-9.67 1.71-31.17 6.17-40.68 5.95-12.68 8.21-24.68 18.35-33.9a.49.49 0 01.82.35c.28 8.68.84 19.39-1.97 27.72-5.26 15.58-11.39 33.46-21.42 46.62a1.18 1.18 0 01-1.95-.11z"],["neck","M398.01 278.49a.5.49 35.5 01.87-.14c2.01 2.7 1.62 11.6 1.61 15.13-.04 12.42-8.2 17.45-17.9 22.58a.35.35 0 01-.48-.46c5.51-12.02 11.85-24.46 15.9-37.11z"],["adductors","M280.26 647.4c11.65 10.74 22.18 21.04 31.02 34.3 15.82 23.72 27.55 49.72 34.01 77.58 1.34 5.79-6.14 20.34-12.62 20.22q-.52-.01-.72-.49-.67-1.59-1.21-3.13c-14.68-41.71-27.96-79.71-46.87-117.01-1.9-3.74-3.05-7.33-4.06-11.2a.27.27 0 01.45-.27z"],["adductors","M331.64 898.32q-.17.57-.23-.02c-2.23-25.01-8.47-50.09-14.25-74.53q-19.4-82.1-42.46-163.69-.58-2.08.33-.13c19.88 42.53 38.94 86.51 51.64 132.07 9.49 34.06 15.59 71.67 4.97 106.3z"],["adductors","M334.46 789.17c1.56-2.63 14.39-20.38 16.2-20.37a1.71 1.7-89.2 011.7 1.76q-1.12 34.88-7.4 68.95c-.38 2.06-1.41 4.27-2.16 6.23q-.24.62-.34-.04-3.68-25.45-8.44-50.7c-.34-1.79-.63-4 .44-5.83z"],["adductors","M395.47 779.4c-5.7 1.33-11.34-11.87-12.46-15.86q-.61-2.18-.02-4.65 10.17-42.64 35.06-78.81c9.47-13.77 18.83-22.36 29.85-32.56q.55-.5.4.22-1.12 5.7-3.73 10.83c-19.44 38.38-33.3 79.2-47.77 119.65a1.84 1.83-86.4 01-1.33 1.18z"],["adductors","M453.65 658.99q.67-1.43.23.09-26.73 93.75-48.63 189.74c-1.98 8.7-3.66 17.9-5.44 26.84q-2.19 11.05-2.78 22.43a.15.15 0 01-.3.04c-8.18-24.48-6.74-51.98-1.87-76.86 11.07-56.49 34.44-110.42 58.79-162.28z"],["adductors","M377.91 768.67c1.49.84 1.76 1.49 2.66 2.66q6.16 8.04 12.23 16.13c1.88 2.52 1.97 4.18 1.38 7.45q-4.57 25.23-8.43 50.57-.11.71-.4.05-1.89-4.29-2.54-8.09-5.57-32.28-6.98-65.01-.09-2 .81-3.44a.95.94 30.8 011.27-.32z"],["tibialis","M263.52 973.59a.6.6 0 011.09-.14q1.38 2.22 1.83 5.06c7.87 49.97 18.01 99.59 25 149.68q4.63 33.19 4.31 67.55-.04 3.45-2.15 5.76-.4.44-.75-.03-1.89-2.58-3.08-5.51c-11.63-28.6-20.46-58.12-24.26-88.68q-4.96-39.97-5.72-69.53c-.13-5.27-.17-12.59.35-18.98q1.7-20.77 2.52-41.6c.04-1.16.52-2.43.86-3.58z"],["tibialis","M463.39 973.68a.7.7 0 011.25-.1c.27.46.64 1.34.68 1.93q1.26 20.88 2.53 41.76.66 10.82.39 19.98-1.23 40.77-7.51 82.25c-3.91 25.87-12.19 51.55-21.96 75.76q-1.13 2.79-3.27 6.13-.29.44-.71.12c-2.68-2.06-2.32-6.7-2.29-10.32.26-31.03 2.71-55.52 8.76-91.4q9.27-55.06 18.94-110.05c.8-4.5.99-10.52 3.19-16.06z"],["biceps","M189.52 492.51c-2.43.62-7.38.57-7.51-3.08-.56-16.01-.42-35.49 5.11-50.26 3.19-8.54 13.89-30.22 23.27-32.72 10.08-2.68 12.68 16.59 12.6 22.8-.22 15.98-7.51 34.79-15.05 48.71-4.29 7.94-9.95 12.38-18.42 14.55z"],["biceps","M526.69 486.31c-9.9-8.61-17.75-33.21-20.65-47.73-1.41-7.06-1.34-29.61 8.58-32.16 10.33-2.66 23.81 25.34 26.6 32.91q2.6 7.04 3.6 16.13 1.62 14.66 1.66 32.28c.03 11.04-16.45 1.48-19.79-1.43z"],["traps_up","M285.01 307.01a.89.89 0 01-.11-1.64q19.44-9.61 35.65-24.8 1.68-1.57 3.31-.31.4.32.45.82 1.25 12.61-1.57 25.41c-.74 3.32-2.55 4.23-5.9 4.48q-16.02 1.24-31.83-3.96z"],["traps_up","M414 311.19c-5.24-.12-7.81-.64-8.9-6.27q-2.33-12.09-1.17-23.94.06-.61.61-.89 1.66-.85 3.65.99 16.12 14.87 33.97 23.63 3.65 1.79-.27 2.89-13.88 3.91-27.89 3.59z"],["pec_up","M272.91 422.84c-18.95-17.19-22-57-12.64-78.79 5.57-12.99 26.54-24.37 39.97-25.87q20.36-2.26 37.02.75c9.74 1.76 16.13 15.64 18.41 25.04 3.99 16.48 3.23 31.38 1.67 48.06q-1.35 14.35-2.05 16.89c-6.52 23.5-38.08 29.23-58.28 24.53-9.12-2.12-17.24-4.38-24.1-10.61z",[253.1,315.2,107.5,46.7]],["pec","M272.91 422.84c-18.95-17.19-22-57-12.64-78.79 5.57-12.99 26.54-24.37 39.97-25.87q20.36-2.26 37.02.75c9.74 1.76 16.13 15.64 18.41 25.04 3.99 16.48 3.23 31.38 1.67 48.06q-1.35 14.35-2.05 16.89c-6.52 23.5-38.08 29.23-58.28 24.53-9.12-2.12-17.24-4.38-24.1-10.61z",[253.1,362.0,107.5,75.0]],["pec_up","M416.04 435c-15.12.11-34.46-6.78-41.37-21.48q-1.88-3.99-2.84-12.18c-2.89-24.41-5.9-53.65 8.44-74.79 4.26-6.26 10.49-7.93 18.36-8.56q11.66-.92 23.32-.35c10.58.53 18.02 2.74 26.62 7.87 12.81 7.65 19.73 14.52 22.67 29.75 4.94 25.57.24 64.14-28.21 74.97q-12.26 4.67-26.99 4.77z",[367.4,315.4,107.5,46.7]],["pec","M416.04 435c-15.12.11-34.46-6.78-41.37-21.48q-1.88-3.99-2.84-12.18c-2.89-24.41-5.9-53.65 8.44-74.79 4.26-6.26 10.49-7.93 18.36-8.56q11.66-.92 23.32-.35c10.58.53 18.02 2.74 26.62 7.87 12.81 7.65 19.73 14.52 22.67 29.75 4.94 25.57.24 64.14-28.21 74.97q-12.26 4.67-26.99 4.77z",[367.4,362.1,107.5,74.9]],["delt_side","M274.06 311.69q3.94 2.77 4.33 8.14.04.48-.38.73c-9.98 5.88-24.35 7.45-28.82 19.75-2.31 6.36-.97 17.35-1.43 23.68q-.55 7.51-5.73 14.07-10.37 13.11-13.81 16.67c-3.41 3.53-6.81 1.76-10.69-.47-15.42-8.87-24.95-25.45-22.52-43.22 2.05-14.92 12.71-25.79 24.06-35.02 16.99-13.82 35.58-17.99 54.99-4.33z",[192.6,301.3,43.9,97.4]],["delt_front","M274.06 311.69q3.94 2.77 4.33 8.14.04.48-.38.73c-9.98 5.88-24.35 7.45-28.82 19.75-2.31 6.36-.97 17.35-1.43 23.68q-.55 7.51-5.73 14.07-10.37 13.11-13.81 16.67c-3.41 3.53-6.81 1.76-10.69-.47-15.42-8.87-24.95-25.45-22.52-43.22 2.05-14.92 12.71-25.79 24.06-35.02 16.99-13.82 35.58-17.99 54.99-4.33z",[236.5,301.3,43.9,97.4]],["delt_side","M450.39 320.75q-.95-.52-.7-1.58c1.57-6.61 5.8-9.1 12.14-11.9 24.99-11.03 43.76 3.33 60.17 20.74 20.73 21.99 11.81 56.44-14.82 68.19-4.41 1.94-6.79-1.03-9.81-4.51-5.81-6.7-13.46-14.12-15.99-22.8-3.93-13.43 4.32-27.54-9.64-37.62q-8.22-5.93-17.99-9.08-1.84-.59-3.36-1.44z",[491.5,301.4,43.9,97.4]],["delt_front","M450.39 320.75q-.95-.52-.7-1.58c1.57-6.61 5.8-9.1 12.14-11.9 24.99-11.03 43.76 3.33 60.17 20.74 20.73 21.99 11.81 56.44-14.82 68.19-4.41 1.94-6.79-1.03-9.81-4.51-5.81-6.7-13.46-14.12-15.99-22.8-3.93-13.43 4.32-27.54-9.64-37.62q-8.22-5.93-17.99-9.08-1.84-.59-3.36-1.44z",[447.6,301.4,43.9,97.4]],["triceps_lat","M206.2 514.2c-5.41-.67-6.55-7.29-4.69-11.42 11.08-24.55 22.84-50.62 30.54-75.51 1.37-4.41 3.08-8.59 3.95-12.45q2.94-13.12 5.79-26.26.42-1.98 1.82-3.39a.52.52 0 01.81.1q1.04 1.69 1.94 4.56 4.63 14.65 5.15 24.92c.57 11.36-5.11 24.55-8.65 35.5q-7.69 23.78-20.25 45.39c-2.45 4.23-11.51 19.18-16.41 18.56z"],["triceps_lat","M517.69 512.06c-20.07-22.12-28.95-51.73-38.01-79.03-3.27-9.87-3.58-19.18-1.34-29.38 1.29-5.88 2.49-13.03 5.61-18.52q.32-.57.72-.06 1.35 1.67 1.79 3.69c2.67 12.33 5.14 24.49 9.07 36.52 8.25 25.28 18.58 49.8 31.1 77.2q1.42 3.1 1.05 5.33c-.81 4.89-5.46 9.25-9.99 4.25z"],["brachiorad","M127.23 683.05c-4.07-2.12 1.27-27.07 2.25-31.57 4.98-23.03 9.17-46.17 13.91-69.25q1.53-7.47 2.13-15.13c.93-12.09.81-22.15 6.23-31.59 7.1-12.33 13.54-29.16 26.1-36.73a1.98 1.97 62.7 012.84.91c1.92 4.48 1.93 8.28 2.06 14.15.44 19.77-1.3 41.04-8.72 59.67-11 27.62-22.22 55.21-32.62 82.91-4.04 10.76-7.56 20.66-12.82 26.39q-.59.65-1.36.24z"],["forearm_f","M201.5 527.4a.84.84 0 01.67.65c3.98 17.15-2.93 39.36-10.95 54.41-4.6 8.63-13.06 20.43-18.21 31.33q-13.21 27.92-24.58 56.64-2.51 6.35-6.61 11.02a1.43 1.43 0 01-2.5-.81q-.36-3.78.84-7.17 10.31-29.18 21.57-57.99c6.32-16.18 14.55-31.65 20.66-47.87 3.69-9.82 5.36-22.36 7.32-30.62 1.49-6.27 4.19-11.06 11.79-9.59z"],["forearm_f","M207.33 540.4a.6.59-63.1 011.03-.34l5.38 6.02q.4.45.33 1.06-.52 4.1-1.29 5.84-6.91 15.65-13.69 31.35c-5.41 12.53-16.33 28.4-23.51 44.89-8.3 19.08-16.03 39.32-26.75 57.16a.36.36 0 01-.62 0l-.19-.32q-.17-.28-.06-.59 10.08-29.91 23.05-58.65 2.9-6.42 5.47-11.21c4.62-8.59 10.86-16.17 14.62-23.02q13.23-24.13 16.23-52.19z"],["brachiorad","M600.08 683.04c-5-4.14-8.97-15.46-11.29-21.56-5.82-15.25-11.38-30.55-17.58-45.7q-9.15-22.39-18.02-44.89c-5.58-14.19-7.32-31.42-7.99-46.57-.29-6.44-.68-19.43 2.67-25.02a1.71 1.71 0 012.25-.63c6.72 3.52 11.29 9.96 14.87 16.5q6.25 11.38 12.68 22.66c1.97 3.45 2.93 7.66 3.41 12.06 1.16 10.6 1.55 21.29 3.66 31.65 3.93 19.29 7.38 38.63 11.47 57.92 1.5 7.07 9.3 39.08 5.12 43.5a.91.91 0 01-1.25.08z"],["forearm_f","M586.58 681.46q-4.35-4.47-6.75-10.61-11.35-28.91-24.59-57.01c-5.72-12.13-14.32-22.86-19.97-35.1-7.1-15.36-12.9-33.32-9.27-50.31a1.44 1.43-87.1 011.23-1.12c7.47-.88 9.29 2.88 11.02 9.2 3.39 12.42 4.76 25.91 9.75 36.7 15.55 33.65 27.61 64.94 39.31 98.42 1.13 3.24 2.05 5.47 1.62 9.04a1.38 1.37 26.3 01-2.35.79z"],["forearm_f","M579.58 686.43q-3.92-5.77-6.87-12.13-8.05-17.34-19.75-44.5-2.68-6.24-6.46-13.62c-5.14-10.05-13.15-22.36-17.34-31.85q-9.55-21.68-13.66-31.36-1.09-2.58-1.33-5.87-.04-.61.37-1.07l5.24-5.85a.69.69 0 011.2.4q2.74 27.05 15.49 50.75 1.7 3.17 8.26 12.86 7.02 10.39 12.18 21.88 8.71 19.41 20.19 50.1 2.22 5.92 3.13 9.98a.36.36 0 01-.65.28z"],["abs_up","M311.02 531.71a.23.23 0 01-.19-.21q-.39-10.47 1.9-20.76c1.26-5.69 7.66-9.9 13.1-12.9 9.09-5.01 18.93-11.15 28.56-14.92a1.24 1.21-42.6 01.94.03c3.28 1.52 4.78 3.87 4.82 7.68q.13 13.16-.15 26.31c-.08 3.85.78 8.39-.87 13.1q-.17.46-.59.72-2.65 1.65-4.29 1.82-21.06 2.22-43.23-.87z"],["abs_low","M321 577.76c-5.17-.33-8.71-.44-10-6.26q-3.2-14.44-.59-27.83.11-.53.64-.63c7.58-1.44 13.62-2.45 22.45-4.56q11.5-2.76 23.94-1.88c3.67.26 3.3 3.46 3.4 6.21q.46 12.55-.33 26.94-.25 4.41-1.81 8.08-.21.49-.73.6-1.39.28-3.22.29-16.89.14-33.75-.96z"],["abs_up","M347.73 429.25c7.46-3.61 10.5 6.27 10.99 11.52.48 5.06 3.46 30.61-2.78 32.93q-4.17 1.55-6.89 3.33-17.56 11.54-35.88 21.46a1.6 1.59-21.9 01-2.3-.98c-2.87-10.41-10.59-43.96 1.66-50.95 11.3-6.45 23.96-11.86 35.2-17.31z"],["abs_low","M350.35 712.81c-29.15-9.93-37.98-100.69-39.47-126.61a.99.99 0 01.33-.8c3.58-3.26 27.61-1.47 34.62-.93 4.41.34 15.27 1.31 15.26 7.53-.05 40.77.64 82.05-1.96 122.72a1.29 1.29 0 01-1.86 1.08c-2.3-1.14-4.12-2.04-6.92-2.99z"],["abs_up","M371.94 473.31c-5.46-2.59-2.97-24.26-2.77-29.56.25-6.8 2.41-18.63 12.64-13.8q16.26 7.67 32.34 15.72 6.18 3.1 7.13 10.05c.58 4.26 1.35 8.49 1.07 12.72q-.84 12.55-4.33 26.56-.54 2.16-1.1 3.44-.25.58-.81.31c-15.78-7.29-30.79-19.08-44.17-25.44z"],["abs_up","M382.57 533.27c-4.17-.18-9.56-.3-13.15-2.69q-.17-.11-.24-.31c-1.82-5.55-.86-11.17-.96-15.66-.18-8.4-.78-17.36.06-25.71.29-2.85 1.88-4.42 4.15-5.79q.42-.26.91-.19 1.71.25 3.21 1.03 12.48 6.44 24.75 13.26c4.96 2.75 12.21 7.02 13.72 12.41q2.93 10.56 2.39 21.49a.77.76-1.8 01-.67.71q-16.89 2.18-34.17 1.45z"],["abs_low","M373.75 578.69c-2.47 0-4.31.22-5-2.7-1.8-7.7-3.05-34.29-.19-38.81q.27-.43.77-.47 13.14-1.24 25.77 1.83c8.41 2.04 14.51 3.01 21.85 4.36a1.29 1.28.6 011.05 1.07q2.16 14.12-.73 28.07c-1.08 5.24-5.22 5.26-10.36 5.63q-14.26 1.04-33.16 1.02z"],["abs_low","M416.32 584.73q1.14.41 1.07 1.62c-1.62 26.44-9.96 116.68-40.43 126.74-2.27.75-4.15 2.12-6.35 2.73q-1.18.33-1.3-.89-.86-9.2-1.06-17.75c-.83-35.67-.91-71.2-1.01-106.88q0-.5.31-.89c4.95-6.46 41.69-7.25 48.77-4.68z"],["serratus","M264.21 435.53c-4.88-3.13-5.75-12.11-5.39-17.36q.03-.53.51-.75 1.8-.84 3.43.85 10.05 10.45 22.57 16.9c3.64 1.89 5.54 3.62 4.79 7.8q-.42 2.35-2.82 1.87-12.45-2.49-23.09-9.31z"],["serratus","M287.33 452.44c-4.05 4.46-10.38 11.38-16.28 14.3a.84.83 51.1 01-.9-.1c-6.29-5.17-12.54-18.97-14.21-25.09q-.91-3.34.85-8.81.12-.39.35-.05c2.41 3.65 4.59 7.74 8.67 9.76q10.18 5.05 21.27 9.01a.61.61 0 01.25.98z"],["serratus","M297.3 487.82c-7.36-4.23-16.68-11.37-20.55-17.57q-.32-.5.09-.92 8.72-9.04 19.84-17.87 1.46-1.17 2.81-1.67a.44.44 0 01.59.43c-.28 10.08-.4 20.42.65 30.43q.34 3.26-.68 6.15a1.9 1.9 0 01-2.75 1.02z"],["serratus","M257.35 456.18l13.68 16.63a1.86 1.82 22.9 01.4.95c.59 5.4-2.02 12.71-3.8 17.56q-.3.84-.84.13-11.85-15.55-9.77-35.17.04-.45.33-.1z"],["serratus","M271.69 494.07a1.53 1.52-61.8 01-.49-1.64l4.2-13.58a.98.98 0 011.51-.5c3.2 2.32 21.89 14.05 22.26 16.7q1.15 8.32.66 16.79a.9.9 0 01-1.34.73q-14.24-8.05-26.8-18.5z"],["serratus","M299.35 544.62c-7.52-6.03-16.15-13.43-24.23-21.24-6.93-6.7-6-17.19-4.88-26.06a.44.44 0 01.72-.28q13.31 11.88 28.41 21.38.43.27.6.75c2.33 6.49.95 18.37-.07 25.23q-.09.59-.55.22z"],["serratus","M299.09 575.53c-7.98-3.65-27.57-15.86-28.06-26.2q-.57-11.91.46-24.3a.36.36 0 01.67-.15q.84 1.36 2.17 2.54 10.59 9.45 21.68 18.31c4.37 3.49 4.34 6.46 4.16 11.74q-.3 8.82-.42 17.64-.01.72-.66.42z"],["obliques","M308.17 657.58c-7.39-.13-12.41-4.13-17.14-9.39q-11.86-13.22-23.92-26.37-.33-.36-.33-.85.09-23.18 1.81-46.22.53-7.13 2.49-14.41a.71.71 0 011.2-.3q11.54 12.06 25.82 21.1 3.36 2.12 3.62 5.17 2.06 23.67 3.86 47.36c.58 7.62 2.31 13.36 4.43 20.82q.47 1.66-.96 2.79-.39.31-.88.3z"],["serratus","M438.7 444.36c-2.09-4.03-.13-6.83 3.63-8.81 10.22-5.36 16.79-11 24.23-18.07a1.71 1.71 0 012.89 1.12c.33 4.74-.81 14.39-5.53 17.22-4.68 2.82-18.74 10.02-24.39 9.14q-.57-.09-.83-.6z"],["serratus","M457.39 466.73c-3.72-1.02-13.2-10.29-16.5-14.49a.52.52 0 01.24-.81q10.94-3.75 21.31-9c3.96-2.01 6.3-5.98 8.57-9.58q.38-.59.55.09c.82 3.33 1.54 6.17.38 9.58-2.55 7.44-7.62 18.79-13.66 24.01a.96.96 0 01-.89.2z"],["serratus","M428.43 487.22c-1.01-1.79-.82-4.55-.71-6.72q.78-15.08.48-30.27-.01-.59.55-.4 1.72.59 3.02 1.64 11.58 9.37 18.82 16.95c3.86 4.05-16.2 17.42-19.56 19.48a1.87 1.86 59.6 01-2.6-.68z"],["serratus","M470.76 456.28a.25.25 0 01.44.13q2.03 19.67-9.8 35.22-.37.48-.6-.08c-1.37-3.29-5.86-16.13-3.51-18.91q6.3-7.47 13.47-16.36z"],["serratus","M452.27 478.5c1.13.49 4.28 12.47 4.78 14.38q.14.5-.23.88-1.29 1.35-2.65 2.41-10.44 8.12-21.76 14.97-1.49.9-2.91 1.33a.81.81 0 01-1.05-.71q-.73-8.62.67-17.15.08-.47.44-.8c1.74-1.6 21.96-15.73 22.34-15.51a.58.03 31 00.37.2z"],["serratus","M428.22 519.14q.11-.36.43-.56 15.3-9.66 28.83-21.69a.43.42-22.6 01.71.29c.51 8.26 2.25 18.67-4.46 25.4q-11.8 11.84-25.03 22.09-.43.34-.49-.2c-.75-6.82-1.97-18.92.01-25.33z"],["serratus","M456.54 524.55a.04.04 0 01.07.02q1.52 13.67.41 27.4-.04.47-.28.88c-4.97 8.3-18.23 19.62-27.88 22.63q-.57.17-.58-.43-.05-10.31-.27-20.53-.1-4.8 2.63-7.09c8.54-7.13 18.56-14.62 25.9-22.88z"],["obliques","M418.89 657.11q-1.12-1.67-.43-3.63 3.27-9.38 4.04-18.23 1.97-22.81 3.58-45.65c.16-2.32.72-6.41 2.84-7.71q14.97-9.23 27.16-21.93.41-.42.71.08 1.29 2.15 1.53 4.2 3.23 27.74 3.13 56.8a1.3 1.28-24.5 01-.33.86q-12.74 13.93-25.55 27.75c-4.8 5.17-9.09 7.87-15.73 7.96q-.61.01-.95-.5z"],["rect_fem","M292.42 935.6q-.95-.52-1.57-1.4-4.1-5.79-7-13.53-7.8-20.79-13.3-42.33c-9.06-35.53-19.33-71.36-25.03-107.59-5.33-33.86 4-74.19 20.7-103.37q.35-.62.53.07c14.44 55.57 39.03 107.94 41.45 165.34 1.11 26.34.66 52.96-3.6 79.03-.63 3.83-4.73 27.81-12.18 23.78z"],["vast_lat","M275.11 942.93q-2.42-2.18-3.57-5.24c-3.98-10.61-7.68-21.02-12.81-31.32-7.85-15.76-10.77-34.56-13.2-51.46-2.11-14.63-2.31-31.47-3.93-47.18-.22-2.16-1.04-12.78.46-13.79q1.36-.92 2.08.55c1.5 3.08 3.12 6.12 3.66 9.58q8.21 52.38 26.36 102.15c2.87 7.87 9.98 30.5 1.85 36.74a.71.7-42.5 01-.9-.03z"],["vast_med","M322.69 945.72c-3.73 6.14-10.77-2.43-12.6-5.6-3.16-5.47-2.62-14.93-1.78-20.81 4.03-28.09 5.6-52.81 3.48-80.78q-.06-.79.28-.08 15.77 32.83 14.26 68.9c-.4 9.54-2.94 22.48-2.91 34.13q.01 3.02-.73 4.24z"],["rect_fem","M437.82 933.52c-8.9 14.18-15.15-26.74-15.46-29.25q-5.26-43.04-1.19-86.08c4.9-51.8 26.91-99.32 40.38-150.92q.18-.66.5-.06c17.25 31.67 25.39 68.28 20.54 104.36q-2.29 17.02-8.71 42.76-7.56 30.25-15.2 60.47-6.13 24.25-15.06 47.61-1.83 4.79-5.8 11.11z"],["vast_lat","M451.79 942.6c-9.95-10.01 4.97-42.91 8.94-55.41q12.55-39.53 19.27-80.47c.49-2.97 2.64-12.34 5.41-13.28a.83.83 0 011.09.64q.74 4 .45 7.92c-1.99 26.52-3.37 58.99-11.01 87.73q-2.53 9.5-7.46 18.8c-4.38 8.24-6.97 16.72-10.08 25.27q-1.66 4.54-4.55 8.63a1.35 1.35 0 01-2.06.17z"],["vast_med","M406.69 946.81c-3.24-2.77-1.48-10.64-2.01-14.71q-2.23-17.18-2.57-22.16c-1.75-25.07 3.61-49.11 13.98-71.92q.23-.51.2.05c-1.2 19.15-1.28 38.18.83 57.38q1.68 15.4 3.39 30.8c.43 3.92-.31 9.71-2.09 13.33-1.62 3.28-7.58 10.77-11.73 7.23z"],["gastro","M252.09 1032.57c.24-3.71 2.14-22.17 4.63-24.18a1.03 1.02-17.9 011.67.85c-.45 7.89-1.27 16-1.49 23.45q-.57 18.93-.66 37.88-.02 3.63.34 6.85c2.08 18.76 5.56 37.32 9.3 55.8 3.82 18.84 9.13 37.64 13.11 56.63q2.44 11.68 2.08 17.95c-.32 5.7-3.08 20.49-8.51 23.92a.62.62 0 01-.84-.16q-1.2-1.65-.95-3.55c.92-7.26 1.45-14.15-.3-21.52q-8.25-34.74-13.62-59.06c-1.86-8.44-3.17-17.18-3.93-26.3q-3.69-44.24-.83-88.56z"],["gastro","M315.01 1025.17a.16.16 0 01.32.02c4.06 25.75 8.98 52.72 8.71 77.81q-.13 12.06-5.74 26.31c-7.2 18.3-8.93 38.57-15.95 56.93q-.18.48-.21-.03c-1.87-34.47-5.67-65.91-8.56-103.28q-.97-12.49 4.44-23.14 7.47-14.69 15.14-29.29c.81-1.55 1.35-3.62 1.85-5.33z"],["gastro","M455.5 1231.67c-7.13-5.81-9.23-24.34-8.2-31.86 1.41-10.32 4.63-23.14 7.98-36.33q9.54-37.46 15.15-75.74c2.86-19.5 1.53-40.15.75-59.8-.22-5.67-.98-12.51-1.23-18.75a.97.97 0 011.87-.4c.35.86.92 1.76 1.12 2.68q2.96 14.31 3.31 20.53 2.37 43.28-.49 84.75-1.21 17.42-5.43 35.77-6.33 27.51-12.84 54.98-2.01 8.49-.11 18.36c.36 1.9.11 3.95-.68 5.55a.79.79 0 01-1.2.26z"],["gastro","M412.77 1025.44a.14.14 0 01.27-.04c4.88 11.62 10.93 22.01 17.28 34.78 4.07 8.19 4.71 14.41 4.1 24.25-2.13 34.3-6.27 68.85-8.45 101.59q-.05.69-.31.05-1.48-3.67-2.28-6.75c-4.34-16.75-8.78-38.38-16.39-57.57q-1.4-3.55-2.2-10.11c-1.78-14.73-.2-31.24 2.04-45.88q3.06-20.02 5.94-40.32z"]],
mb:[["","M998.25 1320.52c-4.62.24-8.17-1.08-8.78-6.28-1.6-13.81-.75-28.85-2.16-42.41q-.39-3.74.24-7.03a.69.69 0 011.23-.28c2.35 3.15 4.22 5.75 5.14 9.66 1.54 6.57 1.91 22.57 9.97 24.09q13.33 2.5 15.93-10.47c.92-4.57 1-12.33 5.05-17.25q.42-.51.42.15c.11 14.39.4 30.86-3.08 44.54-.79 3.13-3.31 4.23-6.51 4.4q-8.73.45-17.45.88z"],["","M1149.5 1319.51c-6.93-.63-6.82-18.08-7.14-23.7q-.73-12.53-.59-25.09.01-.71.45-.15 2.74 3.49 3.29 7.17c1.67 11.25 3.21 25.34 19.7 19.99 4.87-1.58 7.03-18.57 7.89-23.21.79-4.2 2.74-7 5.28-10.13a.56.56 0 01.98.22c1.12 4.6.04 12.39-.37 17.26-.92 10.77-.32 21.48-1.52 32.37q-.7 6.23-7.01 6.18-12.13-.11-20.96-.91z"],["","M962.87 1327.38q-.62-.51-.05-1.07l1.99-1.99q.39-.39.93-.41 25.66-.82 51.26 1 1.34.1 4.43 1.47.46.2.69.64 1.84 3.5 2.87 7.23c2.32 8.38-6.63 7.24-12.23 6.68q-15.37-1.53-30.5-4.56c-8.21-1.65-13.33-3.95-19.39-8.99z"],["","M1154.35 1341.35c-12.48 1.36-13.27-3.88-8.67-13.37 1.82-3.76 12.72-3.65 16.39-3.77q19.44-.63 38.9-.44c2.41.02 3.31 1 4.61 2.76q.32.44-.09.79c-5.43 4.67-10.52 7.17-17.95 8.74q-16.46 3.47-33.19 5.29z"],["","M789.41 726.84c3.98-6.79 9.89-14.6 16.56-20.14a.31.31 0 01.48.35c-4.39 11.06-5.38 21.94-14.02 30.72-5.82 5.93-10.7 9.81-19.04 8.57q-.55-.08-.59-.63c-.24-3.07-.26-7.29 3.1-8.85 4.82-2.26 10.72-5.28 13.51-10.02z"],["","M807.27 745.31c17.61 3.49 2.75 13.52-.73 18.99q-10.05 15.82-21.86 30.37-1.56 1.92-2.52-.58a2.41 2.33-55.4 01-.16-.96q.2-5.26 2.75-9.71c6.94-12.09 13.12-24.52 19.72-36.79q.91-1.7 2.8-1.32z"],["","M819.3 744.82c-7.79-6.06-14.51-12.4-11.88-23.38 3.07-12.83 14.66-20.7 25.14-26.38 9.57-5.18 37.61-.75 37.6 13.68q-.01 16.24-3.67 31.99c-2.38 10.26-4.49 16.44-16.87 16.3-10.71-.13-21.93-5.7-30.32-12.21z"],["","M827.99 758.27a2.08 2.07 26.6 01.91 2.73q-10.47 22.03-19.66 45.04-2.25 5.63-8.23 6.74a1.45 1.44 84.3 01-1.7-1.4q-.1-4.29 1.51-8.31 7.3-18.34 13.86-36.96c.74-2.1 1.53-6.08 2.97-8.96q.26-.5.82-.57 5.05-.64 9.52 1.69z"],["","M841.68 762.32a.76.75-79.1 01.6.89q-4.51 23.14-9.28 45.87c-.73 3.49-2.09 5.73-5.85 5.43q-.52-.04-.61-.56-.74-4.54-.32-7.21 2.89-18.57 5.59-37.18.38-2.65 1.67-8.22.13-.54.68-.44l7.52 1.42z"],["","M854.75 799.53a.78.78 0 01-1.37-.02q-.91-1.75-1.15-4.29-1.62-16.58-1.2-33.25a.84.84 0 01.61-.78l7.09-1.93q.59-.16.56.45-.58 14.77-1.12 29.56c-.14 4.06-1.54 6.86-3.42 10.26z"],["","M1336.39 751.96c-8.72 4.49-29.38 10.28-33.61-3.6q-5.68-18.65-5.83-38.24c-.06-7.59 4.01-11.75 11.09-14.08 8.85-2.92 19.02-5.3 27.54-.35 8.74 5.09 18.39 11.28 22.45 21.01 3.05 7.3 3.34 13.66-1.78 20.01-5.21 6.47-12.49 11.45-19.86 15.25z"],["","M1374.32 737.5c-8.05-8.14-9.61-19.67-13.85-30.75a.22.22 0 01.35-.24q10.3 8.96 17.1 20.77c2.57 4.47 9.08 7.59 13.57 9.79 3.11 1.52 2.96 5.9 2.71 8.73q-.05.52-.57.59c-8.87 1.17-13.48-2.98-19.31-8.89z"],["","M1383.76 795.45c-.59-.21-.96-.17-1.39-.68-8.84-10.3-15.85-21.5-23.44-32.41-2.81-4.02-8.81-7.64-7.45-13.14q.15-.6.7-.84l7.85-3.44q.66-.29 1.13.25 2.36 2.73 4.17 6.49 7.36 15.23 16.89 31.47c2.33 3.96 3.04 7.59 2.32 11.85a.58.58 0 01-.78.45z"],["","M1365.79 812.62c-2.7-.28-6.42-2.66-7.49-5.33q-8.74-21.76-19.85-45.74c-2.12-4.58 6.55-5.17 9.12-5.21 1.8-.03 1.93.71 2.38 2.18q5.72 18.34 15.35 42.12c.74 1.84 4.81 12.43.49 11.98z"],["","M1308.16 759.17l7.44 2.1q.23.07.24.31.75 16.26-.86 32.41-.3 3-1.25 5.48a.79.79 0 01-1.42.12q-3.9-6.58-3.82-13.9.16-13.07-.83-26.11-.05-.57.5-.41z"],["","M1340.07 814.35c-2.7.82-4.99-1.16-5.54-3.71q-5.06-23.49-9.82-47.47a.77.76-10.7 01.62-.9l7.52-1.38q.59-.11.73.47c2.08 8.53 3.26 19.85 4.22 25.75q2.09 12.92 3.19 21.14.34 2.54-.33 5.46a.86.84 88.4 01-.59.64z"],["","M1028.14 166.45c1.03 5.06 1.36 9.61 6.41 11.53 13.06 4.95 16.74 15.51 23.52 27.48 1.387 2.447 3.863 3.623 7.43 3.53a910.025 910.025 0 0136.94-.25c6.23.09 9.27-7.55 11.48-12.3 4.31-9.27 10.37-15.83 20.28-18.94.333-.1.603-.287.81-.56 1.92-2.58 3.043-5.43 3.37-8.55l2.31-1.51a.977.977 0 01.99-.08c11.92 5.42-3.35 35.31-8.21 42.45-.761 1.11-2.423 1.028-3.06-.15l-1.26-2.32c-.133-.253-.32-.297-.56-.13-.34.24-.48.61-.42 1.11.86 7.64.75 16.87-2.96 23.31-.173.3.839.041-3.7 4.71-3.34 3.436-74.18 3.78-75.48-1.38a1.465 1.465 0 00-.55-.82c-4.15-2.97-6.07-7.95-6.16-12.39-.03-1.68.18-14.28-.53-14.63-.207-.1-.33-.037-.37.19-.3 1.553-1.183 2.597-2.65 3.13a.951.951 0 01-1.07-.32c-7.29-9.56-12.32-22.18-12.97-33.54-.34-6.04 1.797-9.23 6.41-9.57zm29.95 61.71c.173 14.187 18.967 14.703 19.1-1.37.03-4.05-.38-6.54-4.68-7.3-4.2-.75-11.87-1.47-13.85 2.91-.413.92-.603 2.84-.57 5.76zm31.71-3.35c.36 19.647 18.59 14.82 18.87 5.94.13-3.9 1.32-9.43-2.88-10.79-4.25-1.38-16.12-2.54-15.99 4.85z"],["","M1138.38 168.39q-.49 4.68-3.37 8.55-.31.41-.81.56c-9.91 3.11-15.97 9.67-20.28 18.94-2.21 4.75-5.25 12.39-11.48 12.3q-18.46-.25-36.94.25-5.35.14-7.43-3.53c-6.78-11.97-10.46-22.53-23.52-27.48-5.05-1.92-5.38-6.47-6.41-11.53q-6.64-26.16 4.43-48.88c8.13-16.7 34.61-21.41 51.58-21.04 4.89.11 9.69-.11 14.42.85 18.79 3.8 33.17 8.5 39.34 28.66q6.38 20.88.47 42.35z"],["neck","M1022.74 290.63a.62.61 25.9 01-.36-1.03q1.71-1.83 4.11-3.11c8.19-4.35 19.4-8.3 23.38-17.48q8.48-19.57 8.22-40.85-.05-4.38.57-5.76c1.98-4.38 9.65-3.66 13.85-2.91 4.3.76 4.71 3.25 4.68 7.3q-.2 24.11-.88 48.2c-.12 4.25 1.6 15.84-4.88 16.32-14.57 1.08-32.6 1.81-48.69-.68z"],["neck","M1095.75 291.46c-4.3-.25-4.9-3.99-4.95-7.71q-.46-29.47-1-58.94c-.13-7.39 11.74-6.23 15.99-4.85 4.2 1.36 3.01 6.89 2.88 10.79-.28 8.88 5.15 41.1 15.32 46.78q8.6 4.81 17.27 9.51 1.97 1.07 3.26 2.36a.8.79 63.6 01-.45 1.35c-16.12 2.17-33.78 1.56-48.32.71z"],["adductors","M1070.06 785.19c2.95 1.36 1.8 10.43 1.49 13.04q-3.98 33.27-14.66 64.61a.39.39 0 01-.76-.17c.9-7.05 2.31-14.29 2.16-20.92q-.68-30.14-18.71-54.52-.29-.39.18-.49c7.42-1.52 23.53-4.69 30.3-1.55z"],["adductors","M1127.24 787.66c-15.99 21.49-22.3 48.51-16.08 74.83a.47.46-63.2 01-.88.29q-1.99-4.69-3.65-10.24-8.29-27.75-11.6-56.54c-.65-5.71-1.1-11.77 6.87-11.9q13-.19 25.68 2.83a.31.24 41.2 01.1.53q-.12.01-.27.07-.1.04-.17.13z"],["traps_up","M1071.06 308.94c5.6 4.92 6.96 17.83 7.43 24.88q1.5 22.3.93 44.68-1.2 46.76-5.66 94a.57.56 3.7 01-.59.51q-.68-.03-.94-1.01-4.29-15.9-9.79-25.19c-10.24-17.31-18.8-31.84-25.59-49.4-10.19-26.38-15.6-54.28-26.46-80.58q-3.07-7.43-7.61-14.07-.3-.43.2-.6 12.47-4.28 25.48-4.85c5.54-.25 12.15.86 18.32 1.41 9.7.87 16.77 3.6 24.28 10.22z",[1000.7,295.3,80.9,54.7]],["traps_mid","M1071.06 308.94c5.6 4.92 6.96 17.83 7.43 24.88q1.5 22.3.93 44.68-1.2 46.76-5.66 94a.57.56 3.7 01-.59.51q-.68-.03-.94-1.01-4.29-15.9-9.79-25.19c-10.24-17.31-18.8-31.84-25.59-49.4-10.19-26.38-15.6-54.28-26.46-80.58q-3.07-7.43-7.61-14.07-.3-.43.2-.6 12.47-4.28 25.48-4.85c5.54-.25 12.15.86 18.32 1.41 9.7.87 16.77 3.6 24.28 10.22z",[1000.7,350.0,80.9,61.5]],["traps_low","M1071.06 308.94c5.6 4.92 6.96 17.83 7.43 24.88q1.5 22.3.93 44.68-1.2 46.76-5.66 94a.57.56 3.7 01-.59.51q-.68-.03-.94-1.01-4.29-15.9-9.79-25.19c-10.24-17.31-18.8-31.84-25.59-49.4-10.19-26.38-15.6-54.28-26.46-80.58q-3.07-7.43-7.61-14.07-.3-.43.2-.6 12.47-4.28 25.48-4.85c5.54-.25 12.15.86 18.32 1.41 9.7.87 16.77 3.6 24.28 10.22z",[1000.7,411.5,80.9,63.5]],["traps_up","M1163.98 302.12a.43.43 0 01.22.65q-7.08 10.77-11.41 23.37c-10.53 30.61-17.8 62.94-31.3 91.07-5.11 10.64-15.17 25.22-20.12 36.26q-4.08 9.08-6.59 18.83a.77.77 0 01-1.51-.12q-4.27-45.15-5.52-90.99c-.56-20.28-.74-39.92 2.75-60.43 1.04-6.13 2.77-9.98 7.85-13.85 9.8-7.48 18.02-7.73 30.1-9.11 12.02-1.39 23.92.4 35.53 4.32z",[1085.4,295.3,80.8,54.7]],["traps_mid","M1163.98 302.12a.43.43 0 01.22.65q-7.08 10.77-11.41 23.37c-10.53 30.61-17.8 62.94-31.3 91.07-5.11 10.64-15.17 25.22-20.12 36.26q-4.08 9.08-6.59 18.83a.77.77 0 01-1.51-.12q-4.27-45.15-5.52-90.99c-.56-20.28-.74-39.92 2.75-60.43 1.04-6.13 2.77-9.98 7.85-13.85 9.8-7.48 18.02-7.73 30.1-9.11 12.02-1.39 23.92.4 35.53 4.32z",[1085.4,350.0,80.8,61.4]],["traps_low","M1163.98 302.12a.43.43 0 01.22.65q-7.08 10.77-11.41 23.37c-10.53 30.61-17.8 62.94-31.3 91.07-5.11 10.64-15.17 25.22-20.12 36.26q-4.08 9.08-6.59 18.83a.77.77 0 01-1.51-.12q-4.27-45.15-5.52-90.99c-.56-20.28-.74-39.92 2.75-60.43 1.04-6.13 2.77-9.98 7.85-13.85 9.8-7.48 18.02-7.73 30.1-9.11 12.02-1.39 23.92.4 35.53 4.32z",[1085.4,411.4,80.8,63.4]],["delt_rear","M980.66 319.58c.19.14.55.19.65.32a.8.8 0 01-.16 1.15c-6.78 4.75-15.26 9.77-20.03 15.58-6.41 7.78-8.76 16.96-9.44 27.04-.39 5.92-1.68 9.5-5.59 13.43-10.02 10.08-19.04 16.47-31.14 20.41q-.75.25-.75-.55.19-18.4-.09-36.3-.14-9.4 1.07-14.22c4.04-16.07 22.8-33.85 39.68-35.64 9.99-1.06 17.34 2.46 25.8 8.78z"],["delt_rear","M1227.3 316.44c14.62 9.44 25.48 21.03 25.46 39.51q-.02 20.56-.01 41.37a.37.37 0 01-.51.35c-5.08-2.06-10.41-3.98-14.9-6.97-7.84-5.24-21.14-14.95-21.77-24.95-.69-10.75-2.81-20.85-9.76-29.25-4.68-5.65-12.96-10.58-19.6-15.26q-1.23-.87.01-1.71c4.6-3.13 9.91-6.78 15.25-7.98q13.58-3.03 25.83 4.89z"],["rotator","M987.06 381.44c-8.48-5.06-14.14-13.28-18.82-22.92q-5.3-10.92-6.46-14.04c-1.49-4.01 35.14-19.22 39.61-20.97q2.75-1.08 4.33-.72c4.33.96 6.61 9.96 7.46 13.7q5.43 23.89 14.65 55.74.78 2.7-.88 4.39c-5.37 5.5-34.69-12.08-39.89-15.18z"],["lats","M1017.44 583.31q-9.11-9.57-16.97-22.03-2.28-3.62-2.91-7.25c-3.28-18.82-5.77-38.04-10.52-56.55-3.53-13.73-4.74-25.19-6.61-41.43-.85-7.35-5.67-13.34-8.22-18.75q-4.93-10.47-6.44-22.88-.33-2.72 1.89-1.11c7.25 5.27 16.36 6.16 26.91 7.56 8.86 1.19 23.41-3.18 28.94-10.76 3.34-4.58 4.7-6.5 8.86-8.77a.67.66-26.4 01.92.3q10.02 21.8 19.93 43.78c2.56 5.69 12.11 15.88 10.77 21.83-3.65 16.09-9.88 31.96-16.24 47.13-9.72 23.21-18.61 46.72-27.2 70.36q-.24.67-.88.35-1.03-.52-2.23-1.78z"],["teres","M1017.71 404.73c-23.86 13.25-54.31 7.11-60.45-22.75-1.2-5.81-2.5-15.84.64-20.55 3.63-5.44 7.17 4.18 8.17 6.14 7.71 15.14 31.62 29.16 48.2 31.13q1.84.21 5.26 2.06.4.21.26.64-.86 2.65-2.08 3.33z"],["rotator","M1141.45 397.63a2.17 2.14-3.6 01-1.88-1.64q-.71-2.97.18-5.95 8.74-29.19 11.75-43.29c1.73-8.11 3.07-16.77 6.94-22.08 1.92-2.62 4.28-2.27 7.19-1.15q20.52 7.9 39.09 18.77a1.37 1.36 25.9 01.58 1.67c-6.05 15.46-12.98 30.84-28.43 39.45-9.45 5.26-25.83 15.17-35.42 14.22z"],["teres","M1149.69 404.8q-2.04-1.15-2.45-3.5-.09-.53.41-.75c4.64-2.04 9.78-2.51 14.63-3.87 11.01-3.1 22.03-10.83 30.34-18.57q6.33-5.89 7.58-8.93c1.02-2.49 3.79-9.5 7-9.46q.52.01.87.39 2.71 3.01 2.81 7.2c.33 13.77-2.24 26.93-13.26 35.95-13.88 11.36-33.12 9.94-47.93 1.54z"],["lats","M1161.19 419.98c6.1 1.57 11.6.99 17.75.06 8.36-1.27 14.83-2.76 21.34-7.27a.54.53 74.1 01.84.47q-.64 11.88-5.76 22.85c-2.42 5.2-6.64 10.84-8.04 16.67q-1.02 4.24-1.43 8.92-1.64 18.72-6.34 37.47c-4.73 18.91-7.13 38.67-10.8 57.85q-.24 1.24-2.2 4.3c-4.57 7.14-12.22 19.43-19.34 23.88a.44.43-25.6 01-.64-.22c-8.26-22.57-16.6-45.11-25.91-67.23-6.67-15.85-13.27-32.14-17.27-48.42q-1.58-6.41 2.91-12.01 5.21-6.51 8.57-14.14 9.25-21 19.01-41.64a.47.47 0 01.65-.21q6.17 3.37 9.51 9.64c2.45 4.6 12.22 7.75 17.15 9.03z"],["triceps_lat","M931.03 442.29c-2.01 2.57-6.52 9.71-10.12 9.17q-.52-.08-.8-.52-1.35-2.09-1.84-4.44c-2.25-10.87-3.28-22.88 1.35-33.38 5.45-12.33 18.27-23.68 29.61-31.2a.47.46 68.7 01.71.32l6.42 38.52q.09.54-.26.97c-.47.58-1.12 1.52-1.71 1.94q-9.11 6.58-18.08 13.36-2.9 2.2-5.28 5.26z"],["triceps_long","M958.15 427.11a.41.41 0 01.55.27q4.44 16.16-2.23 31.41-3.37 7.73-5.91 19.98c-1.51 7.28-8.93 12.21-11.81 18.82-2.42 5.56-2.41 12.5-3.51 16.66-2.14 8.06-8.51 14.15-13.91 20.13a.93.93 0 01-1.54-.25q-.57-1.3-.75-2.89c-1.93-16.91 2.52-33.52 5.71-49.99 2.16-11.21-1.54-24.15 9.68-34.59q9.54-8.86 19.55-17.23c1.3-1.08 2.7-1.72 4.17-2.32z"],["triceps_lat","M903.57 519.67a1.84 1.82-5.4 01-1.12-.92q-3.54-6.97-3.68-15.19c-.37-21.2 3.8-42.53 9.5-63.44q.33-1.23.92-.1 4.64 8.78 8.6 18.67c2.88 7.21 4.19 12.98 1.88 20.57q-6.07 19.96-14.02 39.23-.65 1.58-2.08 1.18z"],["triceps_lat","M1213.94 424.56q-2.02-1.5-3.08-3.02-.31-.46-.22-1 3.32-19.22 6.42-38.46.09-.56.56-.25 14.9 9.82 24.8 22.71c9.8 12.75 9.72 30.37 5.41 45.13a2.62 2.62 0 01-3.76 1.57c-3.26-1.77-6.22-6.71-8.62-9.67-5.24-6.46-14.75-12-21.51-17.01z"],["triceps_long","M1246.2 534.5q-.95-.3-1.75-1.22c-4.65-5.4-9.13-9.88-11.46-15.51-2.96-7.13-1.37-15.5-5.64-22.09-4.06-6.26-8.72-9.91-10.89-17.58-1.62-5.68-2.81-11.46-4.97-17.02-4.56-11.69-6.45-20.86-3.33-33.56a.59.58-74 01.75-.42q1.69.56 3.22 1.79 11.23 9.08 21.54 19.18c5.39 5.28 6.92 10.13 7.24 18.16.9 22.52 10.62 44.97 6.59 67.49a1.01 1 13.9 01-1.3.78z"],["triceps_lat","M1258.43 439.96q2.01 5.38 3.1 10.68c3.58 17.36 7.13 34.77 6.89 52.61q-.11 8.3-3.94 15.61a1.61 1.6 33.4 01-2.44.5c-1.45-1.19-1.9-3.58-2.43-4.94q-9.23-23.41-13.19-38.15c-2.63-9.81 6.82-27.63 11.53-36.35q.28-.5.48.04z"],["forearm_e","M878.44 534.38a.15.15 0 01.18-.13c.47.12 6.68 15.77 7.07 17.22q6.66 24.73 5.52 50.29c-.4 8.9-3.45 17.35-6.64 25.55-7.94 20.38-17.41 41.88-29.59 60.09a1.04 1.02-54.2 01-1.49.25c-.34-.26.37-1.45.47-1.83q5.58-20.8 8.97-42.08 8.65-54.15 15.51-109.36z"],["forearm_e","M893 518.93a.39.38 24.6 01.69-.25q5.97 7.83 13.11 15.27c8.08 8.4 1.41 28.73-5.88 37.12a1.05 1.05 0 01-1.63-.05c-6.09-7.93-5.41-18.74-4.97-28.44.36-8.12-.76-15.7-1.32-23.65z"],["forearm_e","M869.06 547.19c2.16.36 1.67 6.21 1.57 7.8q-2.54 38.84-9.11 77.16c-3.04 17.71-8.47 41.3-22.09 54.09a.38.38 0 01-.62-.41c14.51-40.44 19-84.26 26.8-126.31q.9-4.88 1.48-10.82.18-1.81 1.97-1.51z"],["forearm_e","M864.24 682.58q15.09-28.18 25.12-58.55c8.14-24.63 13.67-42.4 20.79-60.35q3.31-8.37 12.08-9.63c1.35-.2 3.68-.75 4.86.21q1.13.93.61 2.3-5.8 15.45-12.04 29.88c-5.79 13.39-14.92 28.68-20.32 40.14-6.12 13-28.07 59.18-31.64 56.64a.21.21 0 01.03-.36q.15-.07.34-.13.12-.04.17-.15z"],["forearm_e","M1272.99 519.43c.27-.33.33-.75.75-1.05a.32.32 0 01.5.29c-.7 7.22-1.77 14.33-1.66 21.54.13 8.94 2.13 24-5.35 31.17q-.37.35-.73 0c-7.63-7.55-14.2-28.29-6.52-36.92q6.6-7.41 13.01-15.03z"],["forearm_e","M1312.82 688.04c-4.78-6.01-7.2-10.8-11.76-19.56q-12.39-23.79-21.03-47.53c-4.86-13.36-5.22-26.17-3.83-40.19q1.13-11.5 2.69-19.53 2.72-13.98 9.59-26.79a.17.17 0 01.32.06q7.26 63.12 17.22 120.49 2.43 14.04 7.03 30.55c.22.79.74 1.33.36 2.4a.34.34 0 01-.59.1z"],["forearm_e","M1296.52 558.51c-.22-2.94-1.44-10.25 2-12.04a.62.61-18.4 01.89.44q6.25 35.69 12.21 71.07c3.88 23 8.77 46.2 16.73 68.19a.29.29 0 01-.47.31c-11.67-10.67-18.09-31.15-20.89-45.98q-7.27-38.55-10.47-81.99z"],["forearm_e","M1303.5 683.6c-2.89-.66-10.16-13.21-12.11-17.02-8.8-17.21-16.92-34.81-25.84-51.89-5.36-10.27-10.98-20.49-15.39-30.95q-5.86-13.86-11.07-27.8a1.63 1.62 79.5 011.5-2.2c13.02-.16 15.5 7.18 19.65 18.81q9.04 25.33 17.43 50.89 9.65 29.37 23.82 56.84.87 1.69 2.13 3.12.24.28-.12.2z"],["obliques","M986.76 627.1c-3.13-13.13-7.31-49.77 7.27-58.07 2.4-1.37 4.8-.82 6.7 1.29 6.15 6.8 16.22 18.56 18.77 28.15a1.35 1.3 52.6 01-.11.98c-2.51 4.53-9.96 8.09-15.83 11.36q-5.47 3.06-11.33 10.52c-1.23 1.56-2.6 4.3-4.5 6.06a.59.58-28.2 01-.97-.29z"],["erectors","M1023.15 607.96a2.06 2.04-74.3 01-.94-1.69c-.17-10.98 5.04-24.58 8.79-34.9q15.61-42.83 36-83.59a1.11 1.1-62.5 011.51-.48c1.25.66 3.21 12.98 3.46 15.08q6.94 59.25 2.82 116.88-.62 8.66-3.1 19.37-.13.53-.59.24l-47.95-30.91z"],["erectors","M1090.76 581.75q.62-5.16 0-10.27.22-29.79 3.05-59.5 1.1-11.58 3.91-22.88.31-1.27.44-1.43 1.08-1.43 1.88.17 23.38 46.97 40.14 96.18c1.8 5.28 5.84 16.69 4.38 22.96a1.64 1.64 0 01-.71 1.01l-47.63 30.72q-1.12.72-1.34-.6-4.54-28-4.12-56.36z"],["obliques","M1151.19 603.31q-5.39-3.38-2.19-9.05 8.03-14.22 17.88-24.62c3.49-3.69 9.04.89 10.97 3.99q2.92 4.66 3.8 10.14 3.5 21.77-1.21 43.02a.96.96 0 01-1.77.28c-6.92-11.85-16.03-16.56-27.48-23.76z"],["glute_med","M1045.06 626.19q1.42.61 4.11 4.4.27.39-.19.52c-14.47 4.12-26.13 7.4-38.13 15.77q-15.37 10.71-30.53 21.6a.55.54 74.9 01-.86-.5c1.19-13.13 10.35-35.23 20.46-45.06 9.14-8.88 34.99-1.11 45.14 3.27z"],["glute_max","M1007.94 762.81c-16.94-16.64-29.37-37.66-31.47-61-2.06-22.84 15.63-34.95 32.18-45.71 8.2-5.33 46.51-27.32 54.37-17.65 5.92 7.29 13.38 15.84 15.44 25.21q3.01 13.63 2.44 27.6-.94 22.59-6.27 44.49c-2.43 9.96-2.9 17.16-2.59 26.75.47 14.83-18.52 17.18-29.12 14.07-6.38-1.87-13.79-4.83-21.35-6.25q-7.39-1.38-13.63-7.51z"],["glute_med","M1117.94 631.04q-.13-.03-.27-.06-.12-.02-.06-.13 2.58-4.2 7.05-5.92 12.71-4.87 26.13-5.81c12.93-.91 17.1 3.08 23.28 13.06 5.71 9.22 13.32 24.7 13.44 36.06q.01.76-.61.32-16.65-11.74-33.2-23.51c-10.03-7.14-23.72-10.58-35.76-14.01z"],["glute_max","M1124.12 776.61c-9.28 2.74-26.75 1.29-28.86-10.88-1.05-6.03.27-14.88-1.3-23.27q-.54-2.94-2.15-9.35c-3.2-12.81-4.02-23.33-5.08-35.27-1.07-12.03-.57-22 1.64-33.17q1.1-5.6 4.19-10.41 8.74-13.58 11.87-16.59c4.96-4.77 15.84.18 21.19 2.11q19.7 7.12 40.17 21.43c9.59 6.7 19.29 14.31 22.93 25.17 4.81 14.37-.65 33.88-7.42 46.87q-7.79 14.97-21.39 28.9-6.74 6.9-15.26 8.36c-7.07 1.21-13.68 4.08-20.53 6.1z"],["biceps_fem","M963.27 741.53a.71.7 31.7 011.19-.28q1.51 1.62 2.47 3.99c4.6 11.41 8.93 22.66 11.07 34.72 3.38 19.14 4.84 38.23 3.12 57.74q-1.68 19.06-2.99 38.15c-.51 7.55-.88 15.71.07 23.18q1.08 8.54 1.39 17.57a.52.52 0 01-.98.25q-1.03-2.07-1.8-4.62-5.13-16.92-7.25-34.49-5.01-41.45-6.86-83.17-1.09-24.75-.07-49.51.06-1.59.64-3.53z"],["semitend","M1030.2 791.53q.17-.36.38-.03c5.26 8.11 9.94 16.15 12.47 25.64 3.12 11.72 5.87 24.36 4.31 36.24q-.5 3.8-3.57 14.02c-10.75 35.81-12.83 74.2-18.5 111.1q-.82 5.4-2.55 10.55-.23.68-.59.07c-4.72-8.07-5.18-25.09-5.34-34.81-.7-43.69 1.92-87.82 6.38-131.28 1.41-13.74 1.99-21.15 7.01-31.5z"],["biceps_fem","M998.81 761.94q14.07 14.17 20.1 33.62c.98 3.15-.78 9.61-.93 12.91q-1.3 27.63-2.3 55.27c-.55 15.31-1.54 30.27-5.12 45.26q-8.62 36.18-22.76 68.73-3.65 8.41-10.15 17.19-.45.61-.41-.14c.11-1.93.82-4.15.99-5.71q2.45-22.72 6.08-45.26c2.83-17.66 4.18-35.95 4.33-52.37.33-36.43-.75-73.34 1.47-109.68.33-5.32 1.07-16.16 4.7-20.25q.33-.36.81-.45 1.95-.37 3.19.88z"],["semitend","M1052.52 855.62a.04.04 0 01.08.01q1.07 9.9 2.17 19.87.33 3.04-2.37 14.18c-3.83 15.8-8.15 31.11-8.9 47.47-.99 21.61-3.11 45.66-9.92 66.3q-1.49 4.52-.87-.2 3.38-25.36 3.7-51.99c.05-3.74-.4-10.32.2-15.58 2.19-19.2 7.39-38.25 11.75-57.05 1.78-7.64 2.93-15.21 4.16-23.01z"],["biceps_fem","M1183.25 947.53c2.57 14.85 4.32 31.11 6.22 46.14q.35 2.74-1.11.39c-14.67-23.67-23.34-52.15-30.55-79.32q-5.08-19.14-5.97-39.05-1.36-30.37-2.44-60.74c-.22-6.09-2.56-15.63-.55-21.57q5.87-17.35 18.96-31.07c10.77-11.28 10.17 46.55 10.16 48.97-.13 41.09-.45 74.18 1.91 110.07.57 8.75 1.88 17.53 3.37 26.18z"],["semitend","M1136.43 791.52q.27-.42.49.03c3.12 6.46 4.84 12.26 5.68 19.83 5.07 45.8 8.05 94.61 7.56 140.76-.13 11.8-.46 26.22-5.13 37.08a.44.44 0 01-.83-.06q-2.51-9.14-3.69-18.41-3.54-27.64-7.36-55.24c-2.49-18-5.47-35.67-11.09-52.26q-4.35-12.82-2.08-26.75c1.76-10.77 3.58-21.61 8.46-31.16q3.58-6.99 7.99-13.82z"],["semitend","M1115.03 856.73c2.03 18.72 7.11 37.44 11.47 55.77 2.25 9.46 3.94 19.51 3.95 30.11q.02 31.7 4.08 63.16.16 1.26-.29.07-2.7-7.15-4.19-14.6c-4.44-22.21-5.71-40.52-6.87-61.23-.24-4.24-1.19-9.64-2.23-13.92q-3.94-16.25-7.7-32.55c-2.09-9.04.08-18.69 1.6-27.66q.07-.38.32-.09.16.19.01.4-.19.24-.15.54z"],["biceps_fem","M1202.61 741.08a.44.44 0 01.72.03c.52.82.9 1.86.95 2.91q.73 15.98.37 31.97-1.16 52.95-7.85 105.49-1.88 14.74-5.97 29.04-1 3.52-1.92 4.95-1.57 2.47-1.39-.37c.58-9.44 1.83-19.17 1.71-28.16-.32-24.52-4.94-49.11-3.95-72.75.69-16.54 2.5-33.51 7.54-49.38q2.99-9.4 6.61-18.6.74-1.88 3.18-5.13z"],["gastro","M982.69 1149.31c-3.07-2.23-3.98-6.24-5.24-11.03-7.19-27.14-7.88-53.18-6.67-82.78q1.03-25.29 9.23-47.45c4.77-12.89 15.33-24.77 23.79-36q.82-1.09.74.27c-1.37 22.86-2.72 45.67-3.11 68.49-.52 30.56-1.51 61.11-.42 91.68.24 6.83-2.77 16.29-10.08 18.37q-4.39 1.25-8.24-1.55z"],["soleus","M983.99 1163.56c7.15-5.59 16.16-.63 17 8.23q4.31 45.02 5.22 90.26c.16 8.25-.8 15.79-2.19 23.65q-.45 2.52-1.43 3.66-.95 1.11-1.22-.33c-5.03-26.7-8.28-53.49-11.87-80.36q-1.68-12.52-3.24-18.71-2.04-8.12-5.53-18.24c-1.03-3 .8-6.25 3.26-8.16z"],["gastro","M1013.69 1150.31c-4.8-2.61-4.66-16.17-4.36-20.75 2.34-36.49 3.44-73.94 1.04-110.45-1.03-15.55.02-31.49.62-47.06q.03-.66.25-.03c2.28 6.45 4.52 12.88 7.39 19.11 5.12 11.14 11.5 22.91 14.83 33.92q2.34 7.74 3.97 16.46 5.3 28.43 5.62 56.09c.2 18.32-7.9 40-22.63 51.79q-3.42 2.73-6.73.92z"],["soleus","M1014.14 1164.37c7-1.83 14.1 2.2 14.11 9.95q.06 29.04-5.62 57.41c-3.87 19.28-6.24 38.23-8.43 57.48a.37.37 0 01-.74-.01q-3.12-43.48-3.58-86.64-.15-14.16.76-28.3c.18-2.83.02-8.98 3.5-9.89z"],["gastro","M1172.94 1149.31c-6.06-4.56-6.94-11.4-6.8-19.4.96-52.67-.49-105.31-3.54-157.9q-.04-.72.41-.16 7.96 10.07 15.43 20.44c9.11 12.64 13.61 28.98 15.78 44.21 4.96 34.71 3.75 72.94-5.97 106.5-1.97 6.82-9.18 10.93-15.31 6.31z"],["gastro","M1144.41 1147.33q-17.19-17.37-20.08-40.86-.89-7.22-.13-19.97 1.18-20.06 4.69-41.33c2.33-14.1 5.8-25.22 12.41-38.61q8.19-16.59 14.35-34.15a.14.13-37.7 01.26.03q1.01 15.71 1.26 31.44c.18 11.61-1.34 24.91-1.58 36.43-.72 34.7 1.22 62.05 2.06 93.19.17 6.32-1.1 26.1-13.24 13.83z"],["soleus","M1173.74 1161.73c6.88-2 14.34 3.23 11.98 10.91-2.24 7.3-4.78 14.44-5.99 21.96-5.07 31.52-8.04 63.18-14.13 94.6a.72.71-61.9 01-1.21.37c-.14-.14-.35-.39-.4-.59q-3.53-13.58-3.19-28.23 1.04-44.67 5.06-87.04c.58-6.1 1.93-10.25 7.88-11.98z"],["soleus","M1154.32 1165a1.58 1.57-84.6 01.97 1.18c.79 4.42 1.42 8.78 1.57 13.4.96 29.17-.47 62.66-2.04 90.23q-.78 13.79-1.39 19.52a.23.23 0 01-.45 0c-2.79-21.25-5.41-41.99-9.64-63.03-3.44-17.08-4.29-34.91-4.68-52.3-.19-8.37 8.99-11.61 15.66-9z"]],
ff:[["","m 274.27,0 h 7.5 q 18.53,1.85 32.68,8.03 c 12.49,5.46 24.03,14.94 27.55,28.42 a 2.51,2.49 89.9 0 0 1.78,1.79 c 62.05,16.11 59.99,92.38 46.77,140.06 q -2.56,9.24 -6.49,17.96 c -2.53,5.64 -4.61,7.93 -10.53,9.62 l -0.26,-0.1 q -0.2,-0.09 -0.11,-0.29 3.73,-8.25 6.16,-16.1 a 1.18,1.17 -83.3 0 1 1.03,-0.82 c 9.73,-0.81 11.84,-26.25 11.81,-33.17 q 0,-2.26 -1.89,-3.46 -0.54,-0.35 -1.17,-0.24 -2.13,0.37 -4.08,0.23 c -5.7,-0.39 -8.68,-13.45 -9.55,-17.9 q -2.57,-13.24 -5.09,-28.6 -0.65,-3.97 -2.37,-7.72 a 2.7,2.65 86.8 0 0 -1.54,-1.4 C 357.04,93.05 347.03,89.65 337,88.5 q -7.76,-0.88 -14.28,3.52 c -7.75,5.24 -15.65,10.37 -23.95,14.33 q -15.27,7.3 -31.5,12.13 a 1.86,1.85 -0.3 0 0 -1.25,1.26 c -2.08,7.3 -3.02,14.59 -4.33,22.04 -0.77,4.35 -2.6,10.1 -8.02,10.27 q -1.4,0.05 -2.82,-0.07 -0.58,-0.04 -0.95,0.42 -1.31,1.64 -1.26,3.95 0.23,12.21 3.9,23.14 c 1.3,3.87 3.66,8.51 8.11,9.16 a 1.22,1.22 0 0 1 0.99,0.84 q 5.67,17.91 15.65,33.72 0.59,0.93 0.76,2 0.62,15.66 -0.31,31.34 -0.33,0.59 -0.86,1.05 -10.81,9.38 -25.26,12.16 -3.21,-0.66 -6.4,-1 -2.96,-0.31 -6.35,-1.14 -4.1,-0.99 -8.5,-0.85 -19.12,0.63 -38.2,1.5 -7.58,0.35 -14.57,-0.86 a 1.74,1.73 -87.9 0 1 -1.44,-1.56 c -0.81,-8.45 2.45,-17.97 5.45,-25.54 7.91,-19.94 16.52,-39.52 21.72,-59.8 q 3.8,-14.84 3.36,-29.24 -0.62,-20.32 -5.16,-56.52 -0.99,-7.83 -0.58,-13.57 1.97,-27.81 13.7,-48.73 C 220.38,22.24 229.09,15.56 238.9,9.81 Q 254.97,0.39 274.27,0 Z m 61.27,35.35 c -9.93,-7.61 -23.32,-7.23 -32.78,1.35 q -1.11,1.01 0.36,0.73 c 10.93,-2.09 20.77,-2.59 31.88,-0.82 q 2.75,0.43 0.54,-1.26 z"],["","m 302.76,36.7 c 9.46,-8.58 22.85,-8.96 32.78,-1.35 q 2.21,1.69 -0.54,1.26 c -11.11,-1.77 -20.95,-1.27 -31.88,0.82 q -1.47,0.28 -0.36,-0.73 z"],["","m 333.98559,84.905706 c 18.21278,1.634629 31.69605,8.136487 37.2945,12.907787 5.05164,4.305277 7.19576,45.031667 12.65256,51.693107 1.8636,2.27501 8.59028,-1.54865 8.92968,2.02054 0.963,10.12704 -1.13955,23.87461 -5.01774,34.09876 -2.76635,7.29296 -5.63968,2.08994 -7.32662,6.61326 -4.20041,11.26291 -13.37526,37.43537 -39.7435,47.10729 -18.23028,5.87857 -27.73171,4.95957 -42.38166,-0.61061 -10.53425,-7.41801 -26.32238,-15.61151 -35.48901,-45.82179 -2.15595,-7.10532 -5.07953,-2.63217 -8.24698,-7.1806 -8.2816,-11.89228 -6.24233,-24.37427 -6.11257,-33.09312 1.24002,-3.08768 8.39807,0.42491 9.86574,-4.98496 1.75809,-6.48033 5.74751,-21.52642 6.67934,-30.11758 42.80886,-10.2119 49.53647,-34.194904 68.89626,-32.632084 z"],["","m 76.9,699.46 c -1.68,6.93 -4.86,14.23 -9.75,19.73 -3.68,4.16 -10.21,-0.6 -12.84,-3.77 q -4.85,-5.86 -10.18,-10.8 c -2.03,-1.88 -9.58,-5.18 -8.37,-9.02 2,-6.4 4.37,-11.1 8.21,-16.74 q 5.74,-8.42 12.12,-17.03 2.99,-4.03 5.79,-6.44 1.65,-1.41 4.25,-0.76 7.51,1.87 13.62,4.2 a 0.47,0.47 0 0 1 0.29,0.4 q 1.61,20.71 -3.14,40.23 z"],["","m 22.64,686.61 q -4.35,2.68 -8.97,5.43 -2,1.2 -3.76,0.73 -2.04,-0.55 -3.53,-1.72 a 1.59,1.59 0 0 1 -0.52,-1.77 q 0.73,-2.04 2.74,-3 5.14,-2.46 10.34,-5.1 a 13.93,13.75 -80.7 0 0 3.47,-2.53 c 3.04,-3.03 6.28,-5.7 9.81,-8.15 q 6.86,-4.77 13.58,-9.74 c 1.68,-1.24 2.71,-1.36 4.54,-0.38 4.66,2.47 -4.59,11.2 -6.57,12.67 -6.61,4.92 -13.95,9.14 -21.13,13.56 z"],["","m 32.82,715.26 q -5.43,14.93 -12.06,27.84 -1.98,3.85 -4.71,6.75 a 1.67,1.66 51.8 0 1 -2.66,-0.32 c -2.02,-3.56 1,-13.05 2.6,-16.84 q 6.53,-15.37 13.87,-30.34 1.12,-2.28 2.93,-0.51 l 2.38,2.35 q 1.73,1.69 0.66,3.87 -1.5,3.03 -3.01,7.2 z"],["","m 32.18,751.27 q -3.61,7.78 -7.04,13.77 -0.8,1.41 -2.48,1.29 a 2.04,2.04 0 0 1 -1.82,-1.48 q -0.59,-2.11 -0.16,-4.36 1.46,-7.75 4.24,-15.75 5.55,-15.95 13.53,-31.52 a 0.92,0.91 -74.1 0 1 0.89,-0.5 c 2.55,0.22 5.63,1.06 5.19,4.36 q -0.48,3.64 -1.61,7.19 -3.97,12.44 -10.74,27 z"],["","m 54.56,726.38 c -4.87,12.51 -10.55,24.74 -16.83,36.91 q -1.47,2.85 -4.02,0.9 -0.2,-0.16 -0.33,-0.36 -1.89,-2.86 -0.7,-5.81 c 4.9,-12.05 9.63,-24.27 15.68,-36.05 q 0.94,-1.84 2.66,-0.68 l 2.47,1.68 q 1.89,1.28 1.07,3.41 z"],["","m 53.04,752.14 c 1.93,-10.58 3.66,-20.18 11.74,-27.88 a 0.88,0.88 0 0 1 1.43,0.33 q 0.18,0.48 0.07,0.95 -3.65,14.78 -9.97,27.42 -0.75,1.49 -1.97,2.17 a 1.06,1.06 0 0 1 -1.57,-1.02 q 0.09,-0.98 0.27,-1.97 z"],["","m 572.57,717.95 c -4.99,-6.62 -7.75,-14.53 -9.42,-22.45 q -3.74,-17.75 -2.3,-36.07 0.04,-0.54 0.55,-0.72 6.91,-2.55 14.55,-4.31 a 3.01,2.98 -33.7 0 1 2.4,0.47 q 2.39,1.67 4.36,4.26 11.12,14.61 17.14,24.22 2.19,3.48 3.91,8.26 c 1.42,3.93 2.9,6.43 -1.05,8.84 -6.91,4.23 -11.6,9.71 -16.7,15.64 q -2.2,2.56 -5.58,4.02 -4.71,2.02 -7.86,-2.16 z"],["","m 629.7,692.91 q -0.88,0.05 -1.63,-0.39 -16.99,-9.79 -30.39,-19.09 -5.44,-3.78 -8.34,-10.22 a 1.71,1.66 45.9 0 1 0,-1.38 c 0.82,-1.77 3.4,-2.74 5.14,-1.47 6.84,4.98 13.95,9.43 20.22,14.76 2.49,2.13 4.62,4.61 7.54,6.13 q 5.16,2.68 10.13,5.06 1.59,0.76 2.51,2.34 a 1.98,1.97 56.7 0 1 -0.53,2.58 q -2.03,1.52 -4.65,1.68 z"],["","m 619.38,741.59 c -5.55,-10.95 -9.91,-22.4 -14.42,-34.16 q -0.76,-1.97 0.82,-3.38 1.39,-1.24 2.48,-2.21 1.76,-1.58 2.8,0.54 8.21,16.69 14.65,32.42 2.73,6.68 2.32,13.6 -0.1,1.72 -1.83,1.98 a 1.61,1.58 -24.2 0 1 -1.45,-0.54 q -2.91,-3.38 -5.37,-8.25 z"],["","m 615.42,764.65 c -7.37,-14.18 -14.47,-29.6 -18.64,-45 q -0.59,-2.21 -0.29,-4.52 0.07,-0.54 0.54,-0.83 1.9,-1.18 4.13,-1.51 1,-0.15 1.46,0.75 7.03,13.62 12.86,29.78 3.2,8.87 4.64,16.66 0.36,1.96 0.12,4.04 c -0.34,2.92 -3.74,2.72 -4.82,0.63 z"],["","M 603.2,763.32 C 597.32,751.95 590.92,738.6 586.42,726.4 q -0.8,-2.15 1.08,-3.48 l 2.22,-1.57 q 1.83,-1.29 2.86,0.69 c 6.13,11.73 10.79,24.28 15.74,36.17 q 1.16,2.78 -0.76,5.72 -0.12,0.18 -0.3,0.32 -2.58,1.93 -4.06,-0.93 z"],["","m 585.43,754.04 c -5.15,-8.61 -8.65,-19.26 -10.81,-28.78 q -0.46,-2.03 1.32,-0.96 1.2,0.73 2.2,1.88 c 6.71,7.78 8.51,18.11 10.03,28.15 a 0.6,0.59 -12.9 0 1 -0.42,0.66 q -1.5,0.43 -2.32,-0.95 z"],["","m 258.39,1012.52 q -5.64,-13.48 -7.66,-29.52 -0.05,-0.4 0.28,-0.64 10.7,-7.7 22.82,-4.11 c 5.29,1.57 4.59,5.57 4.3,9.79 -0.9,12.75 -3.27,25.99 -10.59,36.26 a 1.05,1.05 0 0 1 -1.64,0.09 q -4.73,-5.21 -7.51,-11.87 z"],["","m 258.71,1030.63 c 3.61,6.97 7.98,15.68 6.95,23.65 a 0.48,0.48 0 0 1 -0.72,0.35 l -18.34,-11.02 q -0.38,-0.23 -0.55,-0.64 -1,-2.44 -1.32,-4.76 -3.61,-26.35 -4.29,-51.87 -0.06,-2.2 0.39,-0.04 c 3.24,15.52 10.35,29.77 17.88,44.33 z"],["","m 288.4,985.22 q 1.73,22.58 1.26,41.7 -0.04,1.47 -0.76,3.07 -4.6,10.16 -10.25,24.15 c -2.27,5.6 -3.1,11.54 -5.89,17 q -0.2,0.39 -0.5,0.07 -0.38,-0.42 -0.45,-1 c -1.47,-12.75 1.68,-26.74 4.89,-38.94 4.36,-16.65 9.53,-33.85 10.59,-51.47 q 0.01,-0.22 0.19,-0.33 0.05,-0.02 0.1,-0.02 0.14,0.02 0.16,0.16 0.44,2.76 0.66,5.61 z"],["","m 367.17,978.19 c 7.47,-2.33 16.25,-0.86 22.63,4.13 q 0.45,0.35 0.38,0.92 -1.87,15.08 -7.33,28.55 -2.94,7.24 -7.89,12.74 a 0.87,0.87 0 0 1 -1.34,-0.05 c -8.34,-10.84 -10.82,-27.73 -10.91,-41.25 -0.01,-2.65 2.18,-4.32 4.46,-5.04 z"],["","m 369.06,1070.47 q -0.22,1.65 -1.01,0.18 c -2.79,-5.17 -3.42,-10.89 -5.57,-16.11 q -5.2,-12.65 -10.53,-24.91 c -0.38,-0.88 -0.8,-1.93 -0.81,-2.92 q -0.26,-23.13 1.85,-46.89 a 0.27,0.26 -77 0 1 0.36,-0.23 l 0.25,0.11 q 0.13,0.05 0.14,0.19 0.36,9.87 2.31,18.26 4.17,17.95 9.24,37.46 c 3.02,11.63 5.3,23.46 3.77,34.86 z"],["","m 378.49,1038.47 q 5.25,-11 11.25,-23 6.8,-13.59 10.56,-29.93 0.03,-0.15 0.18,-0.19 0.05,-0.01 0.1,0 0.1,0.01 0.09,0.11 -0.84,19 -2.62,37.31 -1.13,11.63 -2.64,19.1 -0.25,1.26 -1.49,1.99 -10.01,5.93 -17.84,10.76 a 0.53,0.53 0 0 1 -0.8,-0.37 c -0.79,-5.16 1.07,-11.29 3.21,-15.78 z"],["","m 279.42,1326.07 q -2.66,-6.02 -11.2,-17.08 -1.56,-2.02 -1.72,-4 c -0.22,-2.73 1.78,-5.75 4.12,-7.13 q 0.49,-0.29 0.97,0.02 8.39,5.34 14.89,11.86 1.95,1.97 2.11,4.51 0.86,13.41 -1.46,27.53 a 0.31,0.31 0 0 1 -0.45,0.22 q -0.14,-0.08 -0.27,-0.19 -0.12,-0.1 -0.18,-0.24 -3.39,-7.76 -6.81,-15.5 z"],["","m 284.58,1349.02 q 5.05,11.98 7,21.38 3.39,16.32 -0.69,32.76 a 0.43,0.43 0 0 1 -0.76,0.16 c -10.12,-13.11 -21.17,-25.72 -34.11,-35.39 a 1.63,1.62 16.1 0 1 -0.65,-1.17 q -0.75,-8.89 2.46,-14.38 0.98,-1.67 1.18,-3.55 1.38,-12.95 2.87,-26.6 a 0.7,0.7 0 0 1 0.91,-0.59 c 11.21,3.6 17.28,16.67 21.79,27.38 z"],["","m 353.36,1339.65 q -1.77,-13.46 -1.06,-24.75 0.06,-0.96 0.22,-1.92 c 0.7,-4.2 12.74,-12.42 16.33,-14.86 q 1.07,-0.72 2.08,0.08 c 3.24,2.56 4.92,6.49 2.19,10.15 -5.11,6.84 -9.99,13.59 -13.3,21.5 q -2.27,5.41 -5.06,11.31 -0.76,1.62 -1.15,-0.12 -0.15,-0.68 -0.25,-1.39 z"],["","m 379.01,1322.5 c 1.17,9.01 1.97,18.19 3.1,26.72 0.13,0.98 0.26,1.92 0.78,2.79 q 3.21,5.33 2.84,13.44 -0.1,2.05 -1.78,3.29 c -12.07,8.93 -22.71,21.31 -32.45,33.67 q -0.48,0.61 -1.15,0.95 a 0.24,0.24 0 0 1 -0.34,-0.16 q -5.23,-21.38 1.99,-42.64 2.82,-8.31 6.7,-16.77 c 4.2,-9.17 9.45,-18.49 19,-22.07 a 0.98,0.97 -14.1 0 1 1.31,0.78 z"],["","m 268.26,1427.94 c -13.55,0.97 -28,-0.1 -40.94,-5.21 a 0.76,0.76 0 0 1 -0.35,-1.14 c 8.83,-12.76 18.97,-25.24 27.65,-37.39 q 0.72,-1 1.89,-0.61 11.12,3.76 18.81,14.19 c 1.66,2.25 0.2,9.63 -0.4,12.23 q -2.17,9.25 -5.67,17.23 a 1.19,1.17 -79.8 0 1 -0.99,0.7 z"],["","m 279.15,1427.43 c -2.43,-4.43 -2.1,-22.42 2.82,-25.6 q 0.48,-0.31 0.93,0.02 c 4.5,3.21 11.09,10.03 10.33,15.88 q -0.43,3.39 -0.54,7.02 a 3.3,3.3 0 0 1 -3.32,3.21 l -9.41,-0.05 q -0.55,0 -0.81,-0.48 z"],["","m 382.04,1384.42 q 1.51,-0.66 3.03,-0.87 0.57,-0.07 0.91,0.39 l 27.73,37.1 a 1.23,1.22 61 0 1 -0.53,1.87 c -12.37,4.87 -27.24,6.04 -40.29,5.05 a 1.5,1.49 81 0 1 -1.27,-0.93 c -3.14,-7.8 -6.11,-16.5 -6.82,-25.44 q -0.2,-2.47 0.96,-4.02 6.68,-8.97 16.28,-13.15 z"],["","m 347.64,1416.45 c -0.34,-4.76 6.41,-11.73 10.12,-14.46 a 1.41,1.4 -37.2 0 1 1.94,0.26 c 2.44,3.09 2.86,7.16 3.19,10.93 q 0.6,6.77 -0.53,13.21 a 1.96,1.95 5.2 0 1 -1.95,1.62 l -9.39,-0.1 a 2.74,2.74 0 0 1 -2.7,-2.53 q -0.35,-4.33 -0.68,-8.93 z"],["neck","m 332.05,262.18 c -0.78,8.99 -5.96,18.06 -11.27,26.44 a 0.35,0.35 0 0 1 -0.59,0.01 q -6.05,-9.29 -9.58,-18.59 -1.68,-4.42 -1.62,-8.04 0.06,-3.36 4.03,-3.55 6.44,-0.31 14.09,-0.13 c 2.41,0.05 5.19,0.99 4.94,3.86 z"],["neck","m 290.15,290.93 c 3.28,4.65 5.62,9.8 7.15,15.32 0.7,2.53 -1.37,5.04 -3.97,5.05 q -6.56,0.04 -11.88,-2.03 a 2.07,2.06 14.4 0 1 -1.3,-2.18 c 0.77,-5.99 4.87,-11.91 8.89,-16.23 a 0.72,0.71 -41.3 0 1 1.11,0.07 z"],["neck","m 301.06,294.13 c -3.51,-6.07 -6.56,-12.38 -9.23,-18.87 q -1.42,-3.46 -1.56,-6.85 -0.36,-8.56 0.86,-17.74 a 0.44,0.44 0 0 1 0.53,-0.37 q 0.46,0.1 0.79,0.48 4.65,5.35 7.86,11.31 c 6.42,11.93 11.65,25.19 18.44,37.61 a 5.28,5.26 30.8 0 1 0.66,2.59 L 319.3,321 a 0.79,0.79 0 0 1 -0.79,0.79 c -1.83,0 -3.44,-1.1 -4.21,-2.73 q -5.68,-11.89 -13.24,-24.93 z"],["neck","m 328.11,315.98 c -1.39,2.8 -1.85,5.31 -5.45,5.84 a 0.92,0.91 85.6 0 1 -1.04,-0.9 q -0.09,-9.72 -0.08,-18.23 0,-1.57 0.75,-3.05 6.71,-13.16 12.25,-25.58 c 3.49,-7.85 8.12,-17.17 14.42,-23.56 q 0.19,-0.18 0.45,-0.19 a 0.43,0.42 -3.6 0 1 0.44,0.38 q 0.95,7.84 0.93,15.61 -0.02,4.3 -1.34,7.91 -3.03,8.27 -7.56,16.2 -8.05,14.11 -13.77,25.57 z"],["neck","m 343.58,306.54 c 1.42,-5.58 3.9,-10.86 7.19,-15.57 a 0.69,0.68 -50.1 0 1 1.04,-0.1 c 3.9,3.84 9.01,11.14 8.89,17.13 a 1.07,1.06 79.1 0 1 -0.65,0.97 q -5.44,2.34 -12.5,2.38 c -2.39,0.01 -4.57,-2.43 -3.97,-4.81 z"],["adductors","m 286.21,731.89 c 5.1,-12.47 11.15,-24.68 16.82,-36.79 a 1.17,1.17 0 0 1 1.84,-0.38 q 0.8,0.71 0.75,1.93 c -0.46,12.38 -1.19,24.44 -2.76,37.71 -1.13,9.56 -1.91,19.14 -3.49,28.56 -0.69,4.17 -2.41,8.04 -4.32,11.69 a 2.22,2.21 29.3 0 1 -3.12,0.87 q -1.32,-0.8 -1.28,-2.41 0.2,-8.82 0.13,-17.67 -0.01,-1.4 -0.62,-2.66 c -2.16,-4.44 -4.98,-9.87 -5.17,-14.91 q -0.11,-2.7 1.22,-5.94 z"],["adductors","m 292.87,682.52 c -3.12,14.57 -9.61,27.39 -18.76,39.63 q -0.68,0.91 -1.28,-0.05 c -2.93,-4.74 -4.21,-9.67 -4.63,-15.36 q -0.45,-5.9 -1.09,-8.14 -1.89,-6.56 -4.75,-13.01 c -2.76,-6.23 -4.28,-13.06 -7.14,-19.37 -7.35,-16.19 -16.26,-33.86 -22.42,-51.48 q -0.08,-0.21 -0.01,-0.42 a 0.26,0.26 0 0 1 0.46,-0.06 q 10.77,14.73 21.98,28.77 11.5,14.4 17.6,19.88 7.55,6.77 14.86,13.4 2.74,2.48 4.97,5.3 a 1.11,1.09 32.6 0 1 0.21,0.91 z"],["adductors","m 300.1,836.83 q 1.64,19.12 2.22,36.73 0.11,3.47 -0.89,0.14 -2.42,-8.03 -4.58,-16.34 c -4.22,-16.26 -9.63,-31.97 -14.75,-48.34 q -2.58,-8.25 -6.48,-18.58 -14.03,-37.14 -28.05,-75.59 -3.75,-10.3 -6.6,-19.52 -5.15,-16.64 -9.78,-32.48 c -4.96,-16.95 -8.01,-35.46 -8.1,-52.91 q -0.02,-2.71 0.71,-0.1 9.47,34.09 24.55,65.57 c 6.56,13.69 13.54,27.25 19.02,40.89 q 15.49,38.57 24.83,67.42 2.41,7.47 3.31,17.16 c 1.12,12.19 3.56,24.02 4.59,35.95 z"],["adductors","m 338.67,872.66 c 0.73,-20.39 1.92,-38.3 4.91,-57.16 1.83,-11.53 2.14,-23.33 6.03,-34.79 q 10.93,-32.22 23.86,-64.19 c 5.7,-14.09 12.7,-27.77 19.13,-41.2 q 15.32,-32.04 24.53,-65.61 0.65,-2.39 0.64,0.08 c -0.12,28.68 -7.98,55.21 -17.34,83.63 -1.78,5.41 -3.2,10.88 -5.19,16.32 -10.25,27.99 -20.2,55.76 -30.81,83.12 q -2.8,7.2 -4.91,13.95 -5.59,17.81 -11.19,35.6 c -3.34,10.63 -5.96,21.88 -9.13,32.74 q -0.27,0.92 -0.4,-0.03 -0.18,-1.22 -0.13,-2.46 z"],["adductors","m 394.37,647.3 c -4.46,9.4 -9.38,19.33 -12.44,29.17 q -1.3,4.17 -2.83,7.95 c -2.26,5.61 -4.97,10.94 -5.74,16.89 -0.99,7.53 -1.06,14.75 -5.53,21.2 a 0.5,0.5 0 0 1 -0.83,0.01 q -4.34,-6.22 -7.72,-11.72 -7.96,-12.97 -11.16,-28.21 a 1.61,1.61 0 0 1 0.35,-1.37 q 2.44,-2.82 5.14,-5.21 c 9.88,-8.72 18.7,-16.83 27.48,-27.39 q 13.43,-16.14 25.97,-33.56 0.32,-0.44 0.43,-0.49 0.87,-0.39 0.54,0.51 -5.81,15.68 -13.66,32.22 z"],["adductors","m 352.83,748.3 c -2.02,3.67 -2.95,6.58 -2.78,11.03 q 0.26,6.53 0.21,13.72 c -0.01,1.58 -1.13,2.86 -2.75,2.9 q -0.58,0.01 -0.9,-0.48 C 342.49,769 341.27,763.08 340.41,755 q -1.04,-9.79 -2.26,-19.97 c -1.6,-13.31 -2.43,-25.65 -2.79,-38.57 q -0.03,-1.03 0.53,-1.68 a 1.21,1.2 52.6 0 1 2.01,0.27 q 6.87,14.67 13.39,28.8 2.2,4.77 3.93,9.5 1.07,2.92 0.68,5.46 -0.83,5.42 -3.07,9.49 z"],["tibialis","m 260.21,1135.29 c 4.48,29.68 7.59,58.82 9.36,87.72 0.53,8.66 1.47,17.39 2.79,25.97 q 1.84,11.96 7.34,33.23 0.5,1.94 1.04,7.01 0.48,4.54 -2.34,7.74 a 0.6,0.6 0 0 1 -0.99,-0.15 q -1.61,-3.47 -2.33,-7.07 -5.47,-27.17 -8.25,-45.03 -4.18,-26.84 -7.6,-47.71 -0.97,-5.95 -2.27,-12 -7.08,-33.02 -14.69,-65.86 -1.12,-4.84 -2.44,-9.69 -1.98,-7.22 -2.28,-9.76 -2.41,-20.6 1.44,-43.08 0.25,-1.46 0.73,-0.06 7.12,20.57 13.32,44.54 4.83,18.73 7.17,34.2 z"],["tibialis","m 367.02,1257.45 q 3.27,-15.94 4.47,-35.75 2.4,-39.61 7.94,-77.98 2.44,-16.87 5.47,-30.17 6.3,-27.69 16.13,-56.67 0.69,-2.03 1.04,0.08 2.43,14.55 2.2,31.01 -0.15,10.91 -2.78,20.08 -1.29,4.53 -2.34,9.1 -7.34,31.94 -13.88,61.81 -2.12,9.66 -3.56,18.43 c -4.93,29.99 -9.41,60.77 -15.76,91.85 q -0.74,3.61 -2.23,7.21 a 0.86,0.86 0 0 1 -1.48,0.19 q -2.35,-3.11 -2.05,-7.14 0.36,-4.83 1.56,-9.43 3.01,-11.58 5.27,-22.62 z"],["biceps","m 155.35,437.19 c 0.88,-13.89 5.09,-26.01 11.66,-38.24 4.28,-7.95 13.01,-13.06 21.68,-14.64 q 5.04,-0.91 8.47,-1.31 c 3.81,-0.44 9.89,1.7 10.16,6.4 q 0.6,10.54 -0.27,19.31 c -1.87,18.75 -10.06,34.69 -22.69,48.75 q -8.64,9.63 -17.84,18.84 a 1.95,1.9 16.8 0 1 -0.98,0.51 q -3.19,0.6 -7.01,-0.16 c -1.52,-0.3 -2.45,-1.78 -2.7,-3.22 -0.63,-3.64 -1.32,-7.25 -1.31,-10.96 q 0.05,-12.9 0.83,-25.28 z"],["biceps","m 478.52,408.27 q 5.57,13 6.67,24.56 1.21,12.62 1.22,28.51 0,5.95 -1.27,12.12 c -0.81,3.98 -5.47,3.81 -8.54,3.62 q -1.7,-0.11 -3.27,-1.75 c -13.93,-14.57 -28.48,-28.44 -35.35,-48.06 -4.33,-12.36 -5.34,-25.85 -4.21,-39.01 q 0.06,-0.73 0.51,-1.3 c 2.72,-3.44 6.57,-4.44 11.44,-3.76 q 7.25,1.01 11.78,2.52 9.47,3.16 14.86,10.89 3.02,4.33 6.16,11.66 z"],["traps_up","m 241.01,294.28 c 12.76,-8.28 25.21,-16.07 39.54,-21.44 2.58,-0.96 6.02,0.04 5.63,3.51 q -0.44,3.92 -1.62,5.3 c -6.48,7.58 -12.74,12.81 -19.24,19.14 -1.03,1.01 -1.87,1.15 -3.25,1.03 q -8.13,-0.69 -18.79,-2.97 -2.99,-0.65 -2.7,-3.86 0.05,-0.46 0.43,-0.71 z"],["traps_up","m 366.31,275.29 c 12,4.97 22.67,11.96 33.55,18.94 q 0.51,0.33 0.54,0.94 c 0.08,1.63 -0.71,3.2 -2.44,3.59 q -9.65,2.18 -18.62,2.99 c -1.26,0.11 -2.4,0.24 -3.39,-0.7 q -5.03,-4.78 -10.97,-10.25 -6.53,-6.01 -8.56,-9.16 -1.87,-2.89 -1.63,-6.77 0.03,-0.49 0.35,-0.85 c 3.04,-3.4 7.94,-0.07 11.17,1.27 z"],["pec_up","m 215.31,402.8 c 3.26,-19.61 9.28,-38.69 19.81,-54.85 q 13.83,-21.23 37.68,-27.16 c 4.19,-1.04 8.16,-1.75 12.65,-1.52 q 12.07,0.63 26.16,3.99 1.78,0.43 1.87,2.25 1.29,25.82 3.16,54.8 0.99,15.38 0.3,27.45 -0.37,6.41 -1.94,10.48 c -1.58,4.08 -6.16,7.97 -9.72,10.84 -4.33,3.5 -10.61,4.16 -16,3.9 q -10.92,-0.53 -23.26,-4.83 c -17.71,-6.16 -33.56,-14.26 -50.09,-24.02 a 1.31,1.29 20.5 0 1 -0.62,-1.33 z",[213.3,317.2,105.9,45.2]],["pec","m 215.31,402.8 c 3.26,-19.61 9.28,-38.69 19.81,-54.85 q 13.83,-21.23 37.68,-27.16 c 4.19,-1.04 8.16,-1.75 12.65,-1.52 q 12.07,0.63 26.16,3.99 1.78,0.43 1.87,2.25 1.29,25.82 3.16,54.8 0.99,15.38 0.3,27.45 -0.37,6.41 -1.94,10.48 c -1.58,4.08 -6.16,7.97 -9.72,10.84 -4.33,3.5 -10.61,4.16 -16,3.9 q -10.92,-0.53 -23.26,-4.83 c -17.71,-6.16 -33.56,-14.26 -50.09,-24.02 a 1.31,1.29 20.5 0 1 -0.62,-1.33 z",[213.3,362.5,105.9,72.6]],["pec_up","m 363.91,319.81 c 13.87,2.63 26.6,9.35 35.84,20.13 14.46,16.89 22.21,40.73 25.93,63.05 q 0.11,0.67 -0.48,1.03 -23.28,13.86 -44.52,22.12 c -11.73,4.57 -25.54,8.27 -37.94,6.2 -5.84,-0.97 -14.69,-8.68 -16.85,-14.18 q -1.62,-4.13 -2.04,-13.18 -0.45,-9.71 0.29,-21.75 1.69,-27.64 3.41,-58.27 a 1.18,1.16 -22 0 1 0.33,-0.76 q 0.76,-0.78 1.88,-1.05 11.52,-2.78 22.73,-3.71 6.58,-0.54 11.42,0.37 z",[321.7,317.2,106.0,45.2]],["pec","m 363.91,319.81 c 13.87,2.63 26.6,9.35 35.84,20.13 14.46,16.89 22.21,40.73 25.93,63.05 q 0.11,0.67 -0.48,1.03 -23.28,13.86 -44.52,22.12 c -11.73,4.57 -25.54,8.27 -37.94,6.2 -5.84,-0.97 -14.69,-8.68 -16.85,-14.18 q -1.62,-4.13 -2.04,-13.18 -0.45,-9.71 0.29,-21.75 1.69,-27.64 3.41,-58.27 a 1.18,1.16 -22 0 1 0.33,-0.76 q 0.76,-0.78 1.88,-1.05 11.52,-2.78 22.73,-3.71 6.58,-0.54 11.42,0.37 z",[321.7,362.4,106.0,72.5]],["delt_side","m 215.94,289.45 c -21.5,15.97 -35.81,41.69 -45.18,66.64 a 0.54,0.54 0 0 1 -0.75,0.3 c -1.36,-0.68 -2.91,-1.32 -2.88,-3.16 q 0.36,-18.38 4.6,-33.36 c 4.12,-14.55 12.32,-23.54 25.35,-31.51 5.06,-3.09 15.01,-5.79 18.99,0.41 a 0.51,0.51 0 0 1 -0.13,0.68 z"],["delt_front","m 233,326.79 c -5.53,27.66 -26.78,45.52 -55.22,43.68 a 0.54,0.54 0 0 1 -0.5,-0.61 c 4.48,-32.74 28.09,-58.38 54.53,-76.41 q 2.3,-1.57 4.86,-0.86 a 1.61,1.61 0 0 1 1.18,1.72 Q 236,311.81 233,326.79 Z"],["delt_side","M 470.13,355.96 C 463.5,338.45 454.92,322.09 443.6,307.63 q -8.16,-10.43 -18.47,-18.02 a 0.95,0.94 33.2 0 1 -0.26,-1.22 c 3.34,-5.94 13.06,-3.27 17.74,-0.68 13.57,7.5 23.02,17.38 27.32,32.28 q 3.99,13.8 4.29,33.5 0.02,0.68 -0.47,1.17 -1.06,1.07 -2.71,1.71 a 0.71,0.71 0 0 1 -0.91,-0.41 z"],["delt_front","m 463.02,370.48 c -23.85,1.37 -44.22,-11.24 -52.35,-33.91 q -2.31,-6.45 -3.64,-14.34 -2.64,-15.63 -3.89,-27.26 -0.28,-2.56 2.36,-2.63 1.96,-0.05 4.36,1.61 c 25.95,18.03 49.33,43.22 53.78,75.78 q 0.1,0.71 -0.62,0.75 z"],["triceps_lat","m 203.67,452.99 c -7.1,14.55 -18.61,30.01 -32.29,39.49 q -2.32,1.61 -4.85,0.35 l -0.31,-0.15 q -2.42,-1.22 -0.37,-2.98 c 17.2,-14.83 28.72,-32 37.23,-52.62 q 0.8,-1.93 2.34,-3.04 a 1.28,1.28 0 0 1 1.8,0.31 q 1.35,1.95 0.97,4.41 -1.1,7.22 -4.52,14.23 z"],["triceps_lat","m 442.12,446.42 q 12.14,25.77 33.26,43.55 1.47,1.24 -0.14,2.3 l -0.63,0.42 a 4.39,4.37 45.8 0 1 -4.92,-0.08 q -8.08,-5.68 -15.21,-13.9 c -9.9,-11.44 -19.12,-25.17 -21.69,-39.38 q -0.62,-3.4 1.39,-5.43 0.44,-0.44 0.99,-0.15 1.54,0.81 2.17,2.22 2.35,5.31 4.78,10.45 z"],["forearm_f","m 80.93,647.88 c 14.1,-28.26 32.44,-54.05 52.98,-78.01 6.28,-7.32 12.52,-13.04 22.3,-14.76 a 0.44,0.44 0 0 1 0.44,0.67 q -33.59,51.14 -75.12,92.53 -1.62,1.61 -0.6,-0.43 z"],["forearm_f","m 85.85,647.42 q 11.51,-11.53 23.19,-23.33 6.63,-6.71 16.74,-19.55 c 13.51,-17.18 26.63,-37.24 39.52,-56.02 a 1.08,1.08 0 0 1 1.85,0.11 q 0.51,0.96 0.26,2.09 c -1.73,8.15 -5.44,14.39 -10.55,22.73 q -11.14,18.18 -25.7,34.1 -18.98,20.74 -39.21,37.61 -2.7,2.25 -6.02,3.82 -0.28,0.13 -0.57,0.24 -1.42,0.54 -1.26,-0.09 0.03,-0.14 0.14,-0.23 0.8,-0.67 1.61,-1.48 z"],["brachiorad","m 158.49,493 c -4.72,28.27 -19.05,55.5 -36.58,78.04 q -10.8,13.89 -20.36,28.46 -4.33,6.6 -7.59,13.38 c -5.52,11.5 -11.24,22.8 -19.41,32.11 q -1.49,1.7 -0.81,-0.46 c 3.77,-11.82 9.38,-23.48 14.74,-35.02 3.82,-8.21 7.5,-17.64 10.42,-26.75 7.62,-23.71 16.99,-47.77 29.34,-68.38 7.41,-12.37 17.14,-24.67 29.9,-31.38 a 0.72,0.71 -14.7 0 1 1.05,0.61 q 0.12,4.42 -0.7,9.39 z"],["forearm_f","m 176.77,536.74 c -5.58,2.64 -11.34,4.68 -16.45,7.91 -5.83,3.68 -11.93,7.82 -18.84,8.99 a 1.21,1.21 0 0 1 -1.41,-1.13 c -0.29,-5.42 4.57,-12.34 7.66,-16.52 q 10.15,-13.75 23.71,-26.94 c 1.35,-1.32 3.26,-2.11 5.16,-1.83 a 1.02,1.02 0 0 1 0.86,0.86 q 2.03,13.42 -0.05,27.79 a 1.12,1.12 0 0 1 -0.64,0.87 z"],["forearm_f","m 478.46,543.49 c -4.04,-2.35 -8.89,-4.3 -13.28,-6.25 -2.13,-0.95 -1.9,-3.18 -2.11,-5.15 q -1.32,-12.65 0.43,-23.9 a 1.38,1.38 0 0 1 1.54,-1.16 c 1.68,0.21 3.26,0.93 4.5,2.12 q 12.39,11.96 22.31,25.05 c 2.67,3.51 10.26,13.94 8.99,18.38 a 1.51,1.51 0 0 1 -1.8,1.06 q -5.3,-1.25 -8.83,-3.31 -5.39,-3.14 -11.75,-6.84 z"],["forearm_f","m 480.72,568.04 c -3.26,-5.55 -5.96,-11.12 -7.24,-17.31 q -0.33,-1.61 0.58,-2.51 a 1.03,1.03 0 0 1 1.57,0.16 c 13.24,19.66 27,40.11 41.05,58.18 11.56,14.88 25.47,28 38.8,41.13 q 0.56,0.55 1.06,1.21 0.78,1.05 -0.44,0.58 -3.39,-1.29 -6.75,-4.08 -19.67,-16.3 -37.87,-35.97 -17.53,-18.94 -30.76,-41.39 z"],["forearm_f","m 484.61,555.07 c 11.21,1.91 17.39,8.95 24.45,17.26 18.64,21.97 34.4,44.56 47.76,69.37 q 1.9,3.52 3.32,6.62 0.61,1.33 -0.43,0.3 -42.24,-42.1 -75.48,-92.97 -0.48,-0.73 0.38,-0.58 z"],["brachiorad","m 540.63,578.72 c 5.89,18.68 13.76,35.38 21.55,52.65 q 2.61,5.79 4.88,12.9 0.81,2.52 -0.89,0.5 c -7.48,-8.88 -12.5,-17.92 -17.97,-29.24 q -6.73,-13.92 -15.23,-25.62 -8.17,-11.25 -17.48,-23.63 c -15.23,-20.26 -27.78,-45.5 -32.6,-70.62 q -1.21,-6.31 -1.13,-11.97 0.01,-1.19 1.06,-0.64 c 10.4,5.42 18.51,14.3 25.31,24.31 13.82,20.33 24.84,47.05 32.5,71.36 z"],["abs_up","m 261.73,482.62 c 0.12,-10.88 -0.33,-22.8 7.93,-31.04 10.43,-10.39 25.75,-12.91 39.95,-10.63 q 0.47,0.08 0.45,0.54 l -0.87,24.33 a 0.96,0.95 88.3 0 1 -0.86,0.92 q -8.51,0.88 -17.53,2.35 c -11.22,1.83 -20.06,5.16 -28.09,13.92 q -1,1.08 -0.98,-0.39 z"],["abs_low","m 263.89,560.38 c 18.37,-2.6 32.63,0.35 44.32,15.16 q 0.72,0.91 0.91,2.02 0.98,5.72 1.19,10.92 2.01,48.7 2.07,81.21 0.01,2.91 -2.63,5.03 c -2.77,2.21 -10.61,5.88 -13.52,2.38 -6.1,-7.32 -10.49,-16.08 -14.05,-25.36 q -14.5,-37.75 -18.65,-78.2 -0.6,-5.83 -0.33,-12.39 0.03,-0.68 0.69,-0.77 z"],["abs_up","m 283.92,476.78 q 12.55,-5.43 25.84,-3.32 0.36,0.06 0.36,0.42 0.41,19.6 -0.86,38.86 a 0.91,0.91 0 0 1 -1,0.85 c -13.44,-1.32 -28.43,-1.82 -41.54,1.88 q -1.32,0.37 -1.93,-0.86 c -9,-18.41 3.35,-31 19.13,-37.83 z"],["abs_low","m 300.31,556.68 q -4.15,-2.21 -8.98,-2.91 -13.66,-2 -27.37,-1.31 a 0.95,0.95 0 0 1 -0.97,-0.72 q -2.73,-10.93 -1.37,-23.2 0.2,-1.78 1.77,-2.92 c 6.36,-4.65 14.69,-8.3 22.33,-8.94 q 12.38,-1.05 23.44,4.26 a 2.06,2.06 0 0 1 1.17,1.89 q -0.3,18.75 -1.38,35.86 -0.03,0.52 -0.55,0.61 c -2.7,0.45 -5.69,-1.34 -8.09,-2.62 z"],["abs_low","m 349.65,553.77 c -5.34,0.78 -9.22,3.16 -13.94,5.24 q -1.59,0.69 -3.28,0.24 a 0.64,0.63 -83.8 0 1 -0.47,-0.59 q -1.23,-19.64 -1.28,-36.09 a 1.7,1.68 -13.4 0 1 0.95,-1.53 c 15.64,-7.64 31.83,-5.42 45.86,4.48 0.94,0.67 1.65,1.44 1.78,2.61 q 1.39,12.16 -1.2,23.23 -0.25,1.07 -1.34,1.03 -13.86,-0.54 -27.08,1.38 z"],["abs_up","m 354.08,475.63 c 16.7,6.15 32.39,19.94 21.71,39.55 a 0.9,0.9 0 0 1 -1.05,0.43 c -13.38,-3.92 -27.7,-3.22 -41.96,-2.05 a 0.9,0.9 0 0 1 -0.97,-0.78 c -1.62,-12.74 -1.1,-26.27 -1.03,-38.85 a 0.48,0.47 86.4 0 1 0.4,-0.46 q 11.86,-1.91 22.9,2.16 z"],["abs_low","m 362.23,642.32 c -4.21,12.26 -9.35,24.52 -17.49,34.79 q -0.9,1.12 -2.2,1.22 -6.54,0.54 -11.69,-3.91 c -1.34,-1.16 -2.37,-2.61 -2.35,-4.44 q 0.27,-32.33 1.7,-73.01 0.36,-10.37 1.51,-19.31 0.12,-0.89 0.67,-1.6 c 11.52,-15 26.64,-18.71 44.72,-15.65 a 0.85,0.84 -86 0 1 0.71,0.83 q 0.06,12.43 -1.93,25.22 -4.56,29.34 -13.65,55.86 z"],["abs_up","m 378.34,483.09 c -8.04,-8.87 -17.3,-12.26 -29.19,-14.16 q -8.48,-1.35 -16.49,-2.17 a 1.05,1.04 2.2 0 1 -0.93,-1 l -0.83,-24.24 q -0.02,-0.53 0.51,-0.61 18.35,-2.62 31.52,4.43 14.18,7.59 15.53,22.29 0.76,8.32 0.7,15.15 -0.01,1.2 -0.82,0.31 z"],["serratus","m 234.32,446.92 c -0.55,-2.95 -0.73,-5.84 -1.94,-8.63 q -4.84,-11.24 -8.61,-21.89 -1.12,-3.17 1.19,-0.73 c 6.09,6.44 10.93,13.52 16.12,20.74 a 1.71,1.68 28.7 0 1 0.33,1.09 q -0.53,11.15 -1.88,22.64 -0.27,2.38 -1.24,0.18 -2.52,-5.75 -3.97,-13.4 z"],["serratus","m 242.67,456.5 c 3.65,1.14 7.61,3.78 10.54,6.08 q 2.32,1.82 2.25,4.78 l -0.21,8.13 q -0.04,1.79 -1.45,0.68 -5.7,-4.52 -10.18,-10.21 c -1.95,-2.48 -2.49,-5.57 -2.19,-8.64 a 0.96,0.96 0 0 1 1.24,-0.82 z"],["serratus","m 246.6,490.48 c -6.03,-4.05 -7.7,-15.15 -7.34,-21.92 a 0.29,0.29 0 0 1 0.5,-0.19 c 4.79,4.87 9.23,10.01 14.82,13.93 a 1.71,1.7 17.7 0 1 0.72,1.39 l -0.03,11.84 a 0.6,0.6 0 0 1 -0.96,0.47 q -4.04,-3.05 -7.71,-5.52 z"],["serratus","m 252.02,456.3 c -3.08,-1.43 -6.59,-6.27 -8.84,-9.51 q -1.03,-1.49 -0.89,-3.31 a 1.39,1.38 -88.2 0 1 1.35,-1.28 q 2.27,-0.04 4.18,0.73 4.36,1.77 9.23,3.14 0.54,0.15 0.58,0.71 0.4,6.12 -1.21,11.67 a 0.35,0.35 0 0 1 -0.56,0.18 q -1.73,-1.34 -3.84,-2.33 z"],["obliques","m 257.8,616.66 c -4.79,-0.24 -10.33,-3.88 -14.25,-6.47 -3.22,-2.12 -4.01,-14.52 -4.21,-18.14 q -0.65,-12.12 -0.53,-21.74 0.32,-25.23 0.51,-50.71 c 0.03,-4.43 0.42,-8.84 0.73,-13.1 q 0.3,-4 1.6,-7.53 0.76,-2.05 2.82,-1.27 c 12.29,4.68 12.69,15.09 12.12,26.28 q -0.16,3.03 0.13,5.86 2.02,19.75 1.8,41.33 -0.05,4.7 0.76,9.52 1.4,8.43 2.19,17.36 0.85,9.42 -2.51,17.86 a 1.18,1.17 -77.7 0 1 -1.16,0.75 z"],["serratus","m 259.53,441.27 c -6.09,-0.94 -15.24,-7.47 -17.83,-12.96 a 1.96,1.95 -46.6 0 1 -0.04,-1.54 c 0.68,-1.67 2.51,-1.45 3.82,-0.88 q 8.66,3.77 17.36,6.42 a 0.45,0.45 0 0 1 0.31,0.35 q 0.79,4.96 -2.71,8.32 -0.38,0.37 -0.91,0.29 z"],["serratus","m 384.22,445.83 c 4.32,-0.61 8.05,-3.04 12.37,-3.63 q 1.44,-0.19 1.87,1.19 0.52,1.66 -0.54,3.18 c -4.17,5.96 -7.23,9.14 -12.91,11.89 a 0.38,0.38 0 0 1 -0.53,-0.24 q -1.53,-5.28 -1.13,-11.45 a 1.03,1.01 88.3 0 1 0.87,-0.94 z"],["serratus","m 393.51,426.7 q 1.7,-0.72 3.57,-1.16 a 1.83,1.83 0 0 1 1.91,0.73 c 0.66,0.94 0.41,2.29 -0.25,3.15 q -6.32,8.23 -15.71,11.52 -3.03,1.06 -4.1,-1.97 -1.12,-3.14 -1.26,-3.53 -1.02,-2.87 1.9,-3.71 6.45,-1.87 13.94,-5.03 z"],["obliques","m 397.15,610.37 c -3.94,2.47 -9.2,6.06 -13.86,6.26 a 1.49,1.48 77.9 0 1 -1.43,-0.93 q -3.33,-8.47 -2.36,-18.41 0.73,-7.6 1.89,-14.77 1,-6.17 0.99,-11.23 c -0.02,-13.26 0.27,-26.67 1.74,-39.85 q 0.47,-4.28 0.19,-8.9 c -0.66,-10.78 0.81,-21.31 12.66,-24.94 a 1.78,1.77 69.5 0 1 2.14,0.98 q 1,2.27 1.34,4.92 1.19,9.27 1.26,20.24 0.16,23.43 0.38,48.3 c 0.09,11.08 -0.18,22.85 -2.37,33.89 -0.34,1.72 -0.99,3.45 -2.57,4.44 z"],["serratus","m 398.41,456.38 a 0.8,0.8 0 0 1 1.09,0.63 c 0.86,5.62 -1.96,9.16 -5.73,13.05 q -3.65,3.78 -7.3,6.56 a 0.41,0.41 0 0 1 -0.66,-0.3 q -0.29,-4.61 -0.24,-8.98 0.03,-3.34 2.9,-5.44 4.69,-3.42 9.94,-5.52 z"],["serratus","m 401.76,469.17 c 0.19,6.21 -1.1,14.25 -5.22,19.11 -2.62,3.1 -6.7,5.34 -10.07,7.78 q -0.73,0.53 -0.74,-0.38 l -0.07,-12.12 q 0,-0.59 0.46,-0.96 8.07,-6.31 14.53,-13.82 1.06,-1.24 1.11,0.39 z"],["serratus","m 417.44,415.21 c -2.14,7.47 -5.47,14.6 -8.52,22.06 q -1.36,3.31 -1.79,6.59 -1.11,8.53 -4.58,16.68 -0.79,1.86 -1.07,-0.14 -1.42,-10.38 -1.9,-22.98 a 1.58,1.57 -28.9 0 1 0.29,-1 q 6.57,-9.46 12.8,-17.21 1.87,-2.32 4.3,-4.31 0.73,-0.59 0.47,0.31 z"],["rect_fem","m 250.69,888.3 q -16.76,-40.15 -28.04,-78.67 -9.66,-32.96 -14.75,-66.84 c -6.22,-41.38 -6.25,-81.5 4.58,-120.54 q 0.12,-0.43 0.43,-0.11 0.42,0.42 0.59,0.99 22.71,76.86 50.06,155.88 0.82,2.37 1.12,4.78 4.02,31.91 4.89,65.81 c 0.88,34.39 -0.14,66.83 -3.55,99.57 -0.42,4.08 -1.48,7.64 -3.4,11.1 a 1.74,1.74 0 0 1 -1.36,0.9 c -3.47,0.33 -9.58,0.21 -9.46,-4.63 q 0.8,-32.72 -0.01,-63.12 -0.07,-2.67 -1.1,-5.12 z"],["vast_lat","m 237.75,955.7 c -18.56,-47.89 -33.57,-96.23 -39.84,-146.62 -3.58,-28.72 -3.69,-58.65 1.76,-86.95 q 0.62,-3.18 0.81,0.06 0.5,8.53 1.83,17.04 3.42,21.88 10.35,47.5 6.6,24.41 13.5,49.26 2.72,9.81 5.92,19.09 4.05,11.74 7.55,25.02 1.76,6.7 2.16,12.33 2,28.5 1.14,55.08 c -0.12,3.52 -0.98,6.35 -3.98,8.55 a 0.79,0.79 0 0 1 -1.2,-0.36 z"],["vast_med","m 301.11,919.16 c -0.02,16.26 -1.13,34.39 -10.87,47.81 -1.99,2.73 -6.98,1.8 -10.02,1.14 -1.09,-0.24 -1.35,-1.1 -1.62,-2.04 -3.49,-11.83 -3.03,-24.65 -1.79,-37.03 q 1.41,-14.09 3.35,-26.37 1.6,-10.13 1.54,-18.61 -0.09,-12.6 -1.48,-24.36 c -1.65,-13.85 -3.88,-27.85 -2.4,-41.77 a 0.32,0.32 0 0 1 0.4,-0.28 q 0.4,0.1 0.57,0.48 c 14.17,32.12 22.37,65.88 22.32,101.03 z"],["rect_fem","m 390.96,886.41 q -1.98,4.65 -2.04,9.09 -0.45,33.06 0.22,61.74 c 0.09,3.94 -6.78,4.21 -9.43,3.95 a 1.8,1.79 -10.8 0 1 -1.44,-0.97 c -1.51,-2.91 -2.67,-5.71 -3.07,-9.04 q -1.93,-16.27 -2.84,-32.46 c -2.55,-44.99 -1.64,-90.5 3.77,-134.26 q 0.37,-2.95 1.26,-5.54 26.45,-76.29 50.24,-156.54 a 0.39,0.38 21.6 0 1 0.55,-0.23 q 0.31,0.16 0.41,0.51 c 10.18,37.82 10.57,76.54 5.14,115.55 q -4.46,32.04 -13.33,63.85 -12.28,44.03 -29.44,84.35 z"],["vast_lat","m 441.32,723.15 q 5.4,27.88 3.91,59.43 c -1.5,31.66 -7.16,62.78 -15.56,93.66 q -10.93,40.18 -26.56,79.46 a 0.8,0.8 0 0 1 -1.23,0.34 c -4.09,-3.18 -3.84,-7.55 -3.96,-12.09 q -0.59,-24.2 1.07,-50.23 0.42,-6.4 2.05,-12.77 3.38,-13.22 8.06,-26.98 3.21,-9.44 5.93,-19.09 c 7.96,-28.15 15.34,-53.97 20.99,-81.11 q 3.3,-15.87 4.53,-32.62 0.01,-0.1 0.11,-0.14 l 0.25,-0.09 q 0.11,-0.04 0.12,0.07 0.06,0.98 0.29,2.16 z"],["vast_med","m 350.02,966.12 c -9.24,-14.15 -10.21,-31.4 -10.24,-48.19 -0.07,-33.99 8.51,-69.02 22.57,-100.06 a 0.51,0.49 -76.6 0 1 0.45,-0.29 q 0.28,0 0.31,0.28 c 0.83,7.48 0.62,15.88 -0.25,23.21 -1.72,14.59 -3.74,28.99 -3.61,44.11 q 0.06,8 1.44,16.9 1.82,11.87 3.26,24.93 c 1.49,13.54 2.18,28.24 -1.97,40.04 a 1.57,1.55 2.7 0 1 -1.11,1 q -3.84,0.9 -7.13,0.61 -2.19,-0.19 -3.72,-2.54 z"],["gastro","m 273.89,1099.95 c 3.37,-15.16 7.39,-30.47 12.61,-44.88 q 0.67,-1.85 1.28,0.01 4.41,13.38 7.29,29.13 3.29,18.03 6.8,44.66 2.68,20.36 2.76,35.74 0.04,6.36 -1.26,13.77 -3.67,20.9 -7.39,37.94 -6.52,29.95 -12.99,57.95 -0.31,1.31 -0.67,0.01 -3.32,-11.98 -5.27,-24.29 -5.82,-36.85 -4.93,-74.51 c 0.46,-19.33 0.09,-35.61 0.04,-57.98 q -0.03,-9.65 1.73,-17.55 z"],["gastro","m 272.32,1289.43 q 0.14,1.3 -0.7,0.3 -1.96,-2.32 -3.31,-4.94 -4.85,-9.47 -8.79,-20.24 -9.58,-26.21 -15.83,-53.09 -1,-4.3 -2.77,-8.19 c -8,-17.6 -12.77,-36.6 -13.83,-55.89 q -1.45,-26.23 4.89,-54.26 0.41,-1.85 1,-0.05 1.2,3.7 2.35,7.92 c 6.05,22.14 11.41,47.6 16.75,71.19 q 2.42,10.71 3.46,19.48 2.54,21.38 5.09,39.58 c 2.14,15.29 4.57,31.52 9.27,46.7 q 1.76,5.67 2.42,11.49 z"],["gastro","m 351.12,1061.47 q 0.86,-3.24 2.27,-6.95 a 0.37,0.37 0 0 1 0.67,-0.04 q 0.6,1.15 1.07,2.55 4.5,13.38 8.77,29.36 3.17,11.88 4.35,21.44 0.65,5.26 0.58,16.16 c -0.12,17.19 -0.49,33.53 -0.01,50.26 q 0.96,33.46 -3.97,69.04 -2.3,16.62 -6.18,31.23 -0.05,0.18 -0.19,0.29 a 0.25,0.25 0 0 1 -0.39,-0.14 c -7.63,-32.4 -14.66,-63.57 -20.38,-95.86 q -1.46,-8.28 -1.39,-15.2 0.13,-12.7 1.63,-25.36 c 2.86,-24.12 6.38,-51.37 13.17,-76.78 z"],["gastro","m 400.56,1202.06 c -1.03,2.29 -2.11,4.68 -2.7,7.11 -5.58,23.36 -12.43,46.15 -21.19,67.15 q -3.13,7.49 -7.08,13.12 -0.19,0.27 -0.47,0.44 -0.68,0.4 -0.57,-0.38 0.79,-5.61 2.43,-11.29 5.47,-18.91 8.27,-39.41 3.36,-24.7 6.32,-48.64 1.04,-8.33 3.58,-19.59 5.82,-25.8 11.4,-49.84 3.49,-14.99 7.21,-27.24 0.18,-0.58 0.63,-1.01 0.33,-0.31 0.43,0.13 c 8.56,36.96 7.32,74.95 -8.26,109.45 z"]],
fb:[["","m 1096.04,0 h 7.79 c 22.49,2.45 53.18,10.99 60.21,36.27 q 0.46,1.66 2,2.05 c 64.38,16.44 60.01,99.49 44.24,147.61 q -2.62,7.99 -6.55,14.81 -0.51,0.89 -1.22,1.68 -0.97,1.07 -1.52,1.32 -3.63,1.58 -6.55,2.8 -14.77,6.1 -29.14,11 -0.74,0.26 -0.59,1.19 -0.52,-0.76 -1.47,-0.46 -4.4,1.42 -10.86,2.97 -3.97,1 -6.62,1.12 -5.28,0.24 -12.66,-0.36 -5.76,-0.52 -11.15,-2.21 -0.54,-0.17 -0.85,-0.03 -0.45,0.2 -0.58,0.77 0.26,-1.02 -0.52,-1.24 -9.76,-2.78 -19.21,-7.04 a 0.46,0.46 0 0 0 -0.65,0.43 l 0.39,12.23 q 0.49,15.83 -0.42,30.63 l -0.91,9.16 a 2.42,2.42 0 0 1 -1.99,2.15 q -11.5,2.06 -22.86,2.63 -5.84,0.05 -10.69,-1.12 -4.96,-1.19 -7,-1.31 -3.7,-0.23 -7.48,-0.12 -17.27,0.5 -33.97,1.33 -7.72,0.38 -15.15,-0.74 a 2.13,2.12 0.2 0 1 -1.78,-1.78 c -1,-6.77 1.75,-15.8 4.22,-22.15 q 5.88,-15.15 12.89,-32.55 c 7.85,-19.49 14.27,-41.02 13.35,-61.3 q -1.03,-22.68 -5.37,-57.36 -0.67,-5.33 -0.4,-10.31 0.98,-18.63 7.84,-37.04 5.87,-15.78 15.35,-24.54 c 7.92,-7.32 19.98,-14.55 31.09,-17.67 q 9.1,-2.55 18.79,-2.82 z m 40.66,79.56 c 15.08,3.29 29.45,-7.8 30.48,-23.26 q 0.15,-2.22 -0.63,-0.14 -6.61,17.62 -24.72,17.97 c -5.78,0.12 -11.81,-2.36 -16.39,-6.42 -1.53,-1.35 -3.74,-3.16 -5.84,-2.98 a 0.62,0.62 0 0 0 -0.5,0.9 q 5.86,11.37 17.6,13.93 z"],["","m 1167.18,56.3 c -1.03,15.46 -15.4,26.55 -30.48,23.26 Q 1124.96,77 1119.1,65.63 a 0.62,0.62 0 0 1 0.5,-0.9 c 2.1,-0.18 4.31,1.63 5.84,2.98 4.58,4.06 10.61,6.54 16.39,6.42 q 18.11,-0.35 24.72,-17.97 0.78,-2.08 0.63,0.14 z"],["","m 848.29,759.36 c -5.06,1.08 -7.66,-1.55 -5.81,-6.56 6.01,-16.27 11.17,-30.37 18.43,-44.8 q 1.12,-2.22 3.5,-1.5 l 0.45,0.14 a 3.88,3.87 16.7 0 1 2.59,4.81 c -4.79,16.16 -11.42,31.25 -18.02,46.96 a 1.59,1.57 -84.6 0 1 -1.14,0.95 z"],["","m 847.54,670.63 q 10.11,-7.1 20.43,-14.71 c 1.82,-1.34 3.93,-1.24 5.61,0.25 q 1.28,1.14 0.18,2.44 -14.63,17.34 -36.12,26.57 -2.85,1.23 -6.59,0.27 -0.66,-0.17 -1.22,-0.56 -2.78,-1.93 0.1,-3.71 c 5.74,-3.54 11.89,-6.53 17.61,-10.55 z"],["","m 857.95,703.24 c -4.4,13.3 -9.63,25.8 -16.79,37.33 q -1.72,2.78 -4.23,4.64 a 1.09,1.09 0 0 1 -1.74,-0.77 c -1.48,-16.04 8.92,-33.06 16.88,-46.35 q 0.57,-0.95 1.66,-0.8 c 2.95,0.39 5.23,2.88 4.22,5.95 z"],["","m 875.79,722.55 c -4.07,11.58 -8.41,22.82 -15.01,33 q -1.32,2.03 -3.6,3.48 -0.5,0.32 -0.97,-0.05 c -2.61,-2.08 -1.53,-6.69 -0.45,-9.36 q 5.27,-13.01 10.45,-25.43 1.81,-4.36 4.29,-8.03 0.62,-0.92 1.74,-0.88 c 4.7,0.15 4.82,3.66 3.55,7.27 z"],["","m 887.56,727.64 q -3.99,9.72 -9.96,19.13 -0.8,1.27 -2.1,1.97 a 0.74,0.74 0 0 1 -1.08,-0.76 q 1.91,-12.47 8.14,-23.5 2.02,-3.58 4.82,-5.9 a 0.94,0.94 0 0 1 1.47,0.36 c 1.15,2.7 -0.24,6.15 -1.29,8.7 z"],["","m 902.05,654.63 c 1.72,20.81 -0.74,43.2 -13.83,59.63 -1.5,1.87 -3.8,1.35 -5.78,0.55 q -7.06,-2.82 -10.22,-9.71 c -0.79,-1.73 -2.34,-3.24 -3.92,-4.25 q -5.99,-3.87 -10.35,-8.32 a 2.19,2.18 28.4 0 1 -0.59,-1.97 q 1.69,-8.62 7.46,-16.29 7.41,-9.85 18.48,-23.61 0.37,-0.46 0.96,-0.45 8.59,0.19 16.75,3.06 a 1.58,1.57 -82.5 0 1 1.04,1.36 z"],["","m 1390.47,703.5 c -7.03,-15.23 -8.6,-32.38 -6.98,-49.44 a 0.84,0.84 0 0 1 0.55,-0.71 q 8.24,-2.9 16.94,-3.13 a 1.84,1.82 -19.6 0 1 1.51,0.71 q 7.66,9.84 15.58,19.76 7.56,9.46 9.92,18.85 c 0.44,1.72 -0.22,3.09 -1.51,4.23 q -4.73,4.18 -10.02,7.65 -2.13,1.39 -3.17,3.63 c -2.09,4.49 -5.23,7.65 -10.01,9.66 q -2.32,0.97 -4.45,0.69 -0.49,-0.06 -0.83,-0.42 -4.41,-4.73 -7.53,-11.48 z"],["","m 1434.6,668.37 q 8.2,5.82 20.84,12.66 3.02,1.63 0.3,3.74 -0.49,0.38 -1.08,0.56 -3.68,1.1 -6.72,-0.17 -21.61,-9.06 -36.36,-26.82 -0.91,-1.09 0.16,-2.02 c 2.56,-2.23 4.17,-1.59 6.69,0.28 q 8.2,6.11 16.17,11.77 z"],["","m 1440.18,733.51 c -5.02,-9.9 -10.12,-20.82 -13.01,-31.69 q -0.15,-0.58 0.1,-1.13 1.52,-3.24 4.84,-3.48 0.7,-0.05 1.06,0.55 c 8.34,13.8 18.29,30.28 17.05,46.84 a 0.97,0.97 0 0 1 -1.49,0.74 c -3.56,-2.27 -6.64,-8.06 -8.55,-11.83 z"],["","m 1431.61,747.81 q -8.05,-18.9 -13.4,-35.42 -0.77,-2.34 0.9,-4.93 0.26,-0.41 0.73,-0.64 3.35,-1.63 4.67,0.91 3.49,6.76 6.36,13.86 6.23,15.39 12.52,32.24 c 1.04,2.81 0.09,4.43 -2.57,5.47 q -3.87,1.52 -5.42,-2.33 -1.86,-4.6 -3.79,-9.16 z"],["","m 1409.03,720.33 c -1.15,-3.85 4.48,-7.35 6.5,-3.44 1.02,1.99 2.25,3.91 3.11,5.95 q 5.89,13.98 11.33,27.6 1.3,3.26 0.57,7.15 a 1.77,1.77 0 0 1 -2.76,1.12 c -3.33,-2.36 -6.22,-7.81 -8.08,-11.63 -4.21,-8.63 -7.92,-17.55 -10.67,-26.75 z"],["","m 1407.92,746.8 c -4.19,-6.47 -7.65,-13.37 -10.63,-20.61 q -1.4,-3.4 -0.83,-7.06 a 0.95,0.94 -66.3 0 1 1.52,-0.6 q 2.67,2.14 4.37,5.02 6.61,11.16 8.73,24.5 a 0.6,0.6 0 0 1 -0.81,0.65 q -1.51,-0.6 -2.35,-1.9 z"],["","m 1079.17,1372.43 q 2.14,-5.13 4.33,-10.15 0.64,-1.46 0.77,0.13 0.19,2.38 0.04,5.19 -0.48,8.92 -1.17,17.73 c -0.55,6.98 -0.51,14.62 0.97,21.25 q 0.81,3.6 3.17,7.55 2.42,4.04 6.98,2.53 2.09,-0.69 2.69,-2.94 c 5.05,-18.81 8.53,-32.57 10.08,-47.69 q 0.17,-1.71 0.65,-0.06 c 4.88,16.71 7.77,34.11 9.71,51.52 a 2.81,2.81 0 0 1 -0.55,2.02 c -5.24,7.01 -14.76,8.75 -23.07,8.71 -8.31,-0.03 -16.89,-1.11 -24.67,-3.97 -3.23,-1.19 -5.27,-5.26 -4.38,-8.25 4.42,-14.8 8.65,-29.67 14.45,-43.57 z"],["","m 1206.8,1373.7 q 8.72,22.21 13.81,42.33 0.94,3.7 -1.71,6.53 -1.44,1.54 -5.28,2.63 -14.71,4.18 -29.01,2.49 -9.46,-1.11 -14.96,-6.81 -1.68,-1.75 -1.46,-3.83 2.75,-26.35 9.42,-50.74 0.68,-2.5 0.89,0.09 0.63,7.86 2.59,16.87 2.96,13.59 7.32,30.23 0.79,2.98 3.86,3.47 3.52,0.56 5.1,-1.58 c 2.84,-3.86 4.42,-8.89 4.83,-13.69 0.96,-11.15 -0.35,-22.32 -1,-33 q -0.2,-3.25 0.17,-6.56 0.09,-0.79 0.42,-0.07 2.74,5.83 5.01,11.64 z"],["neck","m 1133.1,222 -1.89,61.8 q -0.02,0.66 -0.62,0.4 -22.28,-9.35 -45.91,-9.91 a 0.77,0.77 0 0 1 -0.6,-1.22 q 1.38,-1.89 3.31,-2.48 c 6.78,-2.07 12.31,-3.9 18.36,-8.33 q 5.08,-3.71 7.66,-8.78 c 5.15,-10.11 6.3,-21.91 7.11,-32.95 q 0.13,-0.57 0.58,-0.77 0.31,-0.14 0.85,0.03 5.39,1.69 11.15,2.21 z"],["neck","m 1164.71,218.73 c 1.42,12.25 1.86,24.62 7.81,35.59 3.46,6.38 11.4,11.41 17.38,13.62 q 4.31,1.6 8.68,2.96 1.85,0.58 2.75,2.35 a 0.65,0.65 0 0 1 -0.56,0.94 q -23.87,0.79 -45.98,10.03 a 0.34,0.34 0 0 1 -0.47,-0.3 l -1.94,-62.68 q 6.46,-1.55 10.86,-2.97 0.95,-0.3 1.47,0.46 z"],["adductors","m 1105.13,759.58 c 5.8,-4.09 12.22,-8.33 18.77,-11.59 a 0.54,0.54 0 0 1 0.76,0.34 q 6.8,24.08 7.01,48.83 0.14,15.6 -0.3,31.35 -0.18,6.57 -1.58,13.23 -3.79,18 -7.08,34.37 -5.52,27.39 -7.25,53.63 -0.01,0.2 -0.21,0.19 h -0.01 q -0.21,0 -0.21,-0.21 0.06,-11.05 -1.13,-21.98 -3.47,-31.95 -10.99,-67.96 c -3.17,-15.15 -5.96,-29.39 -7.82,-44.53 q -1.41,-11.59 -0.64,-23.56 c 0.24,-3.74 7.85,-10.11 10.68,-12.11 z"],["adductors","m 1103.25,880.79 q 0.13,-2.03 0.52,-4.03 0.12,-0.59 0.23,0 6.54,34.5 9.4,71 1.16,14.9 0.83,30.46 c -0.35,16.42 -2.06,31.59 -8.52,45.43 q -0.65,1.38 -0.93,-0.12 -1.07,-5.81 -1.74,-12.63 c -4.13,-42 -2.61,-84.7 0.21,-130.11 z"],["adductors","m 1170.31,929.79 q -0.01,0.14 -0.14,0.14 h -0.01 q -0.15,0 -0.16,-0.15 c -1.65,-27.23 -6.7,-52.91 -12.71,-80.29 q -1.04,-4.77 -2.03,-9.9 -0.97,-5.04 -1.11,-10.04 -0.71,-25 0,-41.29 0.88,-20.1 6.78,-40.2 a 0.39,0.39 0 0 1 0.58,-0.23 c 9.66,5.72 22.47,11.93 28.7,21.66 q 0.95,1.49 1.03,4.47 c 0.23,9.46 -0.26,19.48 -1.78,29.2 q -3.09,19.91 -8.67,45.97 -4.33,20.25 -8.36,50.7 c -1.32,9.97 -1.83,19.78 -2.12,29.96 z"],["adductors","m 1182.66,888.38 c 3.02,46.17 3.96,90.2 -1.62,134.34 q -0.38,3.02 -1.62,0.24 -5.13,-11.5 -6.75,-24.8 -2.53,-20.86 -1.07,-43.33 2.55,-39.34 9.73,-77.33 0.48,-2.54 0.64,0.04 0.36,5.65 0.69,10.84 z"],["traps_up","m 1135.46,406.92 c -18.92,-8.6 -32.13,-23.67 -41.02,-42.55 q -5.92,-12.58 -12.01,-29.57 c -8.17,-22.8 -18.79,-46.58 -45.58,-51.11 q -2.73,-0.46 -0.13,-1.41 4.88,-1.81 11.29,-2.14 31.93,-1.68 62.2,8.18 c 8.7,2.84 17.39,6.76 24.41,12.87 q 2.26,1.96 2.37,4.56 c 1.34,31.32 1.02,63.51 1.17,95.68 q 0.01,2.48 -0.9,4.77 -0.52,1.31 -1.8,0.72 z",[1033.5,277.9,106.7,40.2]],["traps_mid","m 1135.46,406.92 c -18.92,-8.6 -32.13,-23.67 -41.02,-42.55 q -5.92,-12.58 -12.01,-29.57 c -8.17,-22.8 -18.79,-46.58 -45.58,-51.11 q -2.73,-0.46 -0.13,-1.41 4.88,-1.81 11.29,-2.14 31.93,-1.68 62.2,8.18 c 8.7,2.84 17.39,6.76 24.41,12.87 q 2.26,1.96 2.37,4.56 c 1.34,31.32 1.02,63.51 1.17,95.68 q 0.01,2.48 -0.9,4.77 -0.52,1.31 -1.8,0.72 z",[1033.5,318.1,106.7,44.5]],["traps_low","m 1135.46,406.92 c -18.92,-8.6 -32.13,-23.67 -41.02,-42.55 q -5.92,-12.58 -12.01,-29.57 c -8.17,-22.8 -18.79,-46.58 -45.58,-51.11 q -2.73,-0.46 -0.13,-1.41 4.88,-1.81 11.29,-2.14 31.93,-1.68 62.2,8.18 c 8.7,2.84 17.39,6.76 24.41,12.87 q 2.26,1.96 2.37,4.56 c 1.34,31.32 1.02,63.51 1.17,95.68 q 0.01,2.48 -0.9,4.77 -0.52,1.31 -1.8,0.72 z",[1033.5,362.6,106.7,46.5]],["traps_up","m 1207.43,323.66 c -6.47,16.09 -12.05,33.31 -20.26,48.12 q -13.47,24.27 -37.07,35.13 a 1.54,1.53 -20.3 0 1 -2.12,-0.97 q -0.48,-1.66 -0.5,-3.37 -0.3,-43.8 0.71,-95.35 c 0.05,-2.69 0.7,-4.25 2.8,-6.09 q 6.04,-5.32 13.64,-8.64 c 21.78,-9.51 47.77,-13.62 71.23,-12.54 4.41,0.2 9.17,0.92 13.49,2.46 q 1.76,0.62 -0.05,1.06 c -2.97,0.73 -5.89,1.25 -8.8,2.31 -17.14,6.22 -26.43,21.36 -33.07,37.88 z",[1145.4,277.8,106.8,40.2]],["traps_mid","m 1207.43,323.66 c -6.47,16.09 -12.05,33.31 -20.26,48.12 q -13.47,24.27 -37.07,35.13 a 1.54,1.53 -20.3 0 1 -2.12,-0.97 q -0.48,-1.66 -0.5,-3.37 -0.3,-43.8 0.71,-95.35 c 0.05,-2.69 0.7,-4.25 2.8,-6.09 q 6.04,-5.32 13.64,-8.64 c 21.78,-9.51 47.77,-13.62 71.23,-12.54 4.41,0.2 9.17,0.92 13.49,2.46 q 1.76,0.62 -0.05,1.06 c -2.97,0.73 -5.89,1.25 -8.8,2.31 -17.14,6.22 -26.43,21.36 -33.07,37.88 z",[1145.4,318.0,106.8,44.5]],["traps_low","m 1207.43,323.66 c -6.47,16.09 -12.05,33.31 -20.26,48.12 q -13.47,24.27 -37.07,35.13 a 1.54,1.53 -20.3 0 1 -2.12,-0.97 q -0.48,-1.66 -0.5,-3.37 -0.3,-43.8 0.71,-95.35 c 0.05,-2.69 0.7,-4.25 2.8,-6.09 q 6.04,-5.32 13.64,-8.64 c 21.78,-9.51 47.77,-13.62 71.23,-12.54 4.41,0.2 9.17,0.92 13.49,2.46 q 1.76,0.62 -0.05,1.06 c -2.97,0.73 -5.89,1.25 -8.8,2.31 -17.14,6.22 -26.43,21.36 -33.07,37.88 z",[1145.4,362.5,106.8,46.5]],["delt_rear","m 1015.26,291.32 c 13.82,-8.28 31.54,1.05 42.43,10.31 a 0.79,0.78 46.2 0 1 -0.02,1.22 c -24.49,19.25 -48.03,41.91 -64.52,68.41 q -0.81,1.29 -0.91,-0.22 c -0.55,-8.02 -1.66,-16.16 -1.47,-24.04 q 0.34,-14.94 4.17,-28.72 4.91,-17.72 20.32,-26.96 z"],["delt_rear","m 1269.98,290.8 c 13.79,8.38 20.48,19.55 22.26,34.89 1.11,9.5 1.29,18.77 0.46,28.54 q -0.73,8.56 -1.29,17.08 -0.08,1.29 -0.8,0.22 c -16.86,-25.21 -37.38,-47.58 -59.38,-68.88 q -0.46,-0.45 0,-0.88 c 9.46,-8.91 18.65,-15.05 32.34,-13.43 2.34,0.28 4.42,1.25 6.41,2.46 z"],["rotator","m 1076.09,338.19 q 6.08,14 8.04,30.55 0.06,0.58 -0.52,0.57 -11.77,-0.05 -23.32,-2.12 -15.59,-2.79 -31.04,-5.99 a 1.37,1.36 12.9 0 1 -1.05,-1.66 c 4.67,-18.66 16.53,-35.54 33.45,-45.02 a 0.84,0.83 59.5 0 1 1.11,0.29 c 4.8,7.66 9.75,15.13 13.33,23.38 z"],["lats","m 1136.59,472.49 c -4.61,16.03 -15.02,30.53 -26.92,42.6 q -13.41,13.6 -29.37,25.62 -0.65,0.5 -0.73,-0.32 -5.92,-63.46 -22.92,-123.09 -4.96,-17.4 -9.99,-34.68 a 0.7,0.7 0 0 1 0.74,-0.89 q 8.92,0.83 16.32,1.52 10.81,1.01 19.97,-4.41 0.54,-0.32 1,0.1 1.78,1.59 3.48,3.41 22.52,24.07 30.7,32.06 7.98,7.79 16.19,14.02 0.79,0.6 1.05,1.52 6.33,22.2 0.48,42.54 z"],["rotator","m 1208.41,340.35 c 3.56,-8.92 9.08,-17.44 14.24,-25.41 a 0.92,0.91 29.5 0 1 1.18,-0.32 c 16.77,8.66 28.69,26.73 33.4,44.65 q 0.44,1.67 -1.25,2 c -18.03,3.6 -36.04,7.81 -54.02,8.1 q -0.68,0.01 -0.6,-0.67 1.86,-15.33 7.05,-28.35 z"],["lats","m 1238.86,382.59 c -6.36,21.96 -12.97,44.37 -18.07,65.96 q -10.8,45.75 -14.79,91.85 a 0.46,0.46 0 0 1 -0.74,0.33 Q 1184.28,525.02 1169.34,508 c -8.23,-9.38 -15.46,-20.54 -19.54,-32.61 q -6.78,-20.06 -1.17,-43.01 c 0.49,-1.99 0.83,-3.24 2.53,-4.57 17.75,-13.89 33.26,-32.01 49.33,-48.67 q 0.64,-0.67 1.43,-0.19 9.01,5.38 20.51,4.24 7.75,-0.76 15.78,-1.39 a 0.62,0.62 0 0 1 0.65,0.79 z"],["triceps_lat","m 976.72,479.34 q -0.46,-17.73 -0.59,-32.11 c -0.22,-24.28 5.62,-47.43 19.17,-67.7 q 0.38,-0.55 0.24,0.1 -9.84,49.08 -17.78,99.12 a 0.83,0.82 -4 0 1 -0.58,0.66 l -0.25,0.08 q -0.21,0.06 -0.21,-0.15 z"],["triceps_lat","m 990.45,481.03 c -2.39,-3.13 -3.03,-8.64 -3.15,-12.61 q -0.81,-26.18 5.96,-50.71 a 0.37,0.37 0 0 1 0.61,-0.17 q 0.16,0.15 0.19,0.37 c 2.18,16.06 4.1,31.34 3.14,46.56 -0.33,5.2 -1.01,12.19 -4.17,16.53 a 1.61,1.61 0 0 1 -2.58,0.03 z"],["triceps_long","m 1028.38,422.24 c 0.27,25.48 -7.52,49.09 -23.37,68.41 q -1.16,1.41 -0.93,-0.4 0.44,-3.53 0.41,-7.83 -0.06,-10.3 -1.3,-22.14 -2.2,-20.98 -3.39,-41.99 -0.61,-10.99 0.7,-23.78 c 1.65,-15.98 6.95,-30.6 19.9,-39.63 a 0.42,0.41 73.8 0 1 0.65,0.36 q -0.32,8.22 1.06,16.55 c 2.81,16.86 6.09,33.63 6.27,50.45 z"],["triceps_long","m 1281,491.32 c -15.93,-19.27 -23.98,-42.53 -23.89,-67.9 q 0.04,-11.8 1.5,-21.9 2.13,-14.76 4.78,-30.03 1.39,-8.03 1.05,-16.2 a 0.44,0.44 0 0 1 0.7,-0.38 c 15.59,11.17 19.78,29.71 20.57,48.58 q 0.43,10.46 -0.35,21.17 -1.37,18.51 -3.48,40.31 -1.27,13.12 -0.53,26.21 0.03,0.6 -0.35,0.14 z"],["triceps_lat","m 1290.47,379.83 c 11.24,17.52 17.33,36.08 18.47,57.41 0.75,14.09 0.07,27.95 0.05,41.97 a 0.28,0.28 0 0 1 -0.41,0.24 l -0.26,-0.14 q -0.65,-0.34 -0.76,-1.06 -7.8,-49.99 -17.59,-98.21 -0.29,-1.43 0.5,-0.21 z"],["triceps_lat","m 1291.39,418.15 q 0.03,-0.24 0.18,-0.46 0.48,-0.71 0.7,0.12 6.89,26.33 5.89,50.76 c -0.16,3.99 -0.69,8.84 -2.91,12.24 a 1.69,1.68 -51.8 0 1 -2.56,0.31 c -2.76,-2.6 -3.77,-9.43 -4.13,-13.42 -1.44,-16.19 0.36,-32.39 2.83,-49.55 z"],["forearm_e","m 930.6,575.85 q 12.51,-34.52 28.14,-65.44 0.43,-0.86 0.47,0.1 c 0.49,12.97 -1.54,25.43 -3.91,38.74 -2.51,14.09 -8.58,26.84 -13.42,40.42 q -1.72,4.85 -6.72,12.65 -6.65,10.39 -13.96,19.24 -0.97,1.19 -0.94,-0.34 0.15,-6.74 1.54,-13.78 3.2,-16.15 8.8,-31.59 z"],["forearm_e","m 941.59,538.06 c -10.38,28.73 -19.89,57.37 -27.03,86.93 q -2.23,9.27 -3.43,18.85 -0.08,0.65 -0.71,0.78 -2.96,0.63 -5.97,-0.23 c -6.64,-1.91 -6.12,-8.24 -4.18,-13.33 q 16.12,-42.22 33.46,-84.93 5.37,-13.2 12.03,-26.13 2.79,-5.42 6.2,-10.06 1.45,-1.95 0.5,0.29 -5.71,13.57 -10.87,27.83 z"],["forearm_e","m 975.21,499.01 c 1.84,-4.34 5.3,-10.94 10.55,-11.69 3.15,-0.45 8.93,-1.45 11.43,0.58 q 3.23,2.63 1.33,6.34 -3.58,7.04 -8.39,12.41 -7.93,8.86 -17.96,19.2 a 0.33,0.32 -34.8 0 1 -0.53,-0.09 q -1.15,-2.76 -1.06,-6.04 0.31,-10.51 4.63,-20.71 z"],["forearm_e","m 999.09,525.32 q -17.79,35.36 -41.48,67.79 c -7.52,10.28 -15.96,20.81 -26,28.74 a 0.38,0.38 0 0 1 -0.53,-0.06 q -0.12,-0.14 -0.06,-0.3 11.88,-29.53 23.3,-54.73 6.13,-13.51 13.08,-26.59 3.39,-6.37 7.64,-12.19 c 1.13,-1.54 2.35,-1.94 4.17,-1.93 q 4.02,0.02 8.07,0.22 c 3.63,0.18 9.88,-4.42 13.11,-6.8 0.2,-0.14 0.64,-0.23 0.88,-0.2 a 0.39,0.39 0 0 1 0.32,0.53 q -1.15,2.82 -2.5,5.52 z"],["forearm_e","m 1287.36,495.1 q -0.66,-1.22 -1,-2.61 c -0.91,-3.66 3.19,-5.9 6.21,-5.78 q 4.25,0.16 7.87,0.8 c 8.25,1.44 13.07,19.85 14.04,26.73 q 0.78,5.48 -0.26,11.26 a 0.58,0.57 -61.9 0 1 -0.98,0.3 q -8.13,-8.44 -16.02,-16.95 -5.71,-6.16 -9.86,-13.75 z"],["forearm_e","m 1374.91,644.61 a 0.63,0.62 -88.1 0 1 -0.49,-0.53 q -1.21,-9.55 -3.48,-19.07 c -6.9,-28.95 -17.02,-59.28 -27.49,-88.05 q -4.81,-13.23 -10.53,-26.85 -0.87,-2.08 0.48,-0.27 2.91,3.89 5.26,8.23 6.11,11.31 10.9,22.92 19.34,46.92 36.37,92.34 1.24,3.29 0.04,6.8 c -1.45,4.24 -7.09,5.35 -11.06,4.48 z"],["forearm_e","m 1326.82,510.35 c 12.89,26.28 24.62,53.47 32.98,80.83 q 4.59,15.02 5.5,30.08 0.09,1.54 -0.91,0.36 -9.8,-11.56 -17.28,-24.72 -2.96,-5.2 -5.36,-12.12 -2.76,-7.98 -6.01,-15.96 c -4.29,-10.55 -5.9,-21.36 -7.75,-32.59 q -2.18,-13.15 -1.71,-25.77 0.04,-1.12 0.54,-0.11 z"],["forearm_e","m 1354.08,620.73 q 0.96,2.42 -1,0.71 -9.65,-8.41 -17.52,-18.38 -24.99,-31.7 -45.4,-70.39 -3.25,-6.15 -6.17,-12.68 -0.09,-0.2 -0.03,-0.4 a 0.51,0.51 0 0 1 0.78,-0.29 c 4.23,2.88 9.9,7.54 15.41,6.95 q 3.07,-0.34 6.17,-0.24 c 1.9,0.05 3.28,0.57 4.42,2.2 7.5,10.74 13.36,23.21 18.79,35.06 q 12.91,28.18 24.55,57.46 z"],["obliques","m 1068.62,544.21 c 7.96,11.18 10.18,25.23 10.98,38.79 a 1.16,1.16 0 0 1 -0.56,1.06 l -18.13,10.62 a 0.4,0.39 -13.5 0 1 -0.6,-0.36 q 1.04,-16.62 2.69,-32.09 0.79,-7.45 2.8,-14.26 0.6,-2.03 1.74,-3.74 a 0.66,0.65 -45.9 0 1 1.08,-0.02 z"],["erectors","m 1133.23,596.5 c -0.34,6.54 -1.25,13 -1.82,19.57 q -0.07,0.85 -0.6,0.17 -3.62,-4.73 -6.59,-7.98 -9.72,-10.63 -18.63,-20.4 -12.89,-14.11 -23.33,-31.15 a 0.57,0.57 0 0 1 0.2,-0.78 q 7.87,-4.59 14.81,-11.15 c 12.33,-11.64 23.63,-24.56 35.33,-36.99 q 0.87,-0.93 0.88,0.34 c 0.19,29.32 1.27,58.9 -0.25,88.37 z"],["erectors","m 1199.62,562.36 c -10.91,16.62 -23.7,30.13 -37.46,44.84 q -3.74,4 -7.34,8.9 -0.68,0.93 -0.82,-0.22 c -1.8,-15.45 -2.6,-31.26 -2.53,-47.01 q 0.14,-30.97 0.58,-60.87 0.02,-1.16 0.8,-0.31 13.63,14.85 25.73,27.71 7.18,7.63 15.56,14.48 4.25,3.47 8.77,5.95 0.51,0.27 0.23,0.78 -1.61,2.85 -3.52,5.75 z"],["obliques","m 1205.91,583.12 c 0.67,-13.86 3,-27.66 11.11,-39.08 a 0.57,0.57 0 0 1 0.96,0.06 q 1.93,3.49 2.75,7.64 c 2.78,13.99 3.44,28.55 4.52,42.69 a 0.37,0.36 13.1 0 1 -0.55,0.34 l -18.27,-10.7 a 1.05,1.04 16.6 0 1 -0.52,-0.95 z"],["glute_med","m 1031.34,630.56 q 8.17,-17.96 22.15,-29.52 0.57,-0.47 1.35,-0.78 c 0.63,-0.25 1.17,-0.54 1.88,-0.51 14.27,0.79 25.72,4.26 35.26,15.37 q 6.45,7.51 12.43,13.9 a 0.36,0.36 0 0 1 -0.21,0.6 c -34.24,5.14 -63.6,20.7 -83.41,49.12 q -0.77,1.1 -0.69,-0.24 1.54,-26.6 11.24,-47.94 z"],["glute_max","m 1092.12,758.09 q -11.32,3.91 -20.99,7.71 c -12.16,4.78 -21.24,13.16 -25.53,25.74 a 0.48,0.48 0 0 1 -0.84,0.14 c -13.74,-17.9 -25.37,-38.01 -28.48,-60.45 -4.82,-34.78 16.06,-62.1 45.13,-78.08 q 32.39,-17.79 71.37,-20.24 0.77,-0.05 0.81,0.72 0.34,5.98 0.51,12.21 0.73,27.38 0.54,74.62 0,0.87 -0.42,1.68 -13.36,26.01 -42.1,35.95 z"],["glute_max","m 1186.16,755.14 q -22.34,-9.6 -34.37,-32.01 -0.93,-1.73 -0.95,-3.5 -0.44,-43.95 0.95,-86.05 a 0.58,0.58 0 0 1 0.61,-0.56 q 41.96,2.14 76.79,23.16 c 13.08,7.9 25.57,19.74 32.87,33.53 18.71,35.37 0.74,73.49 -21.32,101.95 a 0.51,0.51 0 0 1 -0.88,-0.15 c -5.18,-15.06 -16.82,-23.21 -31.43,-28.03 q -12.38,-4.09 -22.27,-8.34 z"],["glute_med","m 1264.84,679.01 c -19.47,-28.27 -49.51,-44.62 -83.31,-49.28 a 0.48,0.48 0 0 1 -0.29,-0.79 q 6.39,-7.08 11.97,-13.48 c 9.56,-10.98 20.54,-14.92 34.76,-15.73 q 2.05,-0.11 3.56,1.07 c 22.85,17.9 32.44,49.93 33.85,78.03 q 0.06,1.04 -0.54,0.18 z"],["biceps_fem","m 1016.46,760.39 c 9.44,12.24 16.13,25.63 21.41,40.04 q 0.82,2.23 0.84,4.98 0.07,11.27 -2.12,20.02 -2.75,11.03 -6.86,22.65 -0.52,1.46 -0.85,-0.05 -5.74,-25.82 -9.75,-52.59 -2.71,-18.1 -3.52,-34.73 -0.08,-1.52 0.85,-0.32 z"],["semitend","m 1070.52,797.23 c -11.68,27.55 -15.75,60.62 -14.27,91.04 q 0.39,8.01 2.12,18.82 4.13,25.86 6.66,45.29 c 2.03,15.61 1.65,31.91 -2.1,47.3 q -0.46,1.88 -0.63,-0.05 -1.63,-18.54 -5.82,-37.03 c -4.65,-20.57 -11.75,-43.58 -16.62,-63.37 -3.73,-15.15 -6.46,-30.31 -6.22,-45.8 q 0.49,-31.41 19.87,-55.13 c 2.88,-3.51 6.39,-5.98 9.88,-8.87 q 4.53,-3.74 10.3,-2.59 a 1.34,1.33 19.9 0 1 0.91,1.94 q -2.27,4.18 -4.08,8.45 z"],["semitend","m 1098.11,859.08 c 1.35,28.16 0.76,58.11 -0.79,88.31 q -0.29,5.81 -1.41,12.09 -3.22,18.13 0.59,38.78 0.25,1.36 -0.6,0.27 c -20.01,-25.52 -30.66,-57.27 -32.98,-89.64 -3.21,-44.66 6.94,-89.32 20.75,-132.24 q 0.55,-1.71 1.12,0 4.19,12.73 6.41,24.46 5.53,29.26 6.91,57.97 z"],["semitend","m 1219.83,958.26 c 1.6,-16.19 4.52,-34.12 7.27,-51.04 q 1.66,-10.21 2.07,-18.85 1.54,-32.19 -5.11,-62.59 -4.38,-20.02 -13.16,-37.05 -0.74,-1.43 0.83,-1.82 c 6.74,-1.68 10.82,2.92 15.54,6.72 q 2.63,2.11 4.95,4.97 22.46,27.73 19.33,65.93 c -1.28,15.6 -4.64,30.53 -8.67,45.57 q -4.34,16.19 -8.51,30.94 -8.04,28.43 -11.39,59.02 -0.17,1.55 -0.51,0.03 -4.7,-20.89 -2.64,-41.83 z"],["semitend","m 1222.33,911.18 c -2.52,31.89 -13.09,61.94 -32.73,87.27 q -0.72,0.94 -0.52,-0.23 2.27,-12.72 1.81,-27.27 -0.2,-6.27 -1.31,-11.44 -1.06,-4.94 -1.37,-9.68 -2.26,-34.73 -1.33,-78.46 0.82,-38.23 7.92,-73.18 2.24,-11.02 6.07,-21.84 0.39,-1.11 0.77,0.01 c 14.36,43.28 24.25,89.74 20.69,134.82 z"],["biceps_fem","m 1252.18,789.16 c 4.38,-10.33 10.1,-20.26 17.11,-29.06 q 0.66,-0.83 0.64,0.22 -0.05,2.47 -0.26,5.11 c -2.25,28.2 -7.17,55.27 -13.07,82.76 q -0.28,1.33 -0.76,0.06 -5.28,-13.81 -7.95,-27.73 c -1.27,-6.66 -2.21,-15.94 0.54,-22.48 q 1.91,-4.56 3.75,-8.88 z"],["gastro","m 1058.29,1085.75 c 6.08,-36.26 10.83,-64.98 13.27,-97.84 a 0.64,0.63 12.9 0 1 0.87,-0.54 c 4.34,1.73 9.74,5.17 11.34,9.62 q 0.48,1.32 0.33,3.57 c -2.18,33.02 -2.33,66.33 -2.21,98.92 q 0.04,10.61 0.89,19.22 2.51,25.4 2.71,52.08 c 0.09,12.28 -0.31,25.64 -3.38,37.51 q -0.44,1.7 -1.2,3.04 a 1.46,1.45 41.5 0 1 -2.43,0.15 c -11.56,-15.48 -22.57,-30.58 -27.04,-49.16 -1.94,-8.07 -1.22,-16.06 -0.32,-24.08 q 3.25,-29.05 7.17,-52.49 z"],["soleus","m 1065.65,1205.72 q 0.18,-0.49 0.65,-0.28 0.57,0.24 0.99,0.74 c 7.66,9.08 12.41,22.27 15.49,34.01 q 4.92,18.73 7.73,38.56 5.06,35.68 6.15,72.03 0.14,4.75 0.25,9.3 0.09,3.29 -3.11,2.5 -0.29,-0.07 -0.59,-0.13 -3.27,-0.66 -3.31,-4 c -0.46,-33.25 -5.05,-66.1 -13.91,-98.69 q -4.29,-15.78 -9.2,-30.12 c -2.89,-8.45 -4,-15.96 -1.14,-23.92 z"],["gastro","m 1092.9,1005.49 c 6.21,14.55 10.89,30.05 15.1,45.29 q 10.42,37.71 15.89,75.17 c 2.5,17.09 4.13,34.52 2.57,51.57 -0.69,7.55 -2.44,16.36 -7.25,22.3 a 0.72,0.71 31.3 0 1 -0.84,0.2 q -15.39,-6.63 -22.38,-22.48 -0.37,-0.84 -0.47,-1.77 -7.84,-73.34 -8.63,-146.47 -0.15,-13.23 1,-26.05 0.18,-2.03 0.73,-4.04 a 0.43,0.43 0 0 1 0.78,-0.13 q 2.25,3.5 3.5,6.41 z"],["soleus","m 1105.01,1296.15 c 0.31,-3.79 0.81,-7.66 0.78,-11.4 -0.13,-20.92 -0.61,-43.07 2,-63.38 0.83,-6.47 2.37,-14.24 6.84,-19.26 a 0.48,0.48 0 0 1 0.83,0.26 q 2,15.5 0.91,32.56 -1.2,18.89 -3.49,38.19 -1.15,9.79 -1.38,19.57 -0.5,21.82 -2.41,44.66 -0.8,9.48 -2.65,18.21 a 0.62,0.61 -66.5 0 1 -0.96,0.38 q -3.82,-2.71 -4.14,-6.62 -0.59,-7.27 0.39,-17.04 1.85,-18.46 3.28,-36.13 z"],["gastro","m 1195.51,999.93 q 1.11,-2 1.54,0.25 0.83,4.43 1.06,9.07 0.79,16.08 0.37,32.68 -1.79,71.08 -8.41,133.14 c -0.54,5.01 -5.87,11.84 -9.39,15.76 -3.68,4.08 -8.74,6.74 -13.52,9.33 q -0.36,0.2 -0.63,-0.11 c -4.85,-5.52 -6.81,-14.78 -7.44,-21.9 -1.74,-19.58 0.51,-41.13 3.73,-60.68 q 6.55,-39.63 18.22,-79.21 3.88,-13.17 8.74,-26 2.41,-6.37 5.73,-12.33 z"],["soleus","m 1170.98,1202.22 q 2.43,2.66 3.69,6.26 c 3.13,8.93 4.01,18.89 4.48,28.32 q 1.05,21.18 0.46,40.21 -0.29,9.19 0.45,16.73 1.84,18.75 3.59,37.51 0.69,7.41 0.77,15.52 0.06,5.8 -4.1,9 a 0.89,0.89 0 0 1 -1.42,-0.54 q -2.23,-11.91 -3.17,-25.71 -1.35,-19.53 -1.75,-36.62 -0.22,-9.41 -1.32,-18.68 -2.7,-22.94 -3.76,-42.69 -0.78,-14.6 1.04,-28.98 a 0.6,0.6 0 0 1 1.04,-0.33 z"],["soleus","m 1209.54,1220.37 q 3.46,-8.19 9.41,-14.95 a 0.5,0.49 56.8 0 1 0.84,0.18 q 1.93,5.91 1.63,12.13 -0.21,4.19 -2.73,11.81 -8.63,26.04 -13.9,49.21 -8.52,37.45 -9.27,80.13 -0.04,2.72 -2.68,3.4 -0.94,0.24 -1.91,0.38 -2.41,0.33 -2.37,-2.1 0.65,-35.68 4.84,-70.31 c 2.84,-23.48 7.15,-48.63 16.14,-69.88 z"],["gastro","m 1234.23,1161.52 c -4.22,19.14 -15.78,34.23 -26.98,49.71 a 1.72,1.72 0 0 1 -3.01,-0.42 q -1.93,-5.29 -2.63,-11.11 -1.51,-12.55 -1.6,-22.65 -0.27,-28.3 2.59,-57.1 0.96,-9.64 1.02,-20.11 0.27,-52.48 -2.22,-101.41 c -0.04,-0.76 0.35,-1.89 0.76,-2.54 q 3.68,-5.85 11.13,-8.53 0.53,-0.19 0.58,0.37 2.93,37.23 10.25,79.5 c 4.59,26.56 9.04,54.75 11.1,81.03 q 0.51,6.47 -0.99,13.26 z"]]};
/* ================= 2.7: anatomy map, muscle maps of exercises and workouts, smart search ================= */
/* Muscle outlines: react-native-body-highlighter, Copyright (c) 2022 ELABBASSI Hicham, MIT License.
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"),
   to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
   and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
   The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. Split into separate muscles for «Подход». */
EXL.forEach(e => { if (e.tech && !TECH[e.id]) TECH[e.id] = e.tech.split('|'); });
const EXMUS = Object.fromEntries(EXL.map(e => [e.id, musParse(e.mus)]));
const EXSYN = Object.fromEntries(EXL.map(e => [e.id, e.syn || '']));
function musOf(id) { if (EXMUS[id]) return EXMUS[id]; const e = exById(id); return musParse(MUS_DEF[e.muscle] || ''); }
const ANAT_VB = { mf:'0 0 724 1448', mb:'724 0 724 1448', ff:'-50 -40 734 1538', fb:'756 0 774 1448' };
let anatDefs = false;
function anatInject() {
  if (anatDefs || !document.body) return; anatDefs = true;
  let defs = '';
  for (const k of ['mf', 'mb', 'ff', 'fb']) ANAT[k].forEach((r, i) => {
    const id = `an-${k}-${i}`;
    if (r[2]) defs += `<clipPath id="${id}c"><rect x="${r[2][0]}" y="${r[2][1]}" width="${r[2][2]}" height="${r[2][3]}"/></clipPath>`;
    defs += `<path id="${id}" d="${r[1]}"${r[2] ? ` clip-path="url(#${id}c)"` : ''}/>`;
  });
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${defs}</defs></svg>`);
}
const bodySex = (p = S.profile) => (p && (p.sex || (typeof p.body === 'string' ? p.body : ''))) === 'f' ? 'f' : 'm';
/* cls(m) → css class of a muscle, tip(m) → text shown when a muscle is tapped */
function anatSVG(cls, tip, o = {}) {
  anatInject();
  const sx = o.sex || bodySex(), half = side => { const k = sx + side; return `<svg x="${side === 'f' ? 0 : 780}" y="0" width="760" height="1540" viewBox="${ANAT_VB[k]}">${ANAT[k].map((r, i) => r[0] ? `<use href="#an-${k}-${i}" class="am ${cls(r[0])}" data-act="musTap" data-t="${esc(tip ? tip(r[0]) : MUS[r[0]][0])}"/>` : `<use href="#an-${k}-${i}" class="an"/>`).join('')}</svg>`; };
  return `<svg class="anat${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 1540 1540" role="img" aria-label="${esc(o.label || 'Карта мышц')}">${half('f')}${half('b')}</svg>`;
}
const heatCls = v => v == null || v <= 0 ? 'h0' : v >= .75 ? 'h3' : v >= .45 ? 'h2' : 'h1';
function workoutMus(w) {
  const o = {};
  workSets(w, (e, s, x) => { if (e.muscle === 'stretch') return; const m = musOf(x.ex); for (const k in m) o[k] = (o[k] || 0) + m[k]; });
  const mx = Math.max(0, ...Object.values(o)); if (mx) for (const k in o) o[k] /= mx;
  return o;
}
function musListHTML(m, cut = .75) {
  const ent = Object.entries(m).sort((a, b) => b[1] - a[1]), main = ent.filter(([, v]) => v >= cut), help = ent.filter(([, v]) => v < cut && v > 0);
  return `${main.length ? `<p class="mus-l"><i class="h3"></i><b>Главные:</b> ${main.map(([k]) => MUS[k][0]).join(', ')}</p>` : ''}${help.length ? `<p class="mus-l"><i class="h1"></i><b>Помогают:</b> ${help.map(([k]) => MUS[k][0]).join(', ')}</p>` : ''}`;
}
function workoutMapHTML(w) {
  const m = workoutMus(w); if (!Object.keys(m).length) return '';
  return `<div class="sblock wmap"><b>Какие мышцы работали</b><div class="wmap-in">${anatSVG(k => heatCls(m[k]), k => `${MUS[k][0]}${m[k] ? ' · нагрузка ' + Math.round(m[k] * 100) + '%' : ' · не нагружалась'}`, { cls:'mid', label:'Мышцы этой тренировки' })}${musListHTML(m, .6)}</div></div>`;
}
/* recovery per real muscle; groups take their most tired muscle */
const RCACHE2 = { k:'', v:null };
function recoveryOf(list, now = Date.now()) {
  const key = (list[0] ? list[0].id + list[0].u : '') + list.length + '|' + Math.floor(now / 6e5);
  if (RCACHE2.k === key) return RCACHE2.v;
  const mus = {}; Object.keys(MUS).forEach(m => { mus[m] = { pct:100, left:0, last:null, days:null }; });
  for (const w of list) {
    const end = w.end || w.start, h = (now - end) / 3600e3; if (h < 0) continue;
    const load = {};
    workSets(w, (e, s, x) => { if (e.muscle === 'stretch') return; const m = musOf(x.ex); for (const k in m) load[k] = (load[k] || 0) + m[k]; });
    for (const m in load) {
      const r = mus[m]; if (!r || load[m] < .45) continue;
      if (r.last == null) { r.last = end; r.days = Math.floor(h / 24); }
      if (h > 120) continue;
      const big = MUS_BIG.has(m), k = w.feel === 4 ? 1.15 : w.feel === 1 ? .85 : 1, need = ((big ? 24 : 18) + Math.min(big ? 48 : 36, load[m] * (big ? 3.5 : 3))) * k;
      const pct = Math.max(0, Math.min(100, h / need * 100));
      if (pct < r.pct) Object.assign(r, { pct, left:Math.max(0, need - h) });
    }
    if (h > 240) break;
  }
  const out = { _mus:mus };
  MAIN_M.forEach(g => {
    const ms = Object.keys(MUS).filter(m => MUS[m][1] === g && mus[m].last != null);
    if (!ms.length) { out[g] = { pct:100, left:0, last:null, days:null }; return; }
    const worst = ms.reduce((a, b) => mus[b].pct < mus[a].pct ? b : a), lastM = ms.reduce((a, b) => mus[b].last > mus[a].last ? b : a);
    out[g] = { pct:mus[worst].pct, left:mus[worst].left, last:mus[lastM].last, days:mus[lastM].days, worst };
  });
  RCACHE2.k = key; RCACHE2.v = out; return out;
}
function bodySVG(r, cls = '') {
  const M = r._mus || {};
  return anatSVG(m => 'rg-' + recState(M[m] || { last:null }), m => { const x = M[m]; if (!x || x.last == null) return `${MUS[m][0]} · давно не тренировали`; return `${MUS[m][0]} · ${x.pct >= 100 ? 'готова' : Math.round(x.pct) + '%, готова через ' + hoursTxt(x.left)}`; }, { cls:'rec-anat' + (cls ? ' ' + cls : ''), label:'Карта восстановления мышц' });
}
/* lagging real muscles over four weeks */
function lagMuscles() {
  const from = Date.now() - 28 * DAY, o = {};
  S.workouts.forEach(w => { if (w.start < from) return; workSets(w, (e, s, x) => { if (e.muscle === 'stretch') return; const m = musOf(x.ex); for (const k in m) o[k] = (o[k] || 0) + m[k]; }); });
  if (!Object.keys(o).length) return [];
  const key = ['delt_side', 'delt_rear', 'traps_mid', 'lats', 'pec', 'biceps', 'triceps_long', 'glute_max', 'glute_med', 'biceps_fem', 'rect_fem', 'abs_up', 'obliques', 'gastro'];
  return key.map(m => [m, (o[m] || 0) / 4]).filter(([, v]) => v < 3).sort((a, b) => a[1] - b[1]).slice(0, 5);
}
/* search: words, word stems, slang; ё = е */
const SLANG = { 'бицух':'бицепс', 'трицух':'трицепс', 'турник':'подтягив', 'пресак':'пресс', 'попа':'ягодиц', 'попу':'ягодиц', 'жопа':'ягодиц', 'икры':'икронож', 'плечи':'дельт', 'спина':'широчайш', 'грудак':'груд', 'ноги':'бедр', 'квадр':'квадрицепс', 'кор':'пресс', 'кардио':'кардио', 'растяж':'растяжк' };
function exParts(e) {
  const m = musOf(e.id);
  return { name:normQ(e.name), syn:normQ(EXSYN[e.id] || ''), grp:normQ((MUSCLES[e.muscle] || '') + ' ' + (EQUIP[e.equip] || '')), main:normQ(Object.keys(m).filter(k => m[k] >= .75).map(k => MUS[k][0]).join(' ')) };
}
/* every word must be found; the score ranks name hits above synonyms, group/equipment and main muscles */
function exScore(e, words) {
  const P = exParts(e); let sc = 0;
  const weigh = t => { const st = t.length >= 5 ? t.slice(0, t.length >= 7 ? -2 : -1) : t, hit = h => h.includes(t) || (st !== t && h.includes(st)); return hit(P.name) ? 3 : hit(P.syn) ? 2 : hit(P.grp) ? 1.5 : hit(P.main) ? 1 : 0; };
  for (const t0 of words) {
    const sl = SLANG[t0] || (Object.entries(SLANG).find(([k]) => t0.startsWith(k)) || [])[1];
    const w = weigh(t0) || (sl ? weigh(sl) * .5 : 0); // the word itself first, slang translation counts half
    if (!w) return 0; sc += w;
  }
  return sc;
}
const lastUse = (() => { let k = '', v = {}; return () => { const kk = S.workouts.length + '|' + (S.workouts[0] ? S.workouts[0].id : ''); if (kk !== k) { k = kk; v = {}; S.workouts.forEach(w => (w.exercises || []).forEach(x => { if (!v[x.ex] || v[x.ex] < w.start) v[x.ex] = w.start; })); } return v; }; })();
function pickList(sh) {
  const q = normQ(sh.q).trim(), words = q.split(/\s+/).filter(Boolean), lu = lastUse();
  const sc = {}, list = allExercises().filter(e => (sh.m === 'all' || e.muscle === sh.m) && (!sh.e || sh.e === 'all' || e.equip === sh.e) && (!words.length || (sc[e.id] = exScore(e, words)) > 0))
    .sort((a, b) => (sc[b.id] || 0) - (sc[a.id] || 0) || (lu[b.id] || 0) - (lu[a.id] || 0) || (D.usage[b.id] || 0) - (D.usage[a.id] || 0) || a.name.localeCompare(b.name, 'ru'));
  const recentN = !words.length ? list.filter(e => lu[e.id]).length : 0;
  const row = e => { const on = sh.sel.includes(e.id), u = D.usage[e.id] || 0, m = Object.entries(musOf(e.id)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => MUS[k][0]); return `<div class="pick-w" data-key="pk-${esc(e.id)}"><button class="pick-row${on ? ' on' : ''}" data-act="pickToggle" data-id="${esc(e.id)}" aria-pressed="${on}"><span class="pick-name">${esc(e.name)}</span><span class="pick-meta">${m.length ? esc(m.join(', ')) + ' · ' : ''}${EQUIP[e.equip] || ''}${u ? ` · ${u} ${plural(u, ['раз','раза','раз'])}` : ''}</span></button><button class="icon-btn pick-info" data-act="techOpen" data-id="${esc(e.id)}" aria-label="Что работает и техника: ${esc(e.name)}">${icon('help')}</button></div>`; };
  const rows = list.map((e, i) => (i === 0 && recentN ? '<p class="pick-h">Недавние</p>' : i === recentN && recentN ? '<p class="pick-h">Все упражнения</p>' : '') + row(e)).join('');
  const exact = list.some(e => normQ(e.name) === q);
  let create = '';
  if (sh.creating) {
    create = `<div class="pick-new"><b>Новое упражнение</b><input class="field" id="cr-name" value="${esc(sh.q)}" placeholder="Название" autocomplete="off" aria-label="Название упражнения">
      <div class="pick-new-g"><label class="select"><span class="sr">Группа мышц</span><select class="field" id="cr-m">${Object.entries(MUSCLES).map(([k, l]) => `<option value="${k}"${k === (sh.m !== 'all' ? sh.m : 'chest') ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="select"><span class="sr">Оборудование</span><select class="field" id="cr-e">${Object.entries(EQUIP).map(([k, l]) => `<option value="${k}">${l[0].toUpperCase() + l.slice(1)}</option>`).join('')}</select></label>
      <label class="select"><span class="sr">Что записывать</span><select class="field" id="cr-k">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label></div>
      <button class="btn btn-primary" data-act="pickCreate">Создать упражнение</button></div>`;
  } else if (!exact) {
    create = `<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="pickCreateStart">${icon('plus')} ${q ? `Создать «${esc(sh.q.trim())}»` : 'Создать своё упражнение'}</button>`;
  }
  return (rows || `<p class="muted" style="padding:16px 2px">Ничего не нашлось. Попробуйте часть слова: «жим», «прис», «бицепс».</p>`) + create;
}
SHEETS.tech = sh => gymSheet(sh);
SHEETS.news27 = () => `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  <div class="ex-map">${anatSVG(k => heatCls(musOf('squat')[k]), null, { cls:'mid' })}</div>
  <ul class="pr-list news">
    <li>${icon('target')}<span><b>Настоящая анатомия</b> — 34 мышцы спереди и сзади. Нажмите на мышцу, чтобы увидеть её название и состояние</span></li>
    <li>${icon('help')}<span><b>Что работает</b> — у каждого упражнения карта мышц: главные и помогающие. Кнопка «?» в списке упражнений или «⋯ → Техника»</span></li>
    <li>${icon('log')}<span><b>${EXL.length} упражнений</b> — штанга, гантели, тренажёры, блоки, Смит, гири, резинки, свой вес, кардио и растяжка</span></li>
    <li>${icon('search')}<span><b>Умный поиск</b> — по части слова, мышце, снаряду и даже «бицуха», фильтр по снаряду, недавние вверху</span></li>
  </ul>
  <div class="lbl" style="margin-top:14px">Тело на карте мышц${bodySeg()}</div>
</div><footer class="sheet-foot"><button class="btn btn-primary btn-block" data-act="closeSheet">Готово</button></footer>`;
const bodySeg = () => `<div class="seg" role="group" aria-label="Тело на карте мышц">${[['m', 'Мужское'], ['f', 'Женское']].map(([k, l]) => `<button data-act="setBody" data-v="${k}" aria-pressed="${bodySex() === k}">${l}</button>`).join('')}</div>`;
Object.assign(A, {
  musTap: el => { const t = el.getAttribute('data-t'); if (t) { toast(t); buzz(6); sfx('mus'); } },
  setBody: el => { if (!Array.isArray(S.profile.body)) S.profile.body = []; S.profile.sex = el.dataset.v === 'f' ? 'f' : 'm'; saveProfile(); render(); },
  bodyLostOk: () => { delete S.profile.bodyLost; saveProfile(); render(); },
  pickE: el => { top().e = el.dataset.e; render(); },
});


/* ================= 2.7.1: achievements with progress, new sounds ================= */
ICONS.lock = '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>';
/* how far each badge is: [stat, target, unit] */
const BPROG = { w10:['n', 10], w25:['n', 25], w50:['n', 50], w100:['n', 100], w250:['n', 250], st3:['bestStreak', 3, 'нед.'], st8:['bestStreak', 8, 'нед.'], st26:['bestStreak', 26, 'нед.'],
  q25:['quests', 25], pr10:['prs', 10], pr50:['prs', 50], bench60:['bench', 60, 'кг'], bench100:['bench', 100, 'кг'], squat100:['squat', 100, 'кг'], dead140:['dead', 140, 'кг'], hip100:['hip', 100, 'кг'],
  pull10:['pull', 10, 'повт.'], t1:['tonTotal', 1e3, 'т'], t10:['tonTotal', 1e4, 'т'], t100:['tonTotal', 1e5, 'т'], t1000:['tonTotal', 1e6, 'т'], body:['bodyN', 5], coll30:['uniq', 30], coll75:['uniq', 75],
  collAll:['uniq', () => ITEMS.length], sup7:['supBest', 7, 'дн.'], sup30:['supBest', 30, 'дн.'], gift7:['gifts', 7] };
function badgeProg(b, st) {
  const d = BPROG[b[0]]; if (!d || !st) return null;
  const T = typeof d[1] === 'function' ? d[1]() : d[1], cur = Math.max(0, +st[d[0]] || 0), u = d[2] || '';
  const f = u === 'т' ? v => nf(v / 1000, v >= 1e4 ? 0 : 1) : v => nf(v, u === 'кг' ? 1 : 0);
  return { pct:Math.min(1, cur / T), txt:`${f(Math.min(cur, T))} из ${f(T)}${u ? ' ' + u : ''}` };
}
const badgeGlyph = b => b[3].startsWith('@') ? icon(b[3].slice(1)) : esc(b[3]);
const badgeList = un => BADGES.filter(b => b[0] !== 'pair' || pairOn() || un.has('pair'));
function medalRow(b, got, st, isNew) {
  const pr = got ? null : badgeProg(b, st);
  return `<div class="medal-row ${got ? 'got' : 'locked'}${isNew ? ' new' : ''}"><span class="medal-c" aria-hidden="true">${badgeGlyph(b)}</span><span class="mr-t"><b>${esc(b[1])}</b><small>${esc(b[2])}</small>${pr ? `<span class="mr-p"><span class="mr-bar" aria-hidden="true"><i style="width:${Math.max(3, pr.pct * 100).toFixed(1)}%"></i></span><em>${esc(pr.txt)}</em></span>` : ''}</span><span class="mr-s" aria-label="${got ? 'получено' : 'ещё не получено'}">${got ? icon('check') : pr ? Math.floor(pr.pct * 100) + '%' : icon('lock')}</span></div>`;
}
function awardsPanel() {
  const st = gameStats(), L = levelOf(totalXP(st)), un = new Set(unlockedBadges(st)), list = badgeList(un);
  const got = list.filter(b => un.has(b[0])).reverse();
  const near = list.filter(b => !un.has(b[0])).map(b => [b, badgeProg(b, st)]).filter(x => x[1]).sort((a, b) => b[1].pct - a[1].pct).slice(0, 2);
  return `<section class="panel lvl-card" aria-label="Уровень и достижения">
    <button class="lvl" style="margin-top:0" data-act="awards">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">${L.cur}/${L.need} XP</span></button>
    ${got.length ? `<div class="aw-strip" role="list" aria-label="Полученные достижения">${got.map((b, i) => `<button class="aw-m medal" role="listitem" style="--i:${Math.min(i, 12)}" data-act="awards" aria-label="${esc(b[1])}"><span class="medal-c">${badgeGlyph(b)}</span></button>`).join('')}</div>` : ''}
    ${near.length ? `<div class="aw-near"><b class="aw-h">Ближе всего</b><div class="medal-list">${near.map(([b]) => medalRow(b, false, st)).join('')}</div></div>` : ''}
    <button class="btn btn-block aw-all" data-act="awards">${icon('trophy')} Все достижения · ${got.length} из ${list.length}</button>
  </section>`;
}
SHEETS.awards = sh => {
  const st = gameStats(), xp = totalXP(st), L = levelOf(xp), un = new Set(unlockedBadges(st)), tab = sh.tab || 'b', list = badgeList(un);
  const got = list.filter(b => un.has(b[0])).reverse();
  const next = list.filter(b => !un.has(b[0])).map(b => [b, badgeProg(b, st)]).sort((a, b) => (b[1] ? b[1].pct : -1) - (a[1] ? a[1].pct : -1));
  const near = next.filter(x => x[1]).slice(0, 3), rest = next.filter(x => !near.includes(x));
  const seg = `<div class="seg aw-seg" role="group" aria-label="Раздел">${[['b', 'Достижения', `${got.length}/${list.length}`], ['r', 'Ранги', `${rankIdx(L.k) + 1}/${Math.max(RANKS.length, rankIdx(L.k) + 1)}`]].map(([k, l, n]) => `<button data-act="awTab" data-t="${k}" aria-pressed="${tab === k}">${l}<small> · ${n}</small></button>`).join('')}</div>`;
  const grp = (t, rows) => rows ? `<div class="sblock"><b>${t}</b><div class="medal-list">${rows}</div></div>` : '';
  const body = tab === 'r'
    ? `<p class="fine" style="margin:0">Опыт: 40 за тренировку, по 2 за рабочий подход (до 40), 15 за рекорд, 60 за неделю с выполненной целью, ${QXP} за задание недели (+${QBONUS} за все три), 30 за каждое достижение и 10 за день, когда все добавки приняты по плану.</p>${rankLadder(L.k, xp)}`
    : grp('Ближе всего', near.map(([b]) => medalRow(b, false, st)).join('')) + grp(`Получено · ${got.length}`, got.map(b => medalRow(b, true)).join('')) + grp(`Ещё впереди · ${rest.length}`, rest.map(([b]) => medalRow(b, false, st)).join(''));
  return `${sheetHead('Уровень и достижения', `${xp} XP всего`)}<div class="sheet-body">
    <div class="lvl" style="margin-top:0">${rankBadge(L.k)}<span class="lvl-main"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">ещё ${L.need - L.cur} XP</span></div>
    ${seg}${body}
  </div>`;
};

/* ---- new sounds ---- */
Object.assign(SFX_CAT, { quest:'game', badge:'game', goal:'game', fed:'game', mus:'ui', rest:'train', ten:'train' });
Object.assign(SFX, {
  /* daily gift: paper rustle, ribbon pop and a sparkle */
  gift:o => { hiss(o, 0, .22, .12, 900, 3800, 1.2); tone(o, 740, .16, .05, .16, 'triangle', 1100); arp(o, [1319, 1760, 2093], .07, .22, .13, 'triangle', .24); [2637, 3136, 3951].forEach((f, i) => tone(o, f, .46 + i * .05, .2, .045)); },
  /* weekly quest done: two bright bells */
  quest:o => { tone(o, 1047, 0, .28, .17, 'triangle'); tone(o, 1568, .11, .4, .17, 'triangle'); tone(o, 3136, .11, .3, .05); },
  /* new badge: a metal medal clinks, then shines */
  badge:o => { [1210, 2780, 4410].forEach((f, i) => tone(o, f, 0, .5 - i * .12, .13 / (i + 1), 'sine')); tone(o, 1210, .14, .4, .08, 'sine'); arp(o, [1568, 2093, 2637], .06, .28, .1, 'triangle', .28); },
  /* weekly goal reached: short brass-like fanfare */
  goal:o => { [523, 659, 784].forEach(f => tone(o, f, 0, .16, .12, 'sawtooth')); [659, 784, 1047].forEach(f => tone(o, f, .19, .6, .1, 'sawtooth', null, .02)); tone(o, 2093, .2, .55, .06); hiss(o, .19, .3, .03, 5000, null, 1, 'highpass'); },
  /* the companion eats: two munches and a happy «м-м» */
  nom:o => { [0, .17].forEach((t, i) => { hiss(o, t, .07, .2, 700, 300, 1, 'lowpass'); tone(o, 340 - i * 30, t, .07, .2, 'sine', 210); }); const os = tone(o, 520, .38, .32, .16, 'sine', null, .04); const T = actx.currentTime + .38; os.frequency.setValueAtTime(520, T); os.frequency.linearRampToValueAtTime(760, T + .16); os.frequency.linearRampToValueAtTime(640, T + .34); },
  /* hungry companion is fed again: munches, then a rising «ура» */
  fed:o => { SFX.nom(o); arp(o, [784, 988, 1175, 1568], .07, .2, .12, 'triangle', .78); },
  /* tapping a muscle on the map */
  mus:o => { tone(o, 210, 0, .06, .2, 'sine', 140); hiss(o, 0, .02, .05, 2400, null, 2); },
  /* rest starts: a soft breath out */
  rest:o => { hiss(o, .16, .32, .05, 2400, 500, .8); tone(o, 587, .16, .22, .05, 'sine', 440, .03); },
  /* 10 seconds of rest left */
  ten:o => { tone(o, 988, 0, .05, .13, 'triangle'); tone(o, 988, .15, .05, .13, 'triangle'); },
});
Object.assign(A, {
  awTab: el => { const t = top(); if (!t) return; t.tab = el.dataset.t; sfx('tab'); render(); const b = $('#sheet-root .sheet-body'); if (b) b.scrollTop = 0; },
  logMore: () => { S.logN = (S.logN || 40) + 60; render(); },
});

SHEETS.news271 = () => `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  <ul class="pr-list news">
    <li>${icon('body')}<span><b>Вкладка «Тело» снова открывается.</b> Выбор мужского или женского тела теперь хранится отдельно и не трогает журнал веса</span></li>
    <li>${icon('trophy')}<span><b>Достижения</b> — ровные значки, прогресс до каждого («7 из 10») и отдельные разделы «Достижения» и «Ранги»</span></li>
    <li>${icon('today')}<span><b>Нижняя панель</b> — шесть ровных вкладок, подсветка под иконкой</span></li>
    <li>${icon('flame')}<span><b>Быстрее</b> — вкладки переключаются без задержки, длинный журнал открывается сразу</span></li>
    <li>${icon('sound')}<span><b>Новые звуки</b> — подарок дня, задание недели, новое достижение, цель недели, сытый напарник, нажатие на мышцу, начало отдыха и «осталось 10 секунд»</span></li>
  </ul>
</div><footer class="sheet-foot"><button class="btn" data-act="sndDemo271">${icon('sound')} Послушать</button><button class="btn btn-primary" data-act="closeSheet">Готово</button></footer>`;
A.sndDemo271 = () => {
  const m = ensureMeta(); if (!sndCfg().on) { m.snd = Object.assign(sndCfg(), { on:true }); saveMeta(); render(); }
  ['gift', 'quest', 'badge', 'goal', 'fed', 'ten'].forEach((n, i) => setTimeout(() => sfx(n), i * 1300));
};


/* ================= 2.8: accounts and cloud — Firebase over plain HTTPS, no SDK, no CDN =================
   Auth: Identity Toolkit REST (email + password, Google via createAuthUri → redirect → signInWithIdp).
   Data: Firestore REST, database «default». Layout per account:
     users/{uid}/pv/profile   private: the whole profile (programs, supplements, weight, settings, chests)
     users/{uid}/pb/main      for me and connected partners: card + month index + chat hash
     users/{uid}/pb/chat      my chat messages
     users/{uid}/w/{YYYYMM}   workouts of one month
     invites/{code}, links/{owner}_{reader} — partner connection
   Body photos never leave the phone. Without an account everything works as before. */
const FB = { key:'AIzaSyCsPQssm8V6RvmOOtPSySJKczQ5LqaBWws', idt:'https://identitytoolkit.googleapis.com/v1/accounts:', stk:'https://securetoken.googleapis.com/v1/token', fs:'https://firestore.googleapis.com/v1/', db:'projects/podhod-5d27f/databases/default/documents' };
const CL = { busy:false, again:false, t:null, status:'', msg:'', last:0, st:{}, parts:{} };
const accs = () => (S.meta && S.meta.accs) || {};
const accOf = (pid = S.pid) => accs()[pid] || null;
const cloudOn = () => Object.keys(accs()).length > 0;
const cmembers = () => S.cremote || (S.cremote = {});
const cloudPartnersN = () => Object.keys(cmembers()).length;
const appUrl = () => location.origin + location.pathname;
const sjson = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
const hash2 = s => hash(s) + s.length.toString(36);
const shareBodyOn = () => !!((S.meta && S.meta.shareBody) || (S.meta && S.meta.sync && S.meta.sync.shareBody));

/* ---------- auth ---------- */
const AUTH_ERR = { EMAIL_EXISTS:'Такая почта уже зарегистрирована. Войдите или восстановите пароль', EMAIL_NOT_FOUND:'Аккаунта с такой почтой нет', INVALID_PASSWORD:'Неверный пароль',
  INVALID_LOGIN_CREDENTIALS:'Неверная почта или пароль', INVALID_EMAIL:'Проверьте адрес почты', MISSING_EMAIL:'Введите почту', MISSING_PASSWORD:'Введите пароль',
  WEAK_PASSWORD:'Слишком короткий пароль — нужно хотя бы 6 символов', TOO_MANY_ATTEMPTS_TRY_LATER:'Слишком много попыток. Подождите пару минут', USER_DISABLED:'Аккаунт отключён',
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'Для этого действия войдите в аккаунт заново', OPERATION_NOT_ALLOWED:'Этот способ входа выключен', net:'Нет связи с интернетом. Попробуйте ещё раз',
  wrongOwner:'На устройстве сохранён другой профиль. Войдите в прежний аккаунт или используйте отдельный профиль браузера.', relogin:'Вход устарел — войдите в аккаунт заново', denied:'Для партнёров в Firebase опубликованы не все правила доступа. Свои данные сохраняются как обычно', badcode:'Код не найден или устарел. Попросите новый', own:'Это ваш собственный код',
  nomatch:'Пароли не совпадают', short:'Пароль — хотя бы 6 символов', cancel:'Вход отменён', google:'Google не вернул вход. Попробуйте ещё раз или войдите по почте', unver:'Почта ещё не подтверждена. Откройте ссылку из письма и нажмите «Я подтвердил»', INVALID_OOB_CODE:'Ссылка уже использована или устарела. Запросите новое письмо', EXPIRED_OOB_CODE:'Ссылка устарела. Запросите новое письмо' };
const authErr = e => AUTH_ERR[(e && e.code) || ''] || 'Не получилось' + (e && e.code ? ` (${e.code})` : '');
async function idt(method, body, ru) {
  const go = h => fetch(FB.idt + method + '?key=' + FB.key, { method:'POST', headers:Object.assign({ 'Content-Type':'application/json' }, h), body:JSON.stringify(body) });
  let r; try { r = await go(ru ? { 'X-Firebase-Locale':'ru' } : {}); } catch (e) { if (!ru) throw { code:'net' }; try { r = await go({}); } catch (e2) { throw { code:'net' }; } }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw { code:String((j.error && j.error.message) || 'HTTP_' + r.status).split(/[ :]/)[0] };
  return j;
}
async function accToken(acc, force) {
  if (!force && acc.it && acc.exp > Date.now() + 60000) return acc.it;
  let r; try { r = await fetch(FB.stk + '?key=' + FB.key, { method:'POST', headers:{ 'Content-Type':'application/x-www-form-urlencoded' }, body:'grant_type=refresh_token&refresh_token=' + encodeURIComponent(acc.rt || '') }); } catch (e) { throw { code:'net' }; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const m = String((j.error && j.error.message) || ''); throw { code:/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|INVALID_GRANT|MISSING_REFRESH_TOKEN|PROJECT_NUMBER_MISMATCH/.test(m) ? 'relogin' : r.status >= 500 ? 'net' : 'relogin' }; }
  acc.it = j.id_token; acc.rt = j.refresh_token || acc.rt; acc.exp = Date.now() + (+j.expires_in || 3600) * 1000; saveMeta();
  return acc.it;
}

/* ---------- firestore ---------- */
const fsName = p => FB.db + '/' + p;
const fsv = v => typeof v === 'number' ? { integerValue:String(Math.round(v)) } : { stringValue:String(v) };
const fsDoc = (p, o) => ({ name:fsName(p), fields:Object.fromEntries(Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => [k, fsv(v)])) });
const fsDec = d => { if (!d || !d.fields) return null; const o = { _n:d.name, _rev:d.updateTime }; for (const [k, v] of Object.entries(d.fields)) o[k] = 'integerValue' in v ? +v.integerValue : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : null; return o; };
async function fsReq(acc, method, path, body) {
  const go = async force => { const tok = await accToken(acc, force); try { return await fetch(FB.fs + path, { method, cache:'no-store', headers:Object.assign({ 'Authorization':'Bearer ' + tok }, body ? { 'Content-Type':'application/json' } : {}), body:body ? JSON.stringify(body) : undefined }); } catch (e) { throw { code:'net' }; } };
  let r = await go(false); if (r.status === 401) r = await go(true);
  if (r.status === 404 && method === 'GET') return null;
  const j = await r.json().catch(() => null);
  if (r.status === 401) throw { code:'relogin' };
  if (r.status === 403) throw { code:'denied', msg:j && j.error && j.error.message };
  if (!r.ok) throw { code:'http', status:r.status, msg:j && j.error && j.error.message };
  return j;
}
const fsGet = async (acc, p) => fsDec(await fsReq(acc, 'GET', fsName(p)));
async function fsBatchGet(acc, paths) {
  const out = {};
  for (let i = 0; i < paths.length; i += 100) {
    const j = await fsReq(acc, 'POST', FB.db + ':batchGet', { documents:paths.slice(i, i + 100).map(fsName) });
    (j || []).forEach(x => { if (x.found) out[x.found.name.slice(FB.db.length + 1)] = fsDec(x.found); });
  }
  return out;
}
async function fsCommit(acc, writes) { for (let i = 0; i < writes.length; i += 400) await fsReq(acc, 'POST', FB.db + ':commit', { writes:writes.slice(i, i + 400) }); }
async function fsQuery(acc, coll, field, val) {
  const j = await fsReq(acc, 'POST', FB.db + ':runQuery', { structuredQuery:{ from:[{ collectionId:coll }], where:{ fieldFilter:{ field:{ fieldPath:field }, op:'EQUAL', value:{ stringValue:val } } }, limit:50 } });
  return (j || []).filter(x => x && x.document).map(x => fsDec(x.document));
}

/* ---------- what is stored ---------- */
const monthKey = t => { const d = new Date(t); return String(d.getFullYear() * 100 + d.getMonth() + 1); };
function monthsOf(ws) { const m = {}; (ws || []).forEach(w => { const k = monthKey(w.start); (m[k] || (m[k] = [])).push(w); }); return m; }
const monthJSON = list => JSON.stringify(list.slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map(w => { const c = clean(w); delete c.isNew; return c; }));
const cardOf = p => ({ name:(p && p.name) || '', color:(p && p.color) || 'lime', char:charOf(p), sid:(p && p.sid) || '' });
const profJSON = prof => { const c = clean(prof); delete c.bodyLost; return JSON.stringify(c); };
const profHash = (prof, p) => hash2(profJSON(prof) + JSON.stringify(cardOf(p)));
function chestUnion(lc, rc) { // the same person on two phones: opened chests and purchases add up, the closed list comes from the older history
  let ch = false; if (!lc || !rc) return false;
  Object.entries(rc.op || {}).forEach(([k, v]) => { if (!lc.op[k] && ITEM[v]) { lc.op[k] = v; ch = true; } });
  (rc.buy || []).forEach(b => { if (b && ITEM[b.id] && !lc.buy.some(x => x.at === b.at && x.id === b.id)) { lc.buy.push({ id:b.id, at:b.at, c:+b.c || 0 }); ch = true; } });
  if (Number.isFinite(rc.rk) && !(lc.rk >= rc.rk)) { lc.rk = rc.rk; ch = true; }
  if (rc.gift && +rc.gift.n > (+(lc.gift || {}).n || 0)) { lc.gift = { d:String(rc.gift.d || ''), n:+rc.gift.n, s:+rc.gift.s || 0 }; ch = true; }
  if (rc.at && Array.isArray(rc.st) && (!lc.at || rc.at < lc.at)) { lc.st = rc.st.slice(0, 12); lc.at = rc.at; lc.old = Math.max(+lc.old || 0, +rc.old || 0); ch = true; }
  return ch;
}
function mergeCloudProfile(local, remote, dirty) {
  const r = normP(remote);
  if (!dirty) { if (local.chest && r.chest) chestUnion(r.chest, local.chest); else if (local.chest && !r.chest) r.chest = local.chest; return r; }
  const l = normP(local); // both phones changed something: keep this phone's settings, add everything the other phone has
  ['templates', 'custom', 'supps'].forEach(k => { const have = new Set(l[k].map(o => o && o.id)); r[k].forEach(o => { if (o && o.id && !have.has(o.id)) l[k].push(o); }); });
  Object.entries(r.slog || {}).forEach(([k, v]) => { if (Array.isArray(v)) l.slog[k] = [...new Set([...(l.slog[k] || []), ...v])]; });
  l.sfull = [...new Set([...l.sfull, ...r.sfull])].sort();
  habMerge(l, r); Journal4.merge(l,r);
  r.freeze.forEach(f => { if (f && Number.isFinite(f.from) && !l.freeze.some(x => x.from === f.from)) l.freeze.push(f); });
  l.deleted = [...new Set([...l.deleted, ...r.deleted])];
  l.kudos = Object.assign({}, r.kudos, l.kudos);
  if (l.chest && r.chest) chestUnion(l.chest, r.chest); else if (!l.chest && r.chest) l.chest = r.chest;
  return l;
}
function mergeCloudWorkouts(d, list, del) {
  const map = new Map((d.workouts || []).map(w => [w.id, w])); let ch = false;
  (Array.isArray(list) ? list : []).forEach(w => {
    if (!w || !w.id || !Number.isFinite(w.start) || !Array.isArray(w.exercises) || del.has(w.id)) return;
    const l = map.get(w.id); if (!l || (w.u || 0) > (l.u || 0)) { map.set(w.id, normW(w, String(w.id))); ch = true; }
  });
  if (ch) d.workouts = [...map.values()].sort((a, b) => b.start - a.start);
  return ch;
}
const localSig = p => LDIRTY + '|' + (p.sid ? myChat(p.sid).length : 0) + '|' + (shareBodyOn() ? 1 : 0) + '|' + JSON.stringify(cardOf(p));
const chatOut = sid => myChat(sid).slice(-300).map(x => ({ id:x.id, t:x.t, x:x.x, d:x.d }));
async function cloudSt(u) { if (!CL.st[u]) CL.st[u] = (await KV.get('cs:' + u)) || { wm:{} }; return CL.st[u]; }
const saveSt = u => { if (CL.st[u]) KV.set('cs:' + u, CL.st[u]); };

/* ---------- one account: pull what changed, push what changed ---------- */
async function cloudSyncAcc(pid, acc, o) {
  ensureSids();
  const u = acc.uid, st = await cloudSt(u), p = profiles().find(x => x.id === pid); if (!p) return;
  if (pid === S.pid) { flush(); syncCur(); }
  // Read into a detached snapshot. Never replace edits made during an awaited request.
  if(S.meta.owners4?.[pid] && S.meta.owners4[pid]!==acc.uid)throw {code:'wrongOwner'};
  const signature=localSig(p);
  const stale=()=>signature!==localSig(p)||accOf(pid)!==acc;
  const d = clone(S.store[pid] || { profile:{}, workouts:[], active:null });
  d.profile = normP(d.profile); d.workouts = d.workouts || [];
  const head = await fsGet(acc, `users/${u}/pb/main`);
  if (head && st.done && st.hh === head.h && st.sg === signature) return false; // nothing changed here or in the cloud
  const rwm = head ? sjson(head.wm, {}) : {};
  const first = !st.done;
  const monthHashes={...(st.daily||{})};
  let changed = false, pushProf = !head || profHash(d.profile, p) !== st.ph;
  if (head && (head.pt || 0) > (st.pt || 0)) {
    const pv = await fsGet(acc, `users/${u}/pv/profile`);
    const rp = pv && sjson(pv.j, null), card = pv && sjson(pv.c, null);
    if (rp) {
      const months=rp.months4||[], docs={};
      if(months.length) {
        if(!months.every(m=>/^\d{4}-\d\d$/.test(m))) throw Error('Invalid month');
        const parts=await fsBatchGet(acc,months.map(m=>'users/'+u+'/pv/d'+m));
        for(const m of months) {
          const raw=parts['users/'+u+'/pv/d'+m]?.j;
          docs[m]=sjson(raw,null); monthHashes[m]=hash2(raw||'');
        }
        Journal4.hydrate(rp,docs);
      }
      if(stale()){ CL.again=true; return false; }
      const localEmpty = first && !d.workouts.length && !d.profile.templates.length && !d.profile.days4 && !d.profile.settings4 && !d.profile.body.length && !d.profile.meas.length && !d.profile.habits.length;
      d.profile = mergeCloudProfile(d.profile, rp, pushProf && !localEmpty); changed = true;
      if (card) o = {...o, incomingCard:card, localEmpty};
      if (!pushProf || localEmpty) pushProf = false;
    }
    if (!rp) throw Error("Missing private profile");
  }
  const del = new Set(d.profile.deleted);
  const need = Object.keys(rwm).filter(m => rwm[m] !== (st.wm || {})[m]);
  if (need.length) {
    const got = await fsBatchGet(acc, need.map(m => `users/${u}/w/${m}`));
    need.forEach(m => { const doc = got[`users/${u}/w/${m}`]; if (doc && mergeCloudWorkouts(d, sjson(doc.j, []), del)) changed = true; });
  }
  if (d.workouts.some(w => del.has(w.id))) { d.workouts = d.workouts.filter(w => !del.has(w.id)); changed = true; }
  if(stale()){ CL.again=true; return false; }
  if(o.incomingCard) applyCard(p,o.incomingCard,first,o.localEmpty);
  if (changed) { S.store[pid]=d; LDIRTY++; KV.set('p:' + pid, d); if (pid === S.pid) loadProfileData(); }
  const dd = pid === S.pid ? (syncCur(), S.store[pid]) : d;
  const beforePush=localSig(p);
  // chat from my other phones
  if (p.sid && head && head.ch && head.ch !== st.ch) { const c = await fsGet(acc, `users/${u}/pb/chat`); const msgs = c ? (sjson(c.j, {}).msgs || []) : []; if (msgs.length) mergeChats({ [p.sid]:msgs }); }
  if(beforePush!==localSig(p)||accOf(pid)!==acc){ CL.again=true; return changed; }
  // push
  const lm = monthsOf(dd.workouts), lwm = {}; Object.entries(lm).forEach(([m, l]) => { lwm[m] = hash2(monthJSON(l)); });
  const writes = [];
  new Set([...Object.keys(lwm), ...Object.keys(rwm)]).forEach(m => {
    if (lwm[m] === rwm[m]) return;
    writes.push(lwm[m] ? { update:fsDoc(`users/${u}/w/${m}`, { j:monthJSON(lm[m]), h:lwm[m] }) } : { delete:fsName(`users/${u}/w/${m}`) });
  });
  const ph = profHash(dd.profile, p);
  let pt = head ? (head.pt || 0) : 0;
  if (pushProf) {
    const {profile,chunks}=Journal4.split(dd.profile);
    for(const [m,part] of Object.entries(chunks)) {
      const j=JSON.stringify(part), sig=hash2(j);
      if(monthHashes[m]!==sig) writes.push({update:fsDoc('users/'+u+'/pv/d'+m,{j})});
      monthHashes[m]=sig;
    }
    pt=Math.max(Date.now(),pt+1);
    writes.push({update:fsDoc('users/'+u+'/pv/profile',{j:profJSON(profile),c:JSON.stringify(cardOf(p)),t:pt})});
  }
  const chatJ = p.sid ? JSON.stringify({ v:1, id:p.sid, msgs:chatOut(p.sid) }) : '', ch = chatJ ? hash2(chatJ) : '';
  if (ch && (!head || head.ch !== ch) && chatOut(p.sid).length) writes.push({ update:fsDoc(`users/${u}/pb/chat`, { j:chatJ }) });
  const pub = payload(pid); delete pub.workouts; delete pub.dev; pub.uid = u;
  const pubJ = JSON.stringify(pub), wmJ = JSON.stringify(lwm), h = hash2(pubJ + wmJ + pt + ch);
  let finalH = head ? head.h : '';
  if (!head || head.h !== h) { writes.push({ update:fsDoc(`users/${u}/pb/main`, { j:pubJ, wm:wmJ, pt, ch, h, t:Date.now() }) }); finalH = h; }
  const headWrite=writes.find(w=>w.update?.name===fsName('users/'+u+'/pb/main'));
  if(headWrite && (!head||head._rev)) headWrite.currentDocument=head?{updateTime:head._rev}:{exists:false};
  if(writes.length>400) throw Error('Backup exceeds a single atomic commit');
  if (writes.length) {
    try { await fsCommit(acc,writes); }
    catch(e){ if([409,412].includes(e.status)||e.status===400&&/precondition/i.test(e.msg)) CL.again=true; throw e; }
  }
  if(beforePush!==localSig(p)) CL.again=true;
  st.daily=monthHashes;
  if (p.sid && myChat(p.sid).some(x => !x.ok)) { myChat(p.sid).forEach(x => { x.ok = true; }); KV.set('chat-mine', S.chatMine); }
  st.wm = lwm; st.ph = ph; st.pt = pt; st.ch = ch; st.done = 1; st.hh = finalH; st.sg = beforePush; saveSt(u);
  return changed;
}
function applyCard(p, card, first, localEmpty) {
  if (!p || !card) return;
  if (first && !localEmpty && p.name) { if (card.sid && !p.sid) p.sid = card.sid; saveMeta(); return; } // this phone already had its own data: keep its name, join the history
  if (card.name) p.name = String(card.name).slice(0, 24);
  if (COLORS[card.color]) p.color = card.color;
  if (CHARS[card.char]) p.char = card.char;
  if (card.sid && (!p.sid || (!syncCfg() && first))) p.sid = card.sid;
  saveMeta(); if (p.id === S.pid) applyAccent();
}

/* ---------- partners ---------- */
async function cloudPartner(acc, owner) {
  const pc = CL.parts[owner] || (CL.parts[owner] = (await KV.get('cp:' + owner)) || { wm:{}, mo:{}, ch:'', chat:[] });
  const head = await fsGet(acc, `users/${owner}/pb/main`); if (!head) return null;
  const rwm = sjson(head.wm, {}), need = Object.keys(rwm).filter(m => rwm[m] !== pc.wm[m]); let ch = need.length > 0;
  if (need.length) { const got = await fsBatchGet(acc, need.map(m => `users/${owner}/w/${m}`)); need.forEach(m => { const doc = got[`users/${owner}/w/${m}`]; pc.mo[m] = doc ? sjson(doc.j, []) : []; }); }
  Object.keys(pc.mo).forEach(m => { if (!(m in rwm)) { delete pc.mo[m]; ch = true; } });
  pc.wm = rwm;
  if (head.ch !== pc.ch) { const c = head.ch ? await fsGet(acc, `users/${owner}/pb/chat`) : null; pc.chat = c ? (sjson(c.j, {}).msgs || []) : []; pc.ch = head.ch || ''; ch = true; }
  if (pc.h !== head.h) { pc.pub = sjson(head.j, {}); pc.h = head.h; ch = true; }
  pc.t = head.t;
  if (ch) KV.set('cp:' + owner, pc);
  const m = validMember(Object.assign({}, pc.pub, { workouts:[].concat(...Object.values(pc.mo)), uid:owner, cloud:1, updated:head.t }));
  return m && { m, chat:pc.chat, changed:ch };
}
async function cloudPartners(o = {}) {
  const mine = new Set(Object.values(accs()).map(a => a.uid)), next = {}, chats = {}; let any = false;
  for (const acc of Object.values(accs())) {
    if (acc.bad || acc.ver === 0) continue;
    const st = await cloudSt(acc.uid);
    if (o.links || !st.lk || Date.now() - (st.lkAt || 0) > 60000) { try { st.lk = [...new Set((await fsQuery(acc, 'links', 'reader', acc.uid)).map(l => l.owner).filter(x => x && !mine.has(x)))]; CL.noLinks = 0; } catch (e) { if (e && e.code === 'denied') { st.lk = st.lk || []; CL.noLinks = 1; } else throw e; } st.lkAt = Date.now(); saveSt(acc.uid); }
    for (const owner of st.lk) {
      if (next[owner]) continue;
      let r = null; try { r = await cloudPartner(acc, owner); } catch (e) { if (e && e.code === 'denied') { st.lk = st.lk.filter(x => x !== owner); st.lkAt = 0; saveSt(acc.uid); KV.del('cp:' + owner); delete CL.parts[owner]; continue; } throw e; }
      if (!r) continue;
      next[owner] = r.m; if (r.changed) any = true; if (r.chat.length) chats[r.m.id] = r.chat;
    }
  }
  const prev = cmembers(), bySid = {}; Object.values(next).forEach(m => { bySid[m.id] = m; });
  Object.keys(prev).forEach(sid => { if (!bySid[sid]) { delete S.remote[sid]; any = true; } });
  if (Object.keys(prev).length !== Object.keys(bySid).length) any = true;
  S.cremote = bySid;
  if (any) { Object.assign(S.remote, bySid); S.rd = {}; rebuildCustom(); KV.set('remote', S.remote); notifyRemote(); }
  if (Object.keys(chats).length) notifyChat(mergeChats(chats));
  return any;
}
/* gist → account: link to every gist partner who already has an account; once all of them are reachable through the cloud, GitHub is no longer needed */
async function cloudGistMigrate() {
  const c = syncCfg(); if (!c || !S.sync.files) return;
  const mySids = new Set(profiles().map(p => p.sid).filter(Boolean));
  for (const [pid, acc] of Object.entries(accs())) {
    const st = await cloudSt(acc.uid), done = new Set(st.gl || []);
    for (const m of Object.values(S.remote)) {
      if (!m.acc || m.acc === acc.uid || done.has(m.acc) || mySids.has(m.id)) continue;
      const id = `links/${acc.uid}_${m.acc}`;
      if (!(await fsGet(acc, id))) await fsCommit(acc, [{ update:fsDoc(id, { owner:acc.uid, reader:m.acc, t:Date.now() }) }]);
      done.add(m.acc); st.lkAt = 0;
    }
    st.gl = [...done]; saveSt(acc.uid);
  }
  const others = [...S.sync.files].filter(sid => !mySids.has(sid));
  const localOk = profiles().every(p => !p.sid || !S.sync.files.has(p.sid) || accOf(p.id));
  if (others.length && localOk && others.every(sid => cmembers()[sid])) {
    S.meta.syncOld = { gist:c.gist, at:Date.now() }; S.meta.sync = null; saveMeta();
    toast('Партнёр теперь подключён через аккаунт — GitHub больше не нужен');
  }
}

/* ---------- the sync loop ---------- */
function cloudSoon(ms = 2500) { if (!cloudOn()) return; clearTimeout(CL.t); CL.t = setTimeout(() => cloudSync(), ms); }
async function cloudSync(o = {}) {
  if (!cloudOn() || !S.metaLoaded) return;
  if (CL.busy) { CL.again = true; return; }
  if (navigator.onLine === false) { CL.status = 'off'; return; }
  CL.busy = true; const was = CL.status; CL.status = 'sync'; if (was !== 'sync' && o.show) render();
  let changed = false;
  try {
    for (const [pid, acc] of Object.entries(accs())) {
      if (!profiles().some(p => p.id === pid)) { delete S.meta.accs[pid]; saveMeta(); continue; }
      if (acc.bad || acc.ver === 0) continue;
      try { if (await cloudSyncAcc(pid, acc, o)) changed = true; }
      catch (e) { if (e && e.code === 'relogin') { acc.bad = 1; saveMeta(); } else throw e; }
    }
    if (await cloudPartners(o)) changed = true;
    try { await cloudGistMigrate(); } catch (e) { if (!(e && e.code === 'denied')) throw e; }
    CL.status = Object.values(accs()).some(a => a.bad) ? 'relogin' : 'ok'; CL.msg = ''; CL.last = Date.now();
  } catch (e) {
    CL.status = e && e.code === 'net' ? 'off' : 'err';
    CL.msg = e && e.code === 'denied' ? AUTH_ERR.denied : e && e.code === 'http' ? `Облако ответило ошибкой ${e.status}. Попробуем позже` : e && e.code === 'net' ? '' : authErr(e);
  } finally {
    CL.busy = false;
    if (changed || was !== CL.status || S.sheets.some(s => s.type === 'acc' || s.type === 'cpair' || s.type === 'set')) render();
    if (CL.again) { CL.again = false; cloudSoon(500); }
  }
}
const cloudText = () => {
  const a = accOf(); if (!a) return '';
  if (a.bad || CL.status === 'relogin') return 'Вход устарел — войдите заново';
  if (CL.status === 'sync') return 'Синхронизация…';
  if (CL.status === 'off') return 'Нет интернета — сохраним в облако, когда появится связь';
  if (CL.status === 'err') return CL.msg || 'Ошибка синхронизации';
  return CL.last ? 'В облаке · ' + relTime(CL.last) : 'Подключено';
};
const relTime = t => { const s = Math.round((Date.now() - t) / 1000); return s < 50 ? 'только что' : s < 3600 ? `${Math.round(s / 60)} мин назад` : new Date(t).toLocaleTimeString('ru-RU', { hour:'2-digit', minute:'2-digit' }); };

/* ---------- signing in ---------- */
async function googleStart() {
  const j = await idt('createAuthUri', { providerId:'google.com', continueUri:appUrl(), customParameter:{ prompt:'select_account' } });
  try { localStorage.setItem('podhod-g', JSON.stringify({ s:j.sessionId, at:Date.now(), pid:S.pid, w:!S.meta || S.sheets.some(x => x.type === 'welcome') })); } catch (e) { /* private mode */ }
  flush(); location.href = j.authUri;
}
async function googleFinish() {
  const h = location.hash || '', q = location.search || '';
  if (!/id_token=|access_token=|[?&]code=|error=/.test(h + q)) return;
  let g = null; try { g = JSON.parse(localStorage.getItem('podhod-g') || 'null'); localStorage.removeItem('podhod-g'); } catch (e) { g = null; }
  const url = location.href; history.replaceState(null, '', appUrl());
  if (!g || Date.now() - g.at > 30 * 60000) return;
  if (/error=/.test(h + q)) { toast(AUTH_ERR.cancel); return; }
  if (g.pid && profiles().some(p => p.id === g.pid) && g.pid !== S.pid) switchProfile(g.pid);
  try {
    let res;
    try { res = await idt('signInWithIdp', { requestUri:url, sessionId:g.s, returnSecureToken:true, returnIdpCredential:true }); }
    catch (e) { // second way: hand Firebase the Google id_token itself
      const t = (url.match(/[#&?]id_token=([^&]+)/) || [])[1]; if (!t || e.code === 'net') throw e;
      res = await idt('signInWithIdp', { requestUri:appUrl(), postBody:'id_token=' + t + '&providerId=google.com', returnSecureToken:true, returnIdpCredential:true });
    }
    if (!res.idToken) throw { code:'google' };
    await afterSignIn(res, 'google', null);
  } catch (e) { toast(authErr(e)); }
}
function signOut(pid = S.pid) {
  const a = accOf(pid); if (!a) return;
  if(verOk(a)) (S.meta.owners4??={})[pid]=a.uid;
  delete S.meta.accs[pid]; saveMeta(); delete CL.st[a.uid]; KV.del('cs:' + a.uid);
  if (!cloudOn()) { Object.keys(cmembers()).forEach(sid => { delete S.remote[sid]; }); S.cremote = {}; Object.keys(CL.parts).forEach(u => KV.del('cp:' + u)); CL.parts = {}; KV.set('remote', S.remote); S.rd = {}; rebuildCustom(); }
  CL.status = '';
}
async function deleteAccount(sh) {
  const a = accOf(); if (!a) return;
  const u = a.uid, st = await cloudSt(u);
  const head = await fsGet(a, `users/${u}/pb/main`), months = Object.keys(Object.assign({}, st.wm || {}, head ? sjson(head.wm, {}) : {}));
  const writes = months.map(m => ({ delete:fsName(`users/${u}/w/${m}`) })).concat(['pv/profile', 'pb/main', 'pb/chat'].map(x => ({ delete:fsName(`users/${u}/${x}`) })));
  const privateDoc=await fsGet(a,'users/'+u+'/pv/profile');
  for(const m of sjson(privateDoc?.j,{}).months4||[]) if(/^\d{4}-\d\d$/.test(m)) writes.push({delete:fsName('users/'+u+'/pv/d'+m)});
  writes.push({delete:fsName('users/'+u+'/pv/telegram')});
  await fsCommit(a, writes);
  for (const f of ['reader', 'owner']) for (const l of await fsQuery(a, 'links', f, u)) { try { await fsCommit(a, [{ delete:l._n }]); } catch (e) { /* already gone */ } }
  for (const c of st.inv || []) { try { await fsCommit(a, [{ delete:fsName('invites/' + c) }]); } catch (e) { /* expired or gone */ } }
  await idt('delete', { idToken:await accToken(a) });
  signOut(); delete S.meta.owners4?.[S.pid]; saveMeta(); S.sheets = []; toast('Аккаунт и данные в облаке удалены. На телефоне всё осталось');
}

/* ---------- partner invites ---------- */
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => CODE_ABC[b % 32]).join('');
const fmtCode = c => c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8);
async function cloudInvite() {
  const a = accOf(), st = await cloudSt(a.uid); ensureSids();
  const code = newCode();
  await fsCommit(a, [{ update:fsDoc('invites/' + code, { uid:a.uid, sid:curProf().sid, name:pname(curProf()), exp:Date.now() + 7 * DAY }), currentDocument:{ exists:false } }]);
  st.inv = [...(st.inv || []).slice(-9), code]; saveSt(a.uid);
  return code;
}
async function cloudJoin(raw) {
  const a = accOf(), code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 10) throw { code:'badcode' };
  const inv = await fsGet(a, 'invites/' + code);
  if (!inv || !(inv.exp > Date.now())) throw { code:'badcode' };
  if (inv.uid === a.uid) throw { code:'own' };
  const w = [];
  if (!(await fsGet(a, `links/${inv.uid}_${a.uid}`))) w.push({ update:fsDoc(`links/${inv.uid}_${a.uid}`, { owner:inv.uid, reader:a.uid, code, t:Date.now() }) });
  if (!(await fsGet(a, `links/${a.uid}_${inv.uid}`))) w.push({ update:fsDoc(`links/${a.uid}_${inv.uid}`, { owner:a.uid, reader:inv.uid, t:Date.now() }) });
  if (w.length) await fsCommit(a, w);
  const m = ensureMeta(); if (m.mode !== 'pair') { m.mode = 'pair'; saveMeta(); }
  await cloudSync({ links:true, show:true });
  return inv.name || 'Партнёр';
}
async function cloudUnlink(sid) {
  const mm = cmembers()[sid]; if (!mm) return;
  for (const a of Object.values(accs())) {
    for (const id of [`links/${mm.uid}_${a.uid}`, `links/${a.uid}_${mm.uid}`]) { try { if (await fsGet(a, id)) await fsCommit(a, [{ delete:fsName(id) }]); } catch (e) { /* not ours */ } }
    const st = await cloudSt(a.uid); st.lk = (st.lk || []).filter(x => x !== mm.uid); saveSt(a.uid);
  }
  delete S.cremote[sid]; delete S.remote[sid]; KV.del('cp:' + mm.uid); delete CL.parts[mm.uid]; KV.set('remote', S.remote); S.rd = {}; rebuildCustom();
}

/* a partner's link: …/#join=CODE */
function joinFromHash() {
  let code = ''; const m = (location.hash || '').match(/join=([A-Za-z0-9-]{10,14})/); if (m) { code = m[1].toUpperCase().replace(/[^A-Z0-9]/g, ''); history.replaceState(null, '', appUrl()); }
  if (!code) { try { const c = localStorage.getItem('podhod-join') || ''; if (c && accOf()) { localStorage.removeItem('podhod-join'); code = c; } else if (c) S.pendingJoin = c; } catch (e) { /* private mode */ } }
  if (!code) return;
  if (accOf()) { setTimeout(() => openSheet({ type:'cpair', mode:'join', code, busy:false, err:'' }), 400); return; }
  S.pendingJoin = code; try { localStorage.setItem('podhod-join', code); } catch (e) { /* private mode */ }
    setTimeout(() => { const g = gateSheet(); if (g) { g.why = 'Войдите, чтобы подключиться к партнёру'; render(); } }, 400);
}
window.addEventListener('hashchange', () => { if (/join=/.test(location.hash)) joinFromHash(); });

/* ---------- account and partner screens ---------- */
const GLOGO = '<svg class="glogo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
ICONS.cloud = ICONS.cloud || '<path d="M7 18h10.5a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.34 9.5 4.25 4.25 0 0 0 7 18z"/>';
ICONS.key = '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>';
ICONS.logout = '<path d="M14 5h4a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 18 19h-4"/><path d="M10 16l-4-4 4-4M6 12h9"/>';
const jwtAuthAt = t => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).auth_time * 1000; } catch (e) { return 0; } };
const accField = (id, label, key, sh, o = {}) => `<label class="lbl">${label}<span class="pw-wrap"><input class="field" id="${id}" data-in="accF" data-k="${key}" type="${o.type || 'text'}" value="${esc(sh[key] || '')}" autocomplete="${o.ac || 'off'}"${o.im ? ` inputmode="${o.im}"` : ''} autocapitalize="off" spellcheck="false" enterkeyhint="${o.ek || 'next'}"${o.ph ? ` placeholder="${o.ph}"` : ''}>${o.eye ? `<button class="pw-eye icon-btn" type="button" data-act="accEye" aria-label="${sh.eye ? 'Скрыть пароль' : 'Показать пароль'}" aria-pressed="${!!sh.eye}">${icon(sh.eye ? 'eyeOff' : 'eye')}</button>` : ''}</span></label>`;
ICONS.eye = ICONS.eye || '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
ICONS.eyeOff = ICONS.eyeOff || '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3 3.8M6.6 7.4C3.9 9.2 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';
SHEETS.cpair = sh => {
  const a = accOf(), ps = Object.values(cmembers()), err = sh.err ? `<p class="acc-err" role="alert">${esc(sh.err)}</p>` : '', busy = sh.busy ? ' disabled aria-busy="true"' : '';
  if (!a) return `${sheetHead('Партнёр', 'Подключение')}<div class="sheet-body"><p>Чтобы видеть тренировки, рекорды и чат друг друга, войдите в аккаунт — у партнёра тоже нужен аккаунт.</p><button class="btn btn-primary btn-block" data-act="accOpen" data-why="Чтобы подключить партнёра">${icon('user')} Войти</button></div>`;
  if (sh.mode === 'invite') {
    const link = sh.code ? appUrl() + '#join=' + sh.code : '';
    return `${sheetHead('Пригласить партнёра', 'Код действует 7 дней')}<div class="sheet-body">
      ${sh.code ? `<div class="code-big" aria-label="Код ${esc(fmtCode(sh.code))}">${esc(fmtCode(sh.code))}</div>
        <p class="fine" style="text-align:center">Партнёр открывает ссылку или вводит код: Настройки → Синхронизация с партнёром → «Ввести код». Ему тоже нужен аккаунт.</p>
        <div class="row" style="justify-content:center">${navigator.share ? `<button class="btn btn-primary" data-act="cpairShare">${icon('share')} Отправить ссылку</button>` : ''}<button class="btn" data-act="cpairCopy" data-v="${esc(link)}">${icon('link')} Скопировать ссылку</button></div>`
        : err || `<p class="muted" aria-busy="true">Создаём код…</p>`}
      ${sh.code && err ? err : ''}</div>`;
  }
  if (sh.mode === 'join') return `${sheetHead('Ввести код партнёра', 'Подключение')}<div class="sheet-body"><form class="acc-form" onsubmit="return false">
      <label class="lbl">Код из приглашения<input class="field code-in" id="cp-code" data-in="accF" data-k="code" value="${esc(sh.code || '')}" placeholder="ABCD-EFGH-JK" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" enterkeyhint="go"></label>
      ${err}<button class="btn btn-primary btn-block" data-act="cpairJoin"${busy}>${sh.busy ? 'Подключаем…' : 'Подключиться'}</button></form></div>`;
  return `${sheetHead('Партнёры', `${ps.length} ${plural(ps.length, ['партнёр', 'партнёра', 'партнёров'])}`)}<div class="sheet-body">
    ${ps.length ? `<ul class="blist cp-list">${ps.map(m => `<li><span class="cp-who"><b>${esc(m.name || 'Партнёр')}</b><small>${m.workouts.length} ${plural(m.workouts.length, ['тренировка', 'тренировки', 'тренировок'])}</small></span><button class="btn btn-sm ${sh.un === m.id ? 'btn-danger' : 'btn-danger-soft'}" data-act="cpairUnlink" data-id="${esc(m.id)}">${sh.un === m.id ? 'Точно отключить?' : 'Отключить'}</button></li>`).join('')}</ul>` : '<p class="muted">Пока никого. Пригласите партнёра кодом.</p>'}
    ${err}<div class="row" style="margin-top:12px"><button class="btn btn-primary" data-act="cpairOpen" data-m="invite">${icon('link')} Пригласить</button><button class="btn" data-act="cpairOpen" data-m="join">Ввести код</button></div></div>`;
};
function accountRowHTML() {
  const a = accOf();
  return `<div class="srow acc-row"><div class="srow-t"><b>${icon('cloud')} Аккаунт</b><span>${a ? esc(a.email || 'Подключён') + ' · ' + esc(cloudText()) : 'Не выполнен вход — данные только на этом телефоне'}</span></div><button class="btn btn-sm${a ? '' : ' btn-primary'}" data-act="accOpen">${a ? 'Открыть' : 'Войти'}</button></div>`;
}
function cloudPairHTML() {
  const a = accOf(), ps = Object.values(cmembers());
  if (!a) return `<p class="fine" style="margin:0 0 10px">Видите тренировки, рекорды и чат друг друга — даже в разных залах. Нужен аккаунт у обоих: вход через Google или по почте.</p><div class="row"><button class="btn btn-sm btn-primary" data-act="accOpen" data-why="Чтобы подключить партнёра">${icon('user')} Войти и подключить</button><button class="btn btn-sm btn-ghost" data-act="syncSetup">Через GitHub</button></div>`;
  return `<p class="fine" style="margin:0 0 10px">${ps.length ? 'С вами: ' + ps.map(m => esc(m.name || 'партнёр')).join(', ') + ' · ' + esc(cloudText()) : 'Отправьте партнёру код или ссылку — у него тоже должен быть аккаунт.'}</p>
    <div class="row"><button class="btn btn-sm btn-primary" data-act="cpairOpen" data-m="invite">${icon('link')} Пригласить</button><button class="btn btn-sm" data-act="cpairOpen" data-m="join">Ввести код</button>${ps.length ? `<button class="btn btn-sm" data-act="cpairOpen" data-m="menu">${icon('users')} Партнёры</button>` : ''}</div>
    <div class="srow" style="border:0;padding-bottom:0"><div class="srow-t"><b>Показывать вес и замеры</b><span>Партнёр увидит ваш вес тела и замеры. Фото не передаются никогда</span></div><button class="switch" role="switch" aria-checked="${shareBodyOn()}" aria-label="Показывать вес тела партнёру" data-act="toggleShareBody"></button></div>`;
}
async function accRun(sh, fn) {
  if (sh.busy) return; sh.busy = true; sh.err = ''; render();
  try { await fn(); } catch (e) { sh.err = authErr(e); sfx('locked'); buzz([20, 40, 20]); }
  finally { sh.busy = false; render(); }
}
// Enter in a field presses the main button of that form
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return; const f = e.target.closest('.acc-form'); if (!f) return; e.preventDefault(); const b = f.querySelector('.btn-primary,.btn-danger'); if (b && !b.disabled) b.click(); });
Object.assign(IN, { accF: el => { const sh = top(); if (sh) { sh[el.dataset.k] = el.value; if (sh.err) { sh.err = ''; const e = $('#sheet-root .acc-err'); if (e) e.remove(); } } } });
Object.assign(A, {
  accOpen: el => openSheet({ type:'acc', mode:accOf() ? 'me' : 'login', email:'', pass:'', busy:false, err:'', why:el && el.dataset && el.dataset.why || '' }),
  accMode: el => { const sh = top(); sh.mode = el.dataset.m; sh.err = ''; sh.sent = ''; sh.delc = false; sh.done = false; sh.cur = ''; sh.pass = ''; render(); },
  accEye: () => { const sh = top(); sh.eye = !sh.eye; render(); },
  accGoogle: () => { const sh = top(); accRun(sh, () => googleStart()); },
  accRelogin: () => { const sh = top(); const a = accOf(); sh.email = (a && a.email) || ''; if (a && a.prov === 'google') { accRun(sh, () => googleStart()); return; } signOut(); sh.mode = 'login'; render(); },
  accLogin: () => { const sh = top(), email = (sh.email || '').trim(), pass = sh.pass || '';
    if (!email) { sh.err = authErr({ code:'MISSING_EMAIL' }); render(); return; } if (!pass) { sh.err = authErr({ code:'MISSING_PASSWORD' }); render(); return; }
    accRun(sh, async () => { const res = await idt('signInWithPassword', { email, password:pass, returnSecureToken:true }); await afterSignIn(res, 'password', sh); }); },
  accSignup: () => { const sh = top(), email = (sh.email || '').trim(), pass = sh.pass || '';
    if (!email) { sh.err = authErr({ code:'MISSING_EMAIL' }); render(); return; } if (pass.length < 6) { sh.err = authErr({ code:'short' }); render(); return; }
    accRun(sh, async () => { const res = await idt('signUp', { email, password:pass, returnSecureToken:true }); await afterSignIn(res, 'password', sh, true); }); },
  accReset: () => { const sh = top(), email = (sh.email || '').trim(); if (!email) { sh.err = authErr({ code:'MISSING_EMAIL' }); render(); return; }
    accRun(sh, async () => { await idt('sendOobCode', { requestType:'PASSWORD_RESET', email, continueUrl:appUrl() }, true); sh.sent = email; }); },
  accSync: () => { cloudSync({ links:true, show:true }); render(); },
  accOut: () => { const sh = top(); if (!sh.outc) { sh.outc = true; render(); return; } signOut(); sh.outc = false; sh.mode = 'login'; toast('Вы вышли. Данные остались на телефоне'); render(); },
  accDel: () => { const sh = top(), a = accOf(); if (!a) return; if (!sh.delc) { sh.delc = true; render(); return; }
    accRun(sh, async () => {
      if (a.prov !== 'google') { const r = await idt('signInWithPassword', { email:a.email, password:sh.cur || '', returnSecureToken:true }); a.it = r.idToken; a.rt = r.refreshToken; a.exp = Date.now() + 3600e3; }
      else if (Date.now() - jwtAuthAt(a.it || '') > 4 * 60000) throw { code:'CREDENTIAL_TOO_OLD_LOGIN_AGAIN' };
      await deleteAccount(sh);
    }); },
  cpairOpen: el => {
    const m = el.dataset.m || 'menu', cur = top();
    if (!accOf()) { openSheet({ type:'acc', mode:'login', why:'Чтобы подключить партнёра', busy:false, err:'' }); return; }
    const sh = cur && cur.type === 'cpair' ? Object.assign(cur, { mode:m, err:'', busy:false, code:m === 'join' ? '' : cur.code }) : (openSheet({ type:'cpair', mode:m, code:'', err:'', busy:false }), top());
    if (m === 'invite' && !sh.code) { (async () => { try { sh.code = await cloudInvite(); } catch (e) { sh.err = authErr(e); } render(); })(); }
    render();
  },
  pairConnect: () => A.cpairOpen({ dataset:{ m:'invite' } }),
  cpairShare: async () => { const sh = top(); if (!sh || !sh.code) return; try { await navigator.share({ title:'Подход', text:`Давай тренироваться вместе в «Подходе». Код: ${fmtCode(sh.code)}`, url:appUrl() + '#join=' + sh.code }); } catch (e) { /* closed */ } },
  cpairCopy: async el => { try { await navigator.clipboard.writeText(el.dataset.v); toast('Ссылка скопирована'); } catch (e) { toast('Не получилось скопировать — перепишите код'); } },
  cpairJoin: () => { const sh = top(); accRun(sh, async () => { const name = await cloudJoin(sh.code); S.sheets = S.sheets.filter(s => s !== sh); toast(`Готово! Вы с ${name} теперь видите тренировки друг друга`); sfx('goal'); confetti(innerWidth / 2, innerHeight * .4, 80); }); },
  cpairUnlink: el => { const sh = top(), id = el.dataset.id; if (sh.un !== id) { sh.un = id; render(); return; } accRun(sh, async () => { await cloudUnlink(id); sh.un = null; toast('Партнёр отключён'); }); },
  welcomeLogin: () => openSheet({ type:'acc', mode:'login', email:'', pass:'', busy:false, err:'', why:'С возвращением' }),
});
SHEETS.news28 = () => `${sheetHead('Что нового', 'Версия ' + APP_VERSION)}<div class="sheet-body">
  <ul class="pr-list news">
    <li>${icon('cloud')}<span><b>Аккаунт</b> — вход через Google или по почте. Тренировки, программы, добавки и настройки хранятся в облаке: новый телефон — и всё на месте. Фото тела остаются только на телефоне</span></li>
    <li>${icon('users')}<span><b>Партнёр по коду</b> — без GitHub: отправьте ссылку или код, и вы видите тренировки, рекорды и чат друг друга</span></li>
    <li>${icon('key')}<span><b>Пароль</b> — можно сменить или восстановить по почте</span></li>
    <li>${icon('check')}<span>Аккаунт не обязателен: без него всё работает как раньше, без интернета</span></li>
  </ul>
</div><footer class="sheet-foot"><button class="btn" data-act="closeSheet">Позже</button><button class="btn btn-primary" data-act="accOpen">${icon('user')} Войти</button></footer>`;

/* ================= 2.9: sign-in is required, e-mail must be confirmed ================= */
const NEWS_FLAGS = ['v2seen', 'v22seen', 'v23seen', 'v24seen', 'v25seen', 'v26seen', 'v27seen', 'v271seen', 'v28seen'];
const verOk = a => !!a && !a.bad && a.ver !== 0;
const gateOk = () => {
  const owner=S.meta?.owners4?.[S.pid];
  return owner ? verOk(accOf()) && accOf().uid===owner : Object.values(accs()).some(verOk);
};
const gateSheet = () => S.sheets.find(s => s.gate);
const gateDone = () => { S.sheets = S.sheets.filter(s => !s.gate); };
const unverAcc = () => Object.values(accs()).find(a => a.ver === 0 && !a.bad);
const gateHead = (title, eyebrow = '') => `<header class="sheet-head"><div>${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h2 id="sheet-title">${title}</h2></div></header>`;
async function sendVerify(acc, force) {
  if (!force && acc.vs && Date.now() - acc.vs < 55000) return;
  acc.vs = Date.now(); saveMeta();
  await idt('sendOobCode', { requestType:'VERIFY_EMAIL', idToken:await accToken(acc), continueUrl:appUrl() }, true);
}
async function checkVerified(acc) {
  const j = await idt('lookup', { idToken:await accToken(acc) }), u = (j.users || [])[0];
  if (!u) throw { code:'relogin' };
  if (u.emailVerified) { acc.ver = 1; await accToken(acc, true); saveMeta(); return true; } // a fresh token carries the «verified» mark the cloud rules look for
  acc.ver = 0; saveMeta(); return false;
}
let vPoll = null;
function verifyWatch(on) { clearInterval(vPoll); vPoll = on ? setInterval(verifyTick, 4000) : null; }
async function verifyTick() {
  const a = unverAcc(); if (!a) { verifyWatch(false); return; }
  if (document.visibilityState !== 'visible' || navigator.onLine === false) return;
  try { if (await checkVerified(a)) { verifyWatch(false); await finishSignIn(true); } } catch (e) { /* try again in a moment */ }
}
async function verifyBoot() {
  for (const a of Object.values(accs())) {
    if (a.prov === 'google') { a.ver = 1; continue; }
    if (a.bad || a.ver === 1 || navigator.onLine === false) continue;
    try { if (!(await checkVerified(a))) { sendVerify(a).catch(() => {}); verifyWatch(true); } } catch (e) { if (e && e.code === 'relogin') a.bad = 1; }
  }
  saveMeta(); render();
}
async function finishSignIn(celebrate) {
  const m = ensureMeta(), a = Object.values(accs()).find(verOk), fresh = !curProf().name;
  if(verOk(accOf())) (m.owners4??={})[S.pid]=accOf().uid;
  if (fresh) { NEWS_FLAGS.forEach(k => { m[k] = true; }); if (!m.mode) m.mode = 'solo'; if (m.chatSeen == null) m.chatSeen = Date.now(); }
  saveMeta(); buzz([10, 40, 10]); sfx(celebrate ? 'goal' : 'quest'); gateDone();
  if (celebrate) { S.sheets.push({ type:'verified', key:uid() }); setTimeout(() => confetti(innerWidth / 2, innerHeight * .32, 120), 450); }
  render();
  await cloudSync({ first:true, links:true, show:true });
  const p = curProf();
  if (!p.name) { S.welcomed = true; S.sheets = S.sheets.filter(s => s.type !== 'welcome'); S.sheets.unshift({ type:'welcome', name:String((a && a.dn) || '').split(' ')[0].slice(0, 24), color:'lime', char:'cat', key:uid() }); applyAccent('lime'); toast('Почта подтверждена. Осталось познакомиться'); }
  else toast(fresh ? `С возвращением, ${p.name}! Данные загружены` : 'Аккаунт подключён — данные в облаке');
  if (S.pendingJoin) { const code = S.pendingJoin; S.pendingJoin = null; try { localStorage.removeItem('podhod-join'); } catch (e) { /* private mode */ } openSheet({ type:'cpair', mode:'join', code, busy:false, err:'' }); }
  render();
}
async function afterSignIn(res, prov, sh, isNew) {
  const m = ensureMeta(), u = res.localId;
  m.accs = m.accs || {};
  const other = Object.entries(m.accs).find(([pid, a]) => a.uid === u && pid !== S.pid)
    || Object.entries(m.owners4||{}).find(([pid,id])=>id===u&&pid!==S.pid);
  const owner=m.owners4?.[S.pid]||accOf()?.uid;
  if(!other && owner && owner!==u) throw {code:'wrongOwner'};
  if (other) switchProfile(other[0]);
  const pid = other ? other[0] : S.pid, old = m.accs[pid];
  if (old && old.uid !== u) { delete CL.st[old.uid]; KV.del('cs:' + old.uid); }
  const a = m.accs[pid] = { uid:u, email:res.email || (old && old.email) || '', prov, rt:res.refreshToken, it:res.idToken, exp:Date.now() + (+res.expiresIn || 3600) * 1000, dn:res.displayName || '' };
  if (prov === 'google' || res.emailVerified === true) a.ver = 1;
  else if (isNew) a.ver = 0;
  else { try { await checkVerified(a); } catch (e) { a.ver = 0; } }
  saveMeta();
  if (sh) { sh.busy = false; sh.pass = ''; sh.err = ''; }
  if (a.ver === 0) {
    const g = gateSheet() || sh || top();
    try { await sendVerify(a, !!isNew); } catch (e) { if (g) g.err = authErr(e); }
    if (g) { g.mode = 'verify'; g.gate = true; }
    verifyWatch(true); render(); return;
  }
  verifyWatch(false); await finishSignIn();
}
/* links from the e-mails: …/?mode=verifyEmail&oobCode=… and …/?mode=resetPassword&oobCode=… (if the action URL is set to the app in Firebase) */
async function authLink() {
  const q = new URLSearchParams(location.search), mode = q.get('mode'), oob = q.get('oobCode'); if (!mode || !oob) return;
  history.replaceState(null, '', appUrl() + (location.hash || ''));
  if (mode === 'verifyEmail') {
    try { await idt('update', { oobCode:oob }); toast('Почта подтверждена. Вернитесь в приложение и войдите'); verifyTick(); } catch (e) { toast(authErr(e)); }
  } else if (mode === 'resetPassword') {
    const g = gateSheet(), sh = { type:'acc', gate:!gateOk(), mode:'newpass', oob, pass:'', busy:false, err:'', key:uid() };
    if (g) Object.assign(g, sh, { key:g.key }); else S.sheets = [sh];
    render();
  }
}

const gateH = (t, e = '') => `<div class="gate-h">${e ? `<div class="eyebrow">${e}</div>` : ''}<h2 id="sheet-title">${t}</h2></div>`;
const accBody = sh => {
  const H = sh.gate ? gateH : sheetHead, a = sh.gate ? null : accOf(), pw = sh.eye ? 'text' : 'password', mode = sh.mode || 'login';
  const err = sh.err ? `<p class="acc-err" role="alert">${esc(sh.err)}</p>` : '', busy = sh.busy ? ' disabled aria-busy="true"' : '';
  if (mode === 'start') return `<div class="sheet-body"><ul class="gate-feats">${['Подходы, рекорды, прогресс', 'Напарник, который растёт вместе с вами', 'Данные в облаке — на любом телефоне'].map((t, i) => `<li><span class="num">0${i + 1}</span><span>${t}</span></li>`).join('')}</ul>
    <button class="btn btn-primary btn-lg btn-block" data-act="accMode" data-m="signup">Создать аккаунт</button>
    <button class="btn btn-g btn-lg btn-block" data-act="accGoogle"${busy}>${GLOGO} Продолжить с Google</button>
    ${err}<button class="link gate-has" data-act="accMode" data-m="login">У меня уже есть аккаунт</button></div>`;
  if (mode === 'verify') {
    const u = unverAcc(), cool = (sh.cool || 0) > Date.now();
    return `${H('Подтвердите почту', 'Последний шаг')}<div class="sheet-body">
      ${sh.gate ? '' : `<div class="ver-hero"><div class="ver-mate wait">${charSVG(charOf(curProf()), 'calm')}</div></div>`}
      <div class="hint">${icon('cloud')}<span>Мы отправили письмо на <b>${esc(u ? u.email : '')}</b>. Откройте ссылку в письме и вернитесь сюда — вход откроется сам. Письмо придёт от адреса noreply@podhod-5d27f.firebaseapp.com. Нет пару минут — загляните в «Спам» и «Промоакции».</span></div>
      ${err}<button class="btn btn-primary btn-block" style="margin-top:14px" data-act="accCheck"${busy}>${sh.busy ? 'Проверяем…' : 'Я подтвердил'}</button>
      <button class="btn btn-block" data-act="accResend"${cool || sh.busy ? ' disabled' : ''}>${cool ? 'Письмо отправлено' : 'Отправить письмо ещё раз'}</button>
      <button class="btn btn-ghost btn-block" data-act="accOut2">Другая почта</button></div>`;
  }
  if (mode === 'newpass') return `${H('Новый пароль', 'Восстановление')}<div class="sheet-body">${sh.done
    ? `<div class="hint">${icon('check')}<span>Пароль изменён. Теперь войдите с новым паролем.</span></div><button class="btn btn-primary btn-block" style="margin-top:14px" data-act="accMode" data-m="login">Войти</button>`
    : `<form class="acc-form" onsubmit="return false">${accField('acc-new', 'Новый пароль', 'pass', sh, { type:pw, ac:'new-password', eye:true, ek:'done', ph:'Не меньше 6 символов' })}${err}<button class="btn btn-primary btn-block" data-act="accNewPass"${busy}>${sh.busy ? 'Сохраняем…' : 'Сохранить пароль'}</button></form>`}</div>`;
  if (a && mode !== 'pass' && mode !== 'del') {
    return `${H('Аккаунт', esc(pname(curProf())))}<div class="sheet-body">
      <div class="acc-card"><span class="acc-ava" aria-hidden="true">${a.prov === 'google' ? GLOGO : icon('user')}</span><span class="acc-id"><b>${esc(a.email || 'Аккаунт')}</b><small>${a.prov === 'google' ? 'Вход через Google' : 'Вход по почте, почта подтверждена'}</small></span></div>
      <p class="acc-st${a.bad || CL.status === 'err' ? ' bad' : ''}" role="status">${icon(CL.status === 'sync' ? 'repeat' : 'cloud')} ${esc(cloudText())}</p>
      ${a.bad ? `<button class="btn btn-primary btn-block" data-act="accRelogin">Войти заново</button>` : `<button class="btn btn-block" data-act="accSync"${CL.busy ? ' disabled' : ''}>${icon('repeat')} Синхронизировать сейчас</button>`}
      <div class="hint" style="margin-top:14px">${icon('cloud')}<span><b>Что хранится в облаке:</b> тренировки, программы, добавки, вес и замеры, сундуки и гардероб, настройки. Войдите с другого телефона — всё появится там. <b>Фото тела остаются только на этом телефоне.</b></span></div>
      <div class="sblock"><div class="row">${a.prov !== 'google' ? `<button class="btn btn-sm" data-act="accMode" data-m="pass">${icon('key')} Сменить пароль</button>` : ''}<button class="btn btn-sm" data-act="accOut">${icon('logout')} ${sh.outc ? 'Точно выйти?' : 'Выйти'}</button><button class="btn btn-sm btn-danger-soft" data-act="accMode" data-m="del">${icon('trash')} Удалить аккаунт</button></div>
      <p class="fine" style="margin:10px 0 0">После выхода нужно будет войти снова. Данные на телефоне остаются.</p></div>
    </div>`;
  }
  if (a && mode === 'pass') return `${H('Смена пароля', esc(a.email))}<div class="sheet-body">${sh.sent
    ? `<div class="hint">${icon('check')}<span>Письмо отправлено на <b>${esc(sh.sent)}</b>. Откройте ссылку в письме, задайте новый пароль и войдите снова. Письма нет — загляните в «Спам».</span></div><button class="btn btn-block" style="margin-top:14px" data-act="accMode" data-m="me">Готово</button>`
    : `<p>Для безопасности пароль меняется по ссылке из письма. Мы отправим её на <b>${esc(a.email)}</b>.</p>${err}<button class="btn btn-primary btn-block" data-act="accPassMail"${busy}>${sh.busy ? 'Отправляем…' : 'Прислать письмо'}</button><button class="btn btn-ghost btn-block" data-act="accMode" data-m="me">Назад</button>`}</div>`;
  if (a && mode === 'del') {
    const fresh = Date.now() - jwtAuthAt(a.it || '') < 4 * 60000;
    return `${H('Удалить аккаунт', esc(a.email))}<div class="sheet-body">
      <p>Удалим аккаунт и всё, что хранится в облаке: тренировки, программы, добавки, вес. Партнёр перестанет видеть ваши тренировки. <b>На этом телефоне данные останутся</b>, но чтобы пользоваться приложением дальше, нужно будет создать аккаунт заново.</p>
      ${a.prov === 'google' && !fresh ? `<div class="hint">${icon('help')}<span>Для удаления Google просит подтвердить, что это вы. Войдите через Google ещё раз — и сразу удаляйте.</span></div><button class="btn btn-block" style="margin-top:12px" data-act="accGoogle">${GLOGO} Подтвердить через Google</button>`
        : `${a.prov === 'google' ? '' : accField('acc-dp', 'Пароль для подтверждения', 'cur', sh, { type:pw, ac:'current-password', eye:true, ek:'done' })}${err}<button class="btn btn-danger btn-block" style="margin-top:12px" data-act="accDel"${busy}>${sh.busy ? 'Удаляем…' : sh.delc ? 'Да, удалить навсегда' : 'Удалить аккаунт и облако'}</button>`}
      <button class="btn btn-ghost btn-block" data-act="accMode" data-m="me">Отмена</button></div>`;
  }
  if (mode === 'reset') return `${H('Восстановить пароль', 'Аккаунт')}<div class="sheet-body">${sh.sent
      ? `<div class="hint">${icon('check')}<span>Если такой аккаунт есть, письмо уже летит на <b>${esc(sh.sent)}</b>. Откройте ссылку из письма, задайте новый пароль и войдите. Письма нет пару минут — загляните в «Спам».</span></div><button class="btn btn-primary btn-block" style="margin-top:14px" data-act="accMode" data-m="login">Ко входу</button>`
      : `<form class="acc-form" onsubmit="return false">${accField('acc-email', 'Почта', 'email', sh, { type:'email', ac:'email', im:'email', ek:'send', ph:'name@mail.ru' })}${err}
        <button class="btn btn-primary btn-block" data-act="accReset"${busy}>${sh.busy ? 'Отправляем…' : 'Прислать ссылку'}</button><button class="btn btn-ghost btn-block" type="button" data-act="accMode" data-m="login">Назад</button></form>`}</div>`;
  const up = mode === 'signup';
  const intro = sh.gate ? `<p class="gate-intro">${up ? 'Создайте аккаунт: на вашу почту придёт письмо со ссылкой. Пока почта не подтверждена, приложение закрыто — так в нём только настоящие люди.' : 'Войдите или создайте аккаунт, чтобы пользоваться «Подходом». Данные не пропадут при смене телефона.'}</p>` : '';
  return `${H(up ? 'Создать аккаунт' : 'Вход', sh.why ? esc(sh.why) : sh.gate ? '' : 'Данные в облаке')}<div class="sheet-body">${intro}
    <button class="btn btn-block btn-g" data-act="accGoogle"${busy}>${GLOGO} ${up ? 'Создать через Google' : 'Войти через Google'}</button>
    <div class="or"><span>или по почте</span></div>
    <form class="acc-form" onsubmit="return false">
      ${accField('acc-email', 'Почта', 'email', sh, { type:'email', ac:'email', im:'email', ph:'name@mail.ru' })}
      ${accField('acc-pass', 'Пароль', 'pass', sh, { type:pw, ac:up ? 'new-password' : 'current-password', eye:true, ek:'go', ph:up ? 'Не меньше 6 символов' : '' })}
      ${err}<button class="btn btn-primary btn-block" data-act="${up ? 'accSignup' : 'accLogin'}"${busy}>${sh.busy ? (up ? 'Создаём…' : 'Входим…') : up ? 'Создать аккаунт' : 'Войти'}</button>
    </form>
    <div class="acc-links">${up ? `<button class="link" data-act="accMode" data-m="login">Уже есть аккаунт? Войти</button>` : `<button class="link" data-act="accMode" data-m="signup">Создать аккаунт</button><button class="link" data-act="accMode" data-m="reset">Забыли пароль?</button>`}</div>
    <p class="fine">Данные сохраняются в облаке (Google Firebase): новый телефон — и всё на месте. Фото тела в облако не попадают.</p>
  </div>`;
};
const GATE_SUB = 'Дневник тренировок';
const GATE_MARK = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M8 32h48M17 17v30M26 22v20M38 22v20M47 17v30"/></svg>';
const gateFrame = (sh, inner) => {
  const mode = sh.mode || 'login', start = mode === 'start', back = ['login', 'signup', 'reset'].includes(mode);
  return `<div class="gate-bg" aria-hidden="true"><i class="g1"></i><i class="g2"></i></div><div class="gate-wrap${start ? '' : ' compact'}">${back ? `<button class="gate-back" data-act="accMode" data-m="start" aria-label="Назад">${icon('back')}</button>` : ''}<div class="gate-hero"><div class="gate-mark">${GATE_MARK}</div>${start ? `<h1 id="sheet-title" class="gate-title">Подход</h1><p class="gate-sub">${GATE_SUB}</p>` : '<div class="gate-title sm" aria-hidden="true">Подход</div>'}</div>${inner}</div>`;
};
SHEETS.acc = sh => sh.gate ? gateFrame(sh, accBody(sh)) : accBody(sh);
SHEETS.verified = () => `${closeOnly()}<div class="sheet-body"><div class="ver-hero"><div class="ver-mate">${charSVG(charOf(curProf()), 'happy')}<span class="ver-check">${icon('check')}</span></div><h2 id="sheet-title" class="big-title">Почта подтверждена</h2><p>Теперь «Подход» ваш: данные сохраняются в облаке и ждут вас на любом телефоне.</p></div></div><footer class="sheet-foot"><button class="btn btn-primary btn-lg btn-block" data-act="closeSheet">Поехали</button></footer>`;
Object.assign(A, {
  accPassMail: () => { const sh = top(), a = accOf(); if (!a) return; accRun(sh, async () => { await idt('sendOobCode', { requestType:'PASSWORD_RESET', email:a.email, continueUrl:appUrl() }, true); sh.sent = a.email; }); },
  accNewPass: () => { const sh = top(); if ((sh.pass || '').length < 6) { sh.err = authErr({ code:'short' }); render(); return; } accRun(sh, async () => { await idt('resetPassword', { oobCode:sh.oob, newPassword:sh.pass }); sh.done = true; sh.pass = ''; sfx('set'); }); },
  accCheck: () => { const sh = top(), a = unverAcc(); if (!a) { render(); return; } accRun(sh, async () => { if (await checkVerified(a)) { verifyWatch(false); await finishSignIn(true); } else throw { code:'unver' }; }); },
  accResend: () => { const sh = top(), a = unverAcc(); if (!a) return; sh.cool = Date.now() + 60000; setTimeout(render, 60500); accRun(sh, async () => { await sendVerify(a, true); toast('Письмо отправлено ещё раз'); }); },
  accOut2: () => { Object.entries(accs()).forEach(([pid, a]) => { if (a.ver === 0) signOut(pid); }); verifyWatch(false); const g = gateSheet() || top(); if (g) { g.mode = 'signup'; g.err = ''; } render(); },
});

/* ================= 2.9: swipes like on an iPhone =================
   sheet: pull down, or swipe right, or swipe from the left edge → close
   main screens: swipe left / right → next / previous tab
   Not in fields, charts, scrolling strips, the rest bar, the chat composer or while a sign-in screen is shown. */
function swipeTab(dir) {
  if (S.view === 'editor' || S.sheets.length) return;
  const ids = tabsNow().map(t => t[0]), i = ids.indexOf(tabOf(S.view)), n = i < 0 ? null : ids[i + dir]; if (!n) return;
  buzz(6); sfx('tab'); go(n);
  if (!RM && !motionOn()) { const m = $('#main'); try { m.animate([{ transform:`translateX(${dir * 36}px)`, opacity:.35 }, { transform:'none', opacity:1 }], { duration:240, easing:'cubic-bezier(.2,.8,.2,1)' }); } catch (e) { /* no animations API */ } }
}
(() => {
  let t = null;
  const NOX = '#tabbar,input,textarea,select,[data-noswipe],.chart,.seg,.chips,.aw-strip,.grab,.sheet-head,.restbar,.composer,.rkrow,.swp';
  const blockedX = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.matches && e.matches(NOX)) return true; const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2) return true; } return false; };
  const scrolledY = (el, stop) => { for (let e = el; e && e !== stop && e !== document.body; e = e.parentElement) { if (e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollTop > 0) return true; } return false; };
  const snap = s => { if (!s) return; s.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; s.style.transform = ''; setTimeout(() => { s.style.transition = ''; }, 280); };
  document.addEventListener('touchstart', e => {
    const tp = top(); if (e.target.closest?.("[data-gym]") || e.touches.length !== 1 || (tp && tp.gate)) { t = null; return; }
    const p = e.touches[0];
    t = { x:p.clientX, y:p.clientY, at:performance.now(), el:e.target, mode:null, dx:0, dy:0, sheet:tp ? $('#sheet-root .sheet') : null };
  }, { passive:true });
  document.addEventListener('touchmove', e => {
    if (!t) return;
    const p = e.touches[0]; t.dx = p.clientX - t.x; t.dy = p.clientY - t.y;
    if (!t.mode) {
      const ax = Math.abs(t.dx), ay = Math.abs(t.dy); if (ax < 10 && ay < 10) return;
      if (t.sheet && t.dy > 0 && ay > ax * 1.2 && t.el.closest && t.el.closest('.sheet') && !t.el.closest('.grab,.sheet-head,input,textarea,select') && !scrolledY(t.el, t.sheet)) t.mode = 'down';
      else if (ax > ay * 1.8 && ax > 14) t.mode = t.dx > 0 && t.x < 24 ? 'edge' : blockedX(t.el) ? 'none' : 'h';
      else t.mode = 'none';
    }
    if (t.mode === 'down') { t.sheet.style.transition = 'none'; t.sheet.style.transform = `translateY(${Math.max(0, t.dy)}px)`; }
  }, { passive:true });
  document.addEventListener('touchend', () => {
    const s = t; t = null; if (!s || !s.mode || s.mode === 'none') return;
    const dt = Math.max(1, performance.now() - s.at), vx = Math.abs(s.dx) / dt, vy = s.dy / dt;
    if (s.mode === 'down') {
      if (s.dy > 110 || (s.dy > 40 && vy > .6)) { buzz(6); s.sheet.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; s.sheet.style.transform = 'translateY(105%)'; setTimeout(() => { if (top()) closeSheet(); }, 200); }
      else snap(s.sheet);
      return;
    }
    if (!(Math.abs(s.dx) > 80 || (Math.abs(s.dx) > 40 && vx > .5))) return;
    if (S.sheets.length) { if (s.dx > 0) { buzz(6); sfx('close'); closeSheet(); } return; }
    if (s.mode === 'h') swipeTab(s.dx < 0 ? 1 : -1);
  }, { passive:true });
  document.addEventListener('touchcancel', () => { if (t && t.mode === 'down') snap(t.sheet); t = null; }, { passive:true });
  /* pause the little animations while scrolling and behind sheets: less repainting, smoother scroll */
  let sc = 0; const root = document.documentElement;
  window.addEventListener('scroll', () => { if (!sc) root.classList.add('scr'); clearTimeout(sc); sc = setTimeout(() => { root.classList.remove('scr'); sc = 0; }, 160); }, { passive:true });
})();

/* ================= 2.9.4: glass tab bar — press and slide a finger along it, the lens follows and the screens flip live ================= */
(() => {
  const tb = $('#tabbar'); if (!tb) return;
  let st = null;
  const PAD = 4, geo = () => { const r = tb.getBoundingClientRect(), n = tb.querySelectorAll('.tab').length || 1; return { l:r.left + PAD, w:(r.width - 2 * PAD) / n, n }; };
  const idxAt = x => { const g = geo(); return Math.max(0, Math.min(g.n - 1, Math.floor((x - g.l) / g.w))); };
  const fracAt = x => { const g = geo(); return Math.max(0, Math.min(g.n - 1, (x - g.l) / g.w - .5)); };
  const go2 = () => { if (!st) return; st.raf = 0; const v = (tabsNow()[st.idx] || [])[0]; if (v && v !== tabOf(S.view)) go(v); };
  tb.addEventListener('pointerdown', e => {
    if ((e.pointerType === 'mouse' && e.button > 0) || !e.target.closest('.tab') || S.sheets.length) return;
    st = { id:e.pointerId, x0:e.clientX, moved:false, idx:idxAt(e.clientX), raf:0 };
    try { tb.setPointerCapture(e.pointerId); } catch (err) { /* capture unsupported */ }
    tb.style.setProperty('--ti', fracAt(e.clientX)); tb.classList.add('press'); buzz(4); sfx('lens', st.idx);
  });
  tb.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.moved && Math.abs(e.clientX - st.x0) > 6) st.moved = true;
    tb.style.setProperty('--ti', fracAt(e.clientX));
    const i = idxAt(e.clientX);
    if (i !== st.idx) { st.idx = i; buzz(5); sfx('lens', i); if (!st.raf) st.raf = requestAnimationFrame(go2); }
  });
  const end = e => {
    if (!st || e.pointerId !== st.id) return;
    const s = st; cancelAnimationFrame(s.raf); tb._sw = Date.now();
    if (e.type !== 'pointercancel') { const v = (tabsNow()[idxAt(e.clientX)] || [])[0]; if (v && (v !== S.view || !s.moved)) go(v); }
    st = null; tb.classList.remove('press'); moveInd(); requestAnimationFrame(moveInd);
  };
  tb.addEventListener('pointerup', end); tb.addEventListener('pointercancel', end);
  tb.addEventListener('contextmenu', e => { if (st) e.preventDefault(); });
  // the press already handled the tap — the click that follows must not do it twice
  tb.addEventListener('click', e => { if (tb._sw && Date.now() - tb._sw < 600 && e.detail > 0) { e.stopPropagation(); e.preventDefault(); } }, true);
})();

/* ================= data safety: daily copies on the phone, restore, error log ================= */
const SCHEMA = 4, SNAP_DAILY = 7, SNAP_SPECIAL = 4;
const SNAP_WHY = { day:'ежедневная', upd:'перед обновлением', pre:'перед возвратом', hand:'вручную' };
const snapIndex = async () => { const a = await KV.get('snaps'); return Array.isArray(a) ? a : []; };
async function snapNow(why = 'day') {
  try {
    flush(); syncCur();
    const data = {}; let w = 0;
    profiles().forEach(p => { const d = S.store[p.id] || {}; data[p.id] = { profile:d.profile || null, workouts:d.workouts || [] }; w += (d.workouts || []).length; });
    if (!w && why !== 'hand' && !Object.values(data).some(({profile:p})=>p&&(p.days4||p.body?.length||p.meas?.length||p.habits?.length||p.settings4))) return false;                       // nothing to protect yet
    const day = dayKey(Date.now()), id = why === 'day' ? day : `${day}-${why}-${Date.now().toString(36)}`;
    if(!await KV.set('snap:' + id, { at:Date.now(), v:APP_VERSION, w, meta:{ profiles:clean(profiles()) }, data:clean(data) })) return false;
    let idx = (await snapIndex()).filter(x => x.id !== id); idx.push({ id, at:Date.now(), w, why, v:APP_VERSION });
    idx.sort((a, b) => b.at - a.at);
    const daily = idx.filter(x => x.why === 'day'), special = idx.filter(x => x.why !== 'day');
    const keep = new Set([...daily.slice(0, SNAP_DAILY), ...special.slice(0, SNAP_SPECIAL)].map(x => x.id));
    for (const x of idx) if (!keep.has(x.id)) KV.del('snap:' + x.id);
    await KV.set('snaps', idx.filter(x => keep.has(x.id)));
    return true;
  } catch (e) { logErr('snapshot', e); return false; }
}
async function snapDaily() {
  const m = S.meta; if (!m) return;                              // a brand-new install has nothing to protect yet
  const upd = m.lastVer && m.lastVer !== APP_VERSION;
  if (upd) await snapNow('upd');
  const idx = await snapIndex();
  if (!idx.some(x => x.why === 'day' && x.id === dayKey(Date.now()))) await snapNow('day');
  if (m.lastVer !== APP_VERSION || m.schema !== SCHEMA) { m.lastVer = APP_VERSION; m.schema = SCHEMA; saveMeta(); }
}
async function snapRestore(id) {
  const s = await KV.get('snap:' + id); if (!s || !s.data) throw new Error('copy missing');
  await snapNow('pre');
  const m = ensureMeta(); (s.meta && s.meta.profiles || []).forEach(p => { if (p && p.id && !m.profiles.some(x => x.id === p.id)) m.profiles.push(p); });
  for (const [pid, d] of Object.entries(s.data)) { if (!m.profiles.some(p => p.id === pid)) continue; const cur = S.store[pid] || {}; S.store[pid] = { profile:d.profile || cur.profile || null, workouts:d.workouts || [], active:pid === S.pid ? null : cur.active || null }; await KV.set('p:' + pid, S.store[pid]); }
  saveMeta(); S.active = null; loadProfileData(); LDIRTY++; applyAccent(); schedulePush();
}
/* error log: never throws, throttled, kept on the phone only */
const ERRLOG = [];
function logErr(kind, e) {
  try {
    const m = ['TypeError','RangeError','SyntaxError','ReferenceError','NetworkError'].includes(e?.name)?e.name:'Ошибка '+kind;
    const st = (String(e?.stack||'').match(/(?:app|sw)\.js(?:\?v=[a-f0-9]+)?:\d+:\d+/g)||[]).slice(0,3).join(' | '), last=ERRLOG.at(-1);
    if (last && last.m === m && Date.now() - last.t < 3000) return;
    ERRLOG.push({ t:Date.now(), v:APP_VERSION, k:kind, m, st, view:S.view }); if (ERRLOG.length > 30) ERRLOG.shift();
    KV.set('errlog', ERRLOG);
    if (!S.errToast && !/Network|fetch|Load failed|net/i.test(m)) { S.errToast = true; toast('Произошёл сбой. Данные в безопасности: подробности в Настройках → Копии и журнал'); }
  } catch (x) { /* the logger must never fail */ }
}
window.addEventListener('error', e => logErr('error', e.error || e.message));
window.addEventListener('unhandledrejection', e => logErr('promise', e.reason));
const errReport = () => `Подход ${APP_VERSION} · ${new Date().toISOString()}\n${navigator.userAgent}\nэкран ${innerWidth}×${innerHeight}, тема ${document.documentElement.dataset.theme}/${document.documentElement.dataset.look}\n\n` + (ERRLOG.length ? ERRLOG.slice().reverse().map(x => `${new Date(x.t).toLocaleString('ru-RU')} [${x.k}] ${x.m}${x.st ? '\n  ' + x.st : ''} (экран ${x.view})`).join('\n') : 'Ошибок нет');
const fmtSnap = x => `${new Date(x.at).toLocaleDateString('ru-RU', { day:'numeric', month:'long' })}, ${new Date(x.at).toLocaleTimeString('ru-RU', { hour:'2-digit', minute:'2-digit' })}`;
SHEETS.snaps = sh => {
  const list = S.snapList || [];
  return `${sheetHead('Копии на телефоне', 'Защита данных')}<div class="sheet-body">
    <p class="fine" style="margin-top:0">Каждый день приложение само сохраняет копию тренировок и профиля прямо на телефоне (последние ${SNAP_DAILY} дней), а также перед обновлением. Если что-то пошло не так, любую копию можно вернуть. Фото тела в копии не входят.</p>
    ${list.length ? `<ul class="blist snap-list">${list.map(x => `<li><span class="sn-w"><b>${esc(fmtSnap(x))}</b><small>${esc(SNAP_WHY[x.why] || x.why)} · ${x.w} ${plural(x.w, ['тренировка', 'тренировки', 'тренировок'])}</small></span><button class="btn btn-sm ${sh.c === x.id ? 'btn-danger' : ''}" data-act="snapGo" data-id="${esc(x.id)}">${sh.c === x.id ? 'Точно вернуть?' : 'Вернуть'}</button></li>`).join('')}</ul>` : '<p class="muted">Копий пока нет: первая появится после первой тренировки.</p>'}
    ${sh.err ? `<p class="acc-err" role="alert">${esc(sh.err)}</p>` : ''}
    <div class="row" style="margin-top:14px"><button class="btn btn-primary" data-act="snapHand">Сделать копию сейчас</button></div>
    <p class="fine">Перед возвратом приложение само сохранит текущее состояние, так что вернуть можно и обратно.${accOf() ? ' Если вы вошли в аккаунт, облако может снова добавить более новые тренировки.' : ''}</p></div>`;
};
SHEETS.errs = () => `${sheetHead('Журнал ошибок', 'Для поддержки')}<div class="sheet-body">
  <p class="fine" style="margin-top:0">Журнал хранится только на телефоне. Если приложение вело себя странно, нажмите «Скопировать» и отправьте текст разработчику.</p>
  <pre class="errpre">${esc(errReport())}</pre>
  <div class="row" style="margin-top:12px"><button class="btn btn-primary" data-act="errCopy">Скопировать</button><button class="btn" data-act="errClear">Очистить</button></div></div>`;
Object.assign(A, {
  snapsOpen: async () => { S.snapList = await snapIndex(); openSheet({ type:'snaps', c:null, err:'' }); },
  snapHand: async () => { const ok = await snapNow('hand'); S.snapList = await snapIndex(); toast(ok ? 'Копия сохранена на телефоне' : 'Не получилось сохранить копию'); render(); },
  snapGo: async el => { const sh = top(), id = el.dataset.id; if (sh.c !== id) { sh.c = id; render(); return; }
    try { await snapRestore(id); S.snapList = await snapIndex(); S.sheets = []; toast('Данные возвращены из копии'); sfx('goal'); render(); } catch (e) { sh.err = 'Не получилось вернуть копию'; sh.c = null; logErr('restore', e); render(); } },
  errsOpen: () => openSheet({ type:'errs' }),
  errCopy: async () => { const t = errReport(); try { await navigator.clipboard.writeText(t); toast('Скопировано'); } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Скопировано'); } catch (e2) { toast('Не получилось скопировать'); } ta.remove(); } },
  errClear: () => { ERRLOG.length = 0; KV.set('errlog', ERRLOG); S.errToast = false; toast('Журнал очищен'); render(); },
});

/* ================= 3.0: ready-made programs and the weekly summary ================= */
const PRESETS = [
  { id:'full', name:'Фулбоди', sub:'2 тренировки, чередуются · 3 раза в неделю', lvl:'новичок', days:[
    ['Фулбоди А', [['squat', 3, '6-8'], ['bench', 3, '6-8'], ['row', 3, '8-10'], ['ohp', 2, '8-10'], ['plank', 3, '']]],
    ['Фулбоди Б', [['deadlift', 3, '5'], ['incline-db', 3, '8-10'], ['lat-pulldown', 3, '8-10'], ['lunge', 3, '10'], ['db-curl', 2, '10-12'], ['triceps-push', 2, '10-12']]]] },
  { id:'ul', name:'Верх / Низ', sub:'4 тренировки · 4 раза в неделю', lvl:'средний', days:[
    ['Верх А', [['bench', 4, '6-8'], ['row', 4, '8'], ['ohp', 3, '8-10'], ['lat-pulldown', 3, '10'], ['db-curl', 3, '10-12'], ['triceps-push', 3, '10-12']]],
    ['Низ А', [['squat', 4, '6-8'], ['rdl', 3, '8-10'], ['leg-press', 3, '10-12'], ['leg-curl', 3, '10-12'], ['calf', 4, '12-15'], ['plank', 3, '']]],
    ['Верх Б', [['incline-db', 4, '8-10'], ['pullup', 4, '6-10'], ['db-press', 3, '10'], ['cable-row', 3, '10-12'], ['lateral', 3, '12-15'], ['hammer', 3, '10-12']]],
    ['Низ Б', [['deadlift', 3, '5'], ['bulgarian', 3, '8-10'], ['hip-thrust', 3, '8-10'], ['leg-ext', 3, '12'], ['seated-calf', 4, '12-15'], ['cable-crunch', 3, '12']]]] },
  { id:'ppl', name:'Тяни-толкай-ноги', sub:'3 тренировки · 3 или 6 раз в неделю', lvl:'средний', days:[
    ['Толкай', [['bench', 4, '6-8'], ['ohp', 3, '8-10'], ['incline-db', 3, '8-10'], ['lateral', 4, '12-15'], ['triceps-push', 3, '10-12'], ['overhead-ext', 3, '10-12']]],
    ['Тяни', [['row', 4, '8'], ['lat-pulldown', 4, '8-10'], ['cable-row', 3, '10-12'], ['face-pull', 3, '12-15'], ['db-curl', 3, '10-12'], ['hammer', 3, '10-12']]],
    ['Ноги', [['squat', 4, '6-8'], ['rdl', 3, '8-10'], ['leg-press', 3, '10-12'], ['leg-curl', 3, '10-12'], ['calf', 4, '12-15'], ['plank', 3, '']]]] },
  { id:'glutes', name:'Ягодицы и ноги', sub:'2 тренировки · акцент на ягодицы', lvl:'любой', days:[
    ['Ягодицы А', [['hip-thrust', 4, '8-12'], ['rdl', 3, '10'], ['bulgarian', 3, '10'], ['hip-abd', 3, '15'], ['calf', 3, '15']]],
    ['Ягодицы Б', [['squat', 3, '8-10'], ['step-up', 3, '10'], ['machine-thrust', 3, '12'], ['leg-curl', 3, '12'], ['cable-abd', 3, '15']]]] },
  { id:'home', name:'Дома без снаряжения', sub:'1 тренировка · 3 раза в неделю', lvl:'новичок', days:[
    ['Дома', [['pushup', 4, '8-15'], ['split-squat', 3, '10-12'], ['glute-bridge', 3, '15'], ['pike-pushup', 3, '8-10'], ['dead-bug', 3, '10'], ['plank', 3, '']]]] },
];
SHEETS.presets = sh => `${sheetHead('Готовые программы', 'Одним нажатием')}<div class="sheet-body">
  <p class="fine" style="margin-top:0">Выберите набор: он появится в ваших программах. Подходы, повторы и упражнения потом меняются как обычно.</p>
  <button class="pan-quick" data-act="panOpen"><span><b>Пантера</b><small>Пн · Вт · Чт · Пт — верх и низ</small></span>${icon('chevron')}</button>
  <div class="preset-list">${PRESETS.map(p => { const open = sh.o === p.id;
    return `<div class="preset${open ? ' open' : ''}"><button class="preset-h" data-act="presetToggle" data-id="${p.id}" aria-expanded="${open}"><span><b>${esc(p.name)}</b><small>${esc(p.sub)} · ${esc(p.lvl)}</small></span>${icon('chevron')}</button>${open ? `<div class="preset-b">${p.days.map(([n, items]) => `<div class="preset-d"><b>${esc(n)}</b><ol>${items.map(([id, s, r]) => `<li>${esc(exById(id).name)} <span>${r ? s + '×' + r : s + ' ' + plural(s, ['подход', 'подхода', 'подходов'])}</span></li>`).join('')}</ol></div>`).join('')}<button class="btn btn-primary btn-block" data-act="presetAdd" data-id="${p.id}">Добавить в мои программы</button></div>` : ''}</div>`; }).join('')}</div></div>`;
/* weekly summary */
function weekStats(ws) {
  const we = addDays(ws, 7), list = S.workouts.filter(w => w.start >= ws && w.start < we), st = agg(list), prs = D.prEvents.filter(p => p.start >= ws && p.start < we), exs = {}, mus = {};
  list.forEach(w => workSets(w, (e, s, x) => { exs[x.ex] = (exs[x.ex] || 0) + 1; mus[e.muscle] = (mus[e.muscle] || 0) + 1; }));
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  return { ws, we, list, st, prs, topEx:top(exs), topM:top(mus), goal:S.profile.goal || 3 };
}
SHEETS.weekrep = sh => {
  const w = weekStats(sh.w), p = weekStats(addDays(sh.w, -7)), first = S.workouts.length ? weekStart(S.workouts[S.workouts.length - 1].start) : sh.w, live = sh.w >= weekStart(Date.now());
  const d1 = new Date(sh.w), d2 = new Date(addDays(sh.w, 6)), lbl = `${d1.getDate()}${d1.getMonth() !== d2.getMonth() ? ' ' + MON_GEN[d1.getMonth()] : ''} – ${d2.getDate()} ${MON_GEN[d2.getMonth()]}`;
  const dl = (x, y) => !y ? '' : `<small class="${x >= y ? 'up' : 'down'}">${x >= y ? '+' : '−'}${Math.abs(Math.round((x - y) / y * 100))}%</small>`;
  const kpi = (l, v, f, pv) => `<div><b>${f(v)}</b><span>${l}</span>${pv != null && !live ? dl(v, pv) : ''}</div>`;
  const nav = `<div class="sup-day" style="margin:0 0 12px"><button class="icon-btn" data-act="weekShift" data-d="-1" aria-label="Предыдущая неделя"${sh.w <= first ? ' disabled' : ''}>${icon('back')}</button><b>${lbl}</b><button class="icon-btn" data-act="weekShift" data-d="1" aria-label="Следующая неделя"${live ? ' disabled' : ''}>${icon('chevron')}</button></div>`;
  if (!w.list.length) return `${sheetHead('Итоги недели')}<div class="sheet-body">${nav}<div class="empty"><h3>На этой неделе тренировок нет</h3><p>Итоги появятся после первой тренировки недели.</p></div></div>`;
  const met = w.list.length >= w.goal, lag = lagMuscles()[0];
  return `${sheetHead('Итоги недели', esc(pname(curProf())))}<div class="sheet-body">${nav}
    <div class="kv k4 rep">${kpi('тренировок', w.list.length, v => nf(v, 0), p.list.length)}${kpi('тоннаж', w.st.vol, ton, p.st.vol)}${kpi('подходов', w.st.sets, v => nf(v, 0), p.st.sets)}${kpi('рекордов', w.prs.length, v => nf(v, 0), null)}</div>
    ${live ? '<p class="fine" style="margin:8px 0 0">Неделя ещё идёт — сравнение с прошлой появится, когда она закончится.</p>' : ''}
    <ul class="pr-list news" style="margin-top:14px">
      <li>${icon(met ? 'check' : 'target')}<span><b>${met ? 'Цель недели выполнена' : `До цели ${w.goal - w.list.length} ${plural(w.goal - w.list.length, ['тренировка', 'тренировки', 'тренировок'])}`}</b> · ${w.list.length} из ${w.goal}</span></li>
      ${w.topEx ? `<li>${icon('repeat')}<span><b>Главное упражнение:</b> ${esc(exById(w.topEx[0]).name)} — ${w.topEx[1]} ${plural(w.topEx[1], ['подход', 'подхода', 'подходов'])}</span></li>` : ''}
      ${w.topM ? `<li>${icon('flame')}<span><b>Больше всего:</b> ${MUSCLES[w.topM[0]] || w.topM[0]}</span></li>` : ''}
      ${lag ? `<li>${icon('up')}<span><b>Чего не хватило:</b> ${MUS[lag[0]][0].toLowerCase()} — ${nf(lag[1], 1)} подх. в неделю в среднем за месяц</span></li>` : ''}
    </ul>
    ${w.prs.length ? `<div class="sblock" style="border:0;padding-bottom:0"><b>Рекорды недели</b><ul class="prs">${w.prs.slice(0, 6).map(x => { const e = exById(x.ex); return `<li><span class="d">${dShort(x.start)}</span><span class="nv"><span class="n">${esc(e.name)}</span><span class="v">${esc(setLong(x.set, e.kind))}</span></span></li>`; }).join('')}</ul></div>` : ''}
  ${live && aiOn() && w.list.length ? `<button class="btn btn-block" style="margin-top:14px" data-act="coachWeek">${icon('spark')} Разобрать с ИИ-тренером</button>` : ''}
  </div>`;
};
function weekBanner() {
  const dow = new Date(Date.now()).getDay(); if (dow !== 1 && dow !== 2) return '';
  const pw = addDays(weekStart(Date.now()), -7), k = dayKey(pw), m = S.meta || {};
  if (m.wkSeen === k || !S.workouts.some(w => w.start >= pw && w.start < weekStart(Date.now()))) return '';
  const st = weekStats(pw);
  return `<div class="banner"><div class="banner-t">${icon('progress')}<span><b>Итоги прошлой недели.</b> ${st.list.length} ${plural(st.list.length, ['тренировка', 'тренировки', 'тренировок'])}, ${ton(st.st.vol)}${st.prs.length ? `, рекордов: ${st.prs.length}` : ''}</span></div><div class="banner-a"><button class="btn btn-sm btn-primary" data-act="weekOpen" data-w="${pw}">Открыть</button><button class="btn btn-sm btn-ghost" data-act="weekHide" data-w="${pw}" aria-label="Скрыть">${icon('x')}</button></div></div>`;
}
Object.assign(A, {
  presetsOpen: () => openSheet({ type:'presets', o:null }),
  presetToggle: el => { const sh = top(); sh.o = sh.o === el.dataset.id ? null : el.dataset.id; render(); },
  presetAdd: el => {
    const p = PRESETS.find(x => x.id === el.dataset.id); if (!p) return;
    const have = new Set(S.profile.templates.map(t => t.name)), uniq = n => { let r = n, i = 2; while (have.has(r)) r = n + ' ' + i++; have.add(r); return r; };
    p.days.forEach(([n, items]) => S.profile.templates.push({ id:uid(), name:uniq(n), items:items.map(([ex, sets, reps]) => ({ ex, sets, reps })) }));
    saveProfile(); S.sheets = []; sfx('goal'); toast(`Добавлено программ: ${p.days.length}`); render();
  },
  weekOpen: el => { const w = el && el.dataset && el.dataset.w ? +el.dataset.w : weekStart(Date.now()); if (el && el.dataset && el.dataset.w) { ensureMeta().wkSeen = dayKey(w); saveMeta(); } openSheet({ type:'weekrep', w }); },
  weekHide: el => { ensureMeta().wkSeen = dayKey(+el.dataset.w); saveMeta(); render(); },
  weekShift: el => { const sh = top(); sh.w = addDays(sh.w, 7 * +el.dataset.d); render(); },
});
/* ================= 3.1: habits, tab «Путь», «Герой», «Ещё», «Сегодня» as one plan =================
   habits live in the private profile:
     habits : [{ id, name, ic, cat, d (0..2), days:[0..6]|[], off, ar, auto:'workout'|'supp'|'', ts }]
     hlog   : { 'YYYY-MM-DD': { habitId: xpGivenWhenTicked } }   — xp is fixed at the moment of the tick, so edits and deletes never rewrite history
     hfull  : ['YYYY-MM-DD', …]                                  — days when every habit due that day was done
   xp: a tick gives 5/10/15 by difficulty, at most HAB_CAP a day, +HAB_FULL for a full day. Automatic habits give 0 (the workout or the supplements already pay). */
const HAB_CATS = [['s', 'Сила', '#D96B5F'], ['v', 'Выносливость', '#E3A857'], ['d', 'Дисциплина', '#8FA8C8'], ['r', 'Разум', '#A78BD6'], ['c', 'Спокойствие', '#6FBFA5'], ['z', 'Достаток', '#D8C45F']];
const HAB_DIFF = [['Лёгкая', 5], ['Средняя', 10], ['Трудная', 15]];
const HAB_ICONS = ['check', 'flame', 'heart', 'sun', 'moon', 'target', 'star', 'spark', 'clock', 'pill', 'note', 'sound', 'today', 'trophy', 'shield', 'body'];
const HAB_CAP = 40, HAB_FULL = 10;
const HAB_QUICK = [['Вода 2 литра', 'heart', 'v', 0], ['Чтение 20 минут', 'note', 'r', 1], ['Прогулка 30 минут', 'sun', 'v', 1], ['Растяжка', 'body', 'v', 0], ['Без сахара', 'flame', 'd', 2], ['Сон до 23:00', 'moon', 'c', 1], ['Медитация 10 минут', 'spark', 'c', 1], ['Дневник', 'note', 'c', 0], ['Учёба 30 минут', 'target', 'r', 1], ['Отложить деньги', 'box', 'z', 1]];
const HAB_AUTO = [['', 'Вручную'], ['workout', 'По тренировке'], ['supp', 'По добавкам']];
const habCat = k => HAB_CATS.find(c => c[0] === k) || HAB_CATS[2];

function habDue(h, day) {
  if (!h || h.off || h.ar || swHid(h.id)) return false;
  if (h.ts && day < startOfDay(h.ts)) return false;
  if (Array.isArray(h.days) && h.days.length && !h.days.includes(new Date(day).getDay())) return false;
  return true;
}
function habDay(p, day) {
  const due = (p.habits || []).filter(h => habDue(h, day)), t = (p.hlog || {})[dayKey(day)] || {};
  const done = due.filter(h => t[h.id] != null).length;
  return { due, taken:t, done, full:due.length > 0 && done === due.length };
}
const habDayXP = t => Math.min(HAB_CAP, Object.values(t || {}).reduce((a, v) => a + (+v || 0), 0));
function habXP(p) {
  let n = 0; const l = p.hlog || {};
  for (const k in l) n += habDayXP(l[k]);
  return n + (Array.isArray(p.hfull) ? p.hfull.length : 0) * HAB_FULL;
}
const habShared = p => habXP(p); // the partner only gets one number
const habTodayXP = (p, day) => { const k = dayKey(day); return habDayXP((p.hlog || {})[k]) + ((p.hfull || []).includes(k) ? HAB_FULL : 0); };
function habFullFix(p, day) {
  const k = dayKey(day), st = habDay(p, day), f = new Set(p.hfull || []);
  if (st.full) f.add(k); else f.delete(k);
  p.hfull = [...f].sort();
}
function habToggle(id, day) {
  const p = S.profile, h = p.habits.find(x => x.id === id); if (!h || h.auto) return null;
  const k = dayKey(day), t = p.hlog[k] || (p.hlog[k] = {}), on = t[id] == null;
  if (on) t[id] = HAB_DIFF[h.d || 0][1]; else delete t[id];
  if (!Object.keys(t).length) delete p.hlog[k];
  Daily.stamp(p,k,'tick_'+id,on?t[id]:false);
  Daily.stamp(p,k,'time_h'+id,on?Daily.clock(p).time:null);
  habFullFix(p, day);
  const full = habDay(p, day).full;
  saveProfile();
  return { on, full };
}
function habAutoOk(h, day, trained) {
  if (h.auto === 'workout') return trained.has(dayKey(day));
  if (h.auto === 'supp') return (S.profile.supps || []).length > 0 && supDay(S.profile, day).full;
  return false;
}
// automatic habits follow the real data of the last week; idempotent, called from derive()
function habSyncAuto() {
  const p = S.profile; if (!p || !Array.isArray(p.habits) || !p.habits.some(h => h.auto)) return;
  const today = startOfDay(Date.now()), from = addDays(today, -8), trained = new Set(); // the days with a workout, found in one pass
  for (const w of S.workouts) if (w.start >= from) trained.add(dayKey(w.start));
  for (let i = 0; i < 8; i++) {
    const day = addDays(today, -i), k = dayKey(day); let chg = false;
    p.habits.forEach(h => {
      if (!h.auto) return;
      const t = p.hlog[k] || (p.hlog[k] = {}), has = t[h.id] != null, ok = habDue(h, day) && habAutoOk(h, day, trained);
      if (ok && !has) { t[h.id] = 0; chg = true; } else if (!ok && has) { delete t[h.id]; chg = true; }
      if (!Object.keys(t).length) delete p.hlog[k];
    });
    if (chg) habFullFix(p, day);
  }
}
function habStreak(p, h, now = Date.now()) {
  const start = h.ts ? startOfDay(h.ts) : 0, L = p.hlog || {}, done = d => { const t = L[dayKey(d)]; return !!t && t[h.id] != null; };
  let day = startOfDay(now), n = 0;
  if (!done(day)) day = addDays(day, -1); // today is still in progress
  for (let i = 0; i < 800 && day >= start; i++) { if (done(day)) n++; else if (habDue(h, day)) break; day = addDays(day, -1); }
  return n;
}
function habFullStreak(p, now = Date.now()) {
  const full = new Set(p.hfull || []); if (!full.size) return 0;
  const first = keyDay([...full].sort()[0]); let day = startOfDay(now), n = 0;
  if (!full.has(dayKey(day))) day = addDays(day, -1);
  for (let i = 0; i < 800 && day >= first; i++) { const k = dayKey(day); if (full.has(k)) n++; else if ((p.habits || []).some(h => habDue(h, day))) break; day = addDays(day, -1); }
  return n;
}
// cloud / second phone: add what the other phone has, never remove
function habMerge(l, r) {
  const have = new Set(l.habits.map(o => o.id)); r.habits.forEach(o => { if (!have.has(o.id)) l.habits.push(o); });
  Object.entries(r.hlog || {}).forEach(([k, v]) => { if (v && typeof v === 'object') l.hlog[k] = Object.assign({}, v, l.hlog[k] || {}); });
  l.hfull = [...new Set([...(l.hfull || []), ...(r.hfull || [])])].sort();
}
const habSub = (p, h, day) => {
  const parts = [habCat(h.cat)[1]], n = habStreak(p, h, day === startOfDay(Date.now()) ? Date.now() : addDays(day, 1) - 1);
  if (n >= 2) parts.push(`${n} ${plural(n, ['день', 'дня', 'дней'])} подряд`);
  if (h.auto) parts.push(h.auto === 'workout' ? 'по тренировке' : 'по добавкам'); else parts.push('+' + HAB_DIFF[h.d || 0][1]);
  if (Array.isArray(h.days) && h.days.length && h.days.length < 7) parts.push(WD_ORDER.filter(d => h.days.includes(d)).map(d => WD[d]).join(', '));
  return parts.join(' · ');
};
const habDots = (p, h, day) => Array.from({ length:7 }, (_, i) => {
  const d = addDays(day, i - 6), t = (p.hlog || {})[dayKey(d)], on = !!t && t[h.id] != null;
  return `<i class="${on ? 'on' : habDue(h, d) && d < day ? 'miss' : ''}"></i>`;
}).join('');

/* ---------- the plan of the day ---------- */
function dayPlan() {
  const p = S.profile, today = startOfDay(Date.now()), k = dayKey(today), hs = habDay(p, today), ss = p.supps.length ? supDay(p, today) : { due:[], done:0, full:false };
  const planned = !!(p.plan && p.plan[new Date(today).getDay()] && p.templates.some(t => t.id === p.plan[new Date(today).getDay()]));
  const trained = S.workouts.some(w => dayKey(w.start) === k), wk = (planned || trained) ? 1 : 0;
  const xp = habTodayXP(p, today) + S.workouts.filter(w => dayKey(w.start) === k).reduce((a, w) => a + workoutXP(w, D), 0) + (ss.full ? 10 : 0);
  return { total:hs.due.length + ss.due.length + wk, done:hs.done + ss.done + (trained ? wk : 0), xp, habits:hs };
}
const ringSVG = (pct, sz = 58, w = 6) => { const r = (sz - w) / 2, c = 2 * Math.PI * r; return `<svg class="dring" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${w}"/><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * Math.max(0, Math.min(100, pct)) / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${sz / 2} ${sz / 2})"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" class="dring-t">${Math.round(pct)}%</text></svg>`; };
function dayCardHTML() {
  const pl = dayPlan(); if (!pl.total) return '';
  return `<section class="day-card${pl.done >= pl.total ? ' full' : ''}" aria-label="Сегодня: выполнено ${pl.done} из ${pl.total}">${ringSVG(pl.done / pl.total * 100)}<div class="dc-t"><b>${pl.done} из ${pl.total}</b><span>${pl.done >= pl.total ? 'день закрыт' : 'за сегодня'}${pl.xp ? ` · +${pl.xp} XP` : ''}</span></div></section>`;
}
function heroMini() {
  const L = levelOf(totalXP()), kind = charOf(curProf()), m = moodNow(), mt = mateOf(S.profile, S.workouts);
  if (S.ateAt && !S.sheets.length) { S.eatUntil = Date.now() + 2600; S.ateAt = 0; const fd = S.wasHungry; S.wasHungry = false; setTimeout(() => sfx(fd ? 'fed' : 'nom'), 300); }
  if (S.profile.chest && !S.sheets.length && (S.profile.chest.rk == null || L.rank > S.profile.chest.rk)) setTimeout(() => { const nr = rankSync(); if (nr != null && !S.sheets.length) { openSheet({ type:'rankup', r:nr }); sfx('rank'); confetti(innerWidth / 2, innerHeight * .35, 110); } else render(); }, 0);
  return `<button class="hmini" data-act="nav" data-v="hero" aria-label="Герой: ${esc(L.title)}, уровень ${L.k}">${charSVG(kind, m.mood, { stage:mt.stage.k, gear:mt.gear })}<span class="hm-t"><b>${esc(L.title)}</b><span class="lvl-bar"><i style="width:${L.pct.toFixed(1)}%"></i></span></span><span class="lvl-xp">${L.cur}/${L.need} XP</span></button>`;
}
function habCardHTML() {
  const p = S.profile, today = startOfDay(Date.now()), live = p.habits.filter(h => !h.ar && !h.off);
  if (!live.length) return `<section class="sec"><div class="sec-head"><h2 class="h2">Привычки</h2></div><button class="prog prog-new hab-new" data-act="nav" data-v="path">${icon('plus')}<span>Добавьте первую привычку</span><small>Вода, чтение, сон — отмечайте и растите серию</small></button></section>`;
  const st = habDay(p, today); if (!st.due.length) return '';
  const rows = st.due.map(h => habRow(p, h, today, st.taken[h.id] != null)).join('');
  return `<section class="sec" data-key="hab-card"><div class="sec-head"><h2 class="h2">Привычки · ${st.done} из ${st.due.length}</h2><button class="btn btn-sm btn-ghost" data-act="nav" data-v="path">Все ${icon('chevron')}</button></div><div class="panel sup-list hab-list">${rows}</div></section>`;
}
function habRow(p, h, day, on, sw) {
  const c = habCat(h.cat), row = `<div class="sup-row hab-row${on ? ' on' : ''}" data-key="hb-${esc(h.id)}" style="--hc:${c[2]}"><button class="sup-check" data-act="habTake" data-id="${esc(h.id)}" data-day="${day}" aria-pressed="${on}"${h.auto ? ' disabled' : ''} aria-label="${h.auto ? 'Отмечается само' : on ? 'Отменить' : 'Сделал'}: ${esc(h.name)}">${icon(on ? 'check' : h.ic || 'check')}</button><button class="sup-main" data-act="habEdit" data-id="${esc(h.id)}" aria-label="Изменить: ${esc(h.name)}"><b>${esc(h.name)}</b><small>${esc(habSub(p, h, day))}</small></button><span class="hab-dots" aria-hidden="true">${habDots(p, h, day)}</span></div>`;
  return sw ? swOpen('h', h.id) + row + swClose() : row;
}

/* ---------- tab «Путь» ---------- */
function viewPath() {
  const head = headHTML('Путь', `${icon('repeat')} Привычки`);
  if (!ready()) return head + loadingHTML();
  const p = S.profile, today = startOfDay(Date.now()), hs = p.habits.filter(h => !h.ar && !swHid(h.id));
  if (!hs.length) {
    return `${head}<div class="empty sup-empty"><h3>Первая привычка</h3><p>Вода, чтение, сон, растяжка — всё, что хотите делать каждый день. Отмечайте галочкой, растите серию, получайте опыт и прокачивайте героя. Привычки видите только вы.</p></div>
      <section class="sec"><div class="sec-head"><h2 class="h2">Быстрый старт</h2></div><div class="sup-quick">${HAB_QUICK.map(([n, ic], i) => `<button class="chip" data-act="habQuick" data-i="${i}">${icon(ic)} ${esc(n)}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block" style="margin-top:14px" data-act="habNew">${icon('plus')} Своя привычка</button></section>`;
  }
  const day = Math.max(addDays(today, -6), Math.min(today, S.habDay || today)), st = habDay(p, day), streak = habFullStreak(p), pct = st.due.length ? st.done / st.due.length * 100 : 0;
  const lbl = day === today ? 'Сегодня' : day === addDays(today, -1) ? 'Вчера' : `${WD_FULL[new Date(day).getDay()]}, ${dayMonth(day)}`;
  const live = hs.filter(h => !h.off && !st.due.includes(h)), paused = hs.filter(h => h.off);
  const off = (h, ic) => `<div class="sup-row off hab-row" data-key="hx-${esc(h.id)}"><span class="sup-check" aria-hidden="true">${icon(ic)}</span><button class="sup-main" data-act="habEdit" data-id="${esc(h.id)}"><b>${esc(h.name)}</b><small>${ic === 'moon' ? 'не в этот день' : 'на паузе'}</small></button></div>`;
  return `${head}
    <div class="sup-day"><button class="icon-btn" data-act="habDayShift" data-d="-1" aria-label="Предыдущий день"${day <= addDays(today, -6) ? ' disabled' : ''}>${icon('back')}</button><b>${lbl}</b><button class="icon-btn" data-act="habDayShift" data-d="1" aria-label="Следующий день"${day >= today ? ' disabled' : ''}>${icon('chevron')}</button></div>
    <section class="panel sup-sum${st.full ? ' full' : ''}"><div class="sup-sum-top"><div class="hs"><b>${st.done}<small>/${st.due.length}</small></b><span>сделано</span></div><div class="hs"><b>${icon('flame')}${streak}</b><span>${plural(streak, ['день', 'дня', 'дней'])} подряд</span></div><div class="hs"><b>+${habTodayXP(p, day)}</b><span>XP за день</span></div></div>
      <span class="q-bar"><i style="width:${pct.toFixed(1)}%"></i></span>${st.full ? `<p class="sup-done">${icon('check')} Все привычки ${day === today ? 'на сегодня' : 'этого дня'} выполнены</p>` : !st.due.length ? '<p class="sup-done muted">В этот день привычек по плану нет</p>' : ''}</section>
    ${st.due.length ? `<section class="sec" data-key="hab-due"><div class="sec-head"><h2 class="h2">По плану</h2><span class="h2">${st.done}/${st.due.length}</span></div><div class="panel sup-list hab-list">${st.due.map(h => habRow(p, h, day, st.taken[h.id] != null, true)).join('')}</div></section>` : ''}
    ${live.length || paused.length ? `<section class="sec" data-key="hab-rest"><div class="sec-head"><h2 class="h2">Остальные</h2></div><div class="panel sup-list">${live.map(h => off(h, 'moon')).join('')}${paused.map(h => off(h, 'snow')).join('')}</div></section>` : ''}
    <div class="row sup-actions"><button class="btn btn-add" data-act="habNew">${icon('plus')} Добавить</button></div>
    <h3>Устойчивость · 7 / 30 / 90 дней</h3>${hs.map(DayUI.habits).join('')}
    ${hs.filter(h=>!h.off).length>=3?'<p class="fine">Сначала закрепите текущие привычки. Новую можно добавить позже.</p>':''}
    <p class="fine">Привычки видите только вы — партнёру уходит лишь общий опыт. Сделанная привычка даёт 5, 10 или 15 XP (не больше ${HAB_CAP} в день), полный день — ещё +${HAB_FULL}.</p>`;
}

/* ---------- tab «Герой» ---------- */
function viewHero() {
  const head = headHTML('Герой', `${icon('shield')} Уровень и напарник`);
  if (!ready()) return head + loadingHTML();
  return `${head}${hungerHTML()}${heroHTML()}${questsHTML()}
    <section class="sec"><div class="more-list"><button class="more-row" data-act="awards">${icon('trophy')}<span><b>Достижения</b><small>Награды за серии, рекорды и дисциплину</small></span>${icon('chevron')}</button></div></section>`;
}

/* ---------- tab «Ещё» ---------- */
function viewMore() {
  const head = headHTML('Ещё', `${icon('more')} Разделы и настройки`);
  if (!ready()) return head + loadingHTML();
  const n = chatUnread();
  const row = (act, v, ic, t, sub, badge) => `<button class="more-row" data-act="${act}"${v ? ` data-v="${v}"` : ''}>${icon(ic)}<span><b>${t}</b><small>${sub}</small></span>${badge ? `<i class="cnt" aria-label="${badge} непрочитанных">${badge > 9 ? '9+' : badge}</i>` : ''}${icon('chevron')}</button>`;
  return `${head}<section class="sec"><div class="more-list">
    ${pairOn() ? row('nav', 'chat', 'chat', 'Чат', 'Переписка с партнёром', n) : ''}
    ${row('nav','nutrition','plus','Питание','Продукты, блюда и дневник')}
    ${row('nav','insights','today','Динамика','Вес, самочувствие, обзор недели')}
    ${row('open4','settings','settings','Мой план','Расписание, цели и уведомления')}
    ${row('nav', 'coach', 'spark', 'ИИ-тренер', aiOn() ? 'Вопросы, программа, разбор недели' : 'Подключить умного помощника')}
    ${row('nav', 'body', 'body', 'Тело', 'Вес, замеры и фото')}
    ${row('nav', 'supp', 'pill', 'Добавки', 'Свой план приёма')}
    ${row('awards', '', 'trophy', 'Достижения', 'Награды и ранги')}
    ${row('settings', '', 'settings', 'Настройки', 'Профиль, вид, облако, копии')}
  </div></section>`;
}
const trainSeg = () => `<div class="seg train-seg" role="group" aria-label="Раздел">${[['log', 'Журнал'], ['progress', 'Прогресс']].map(([v, l]) => `<button data-act="nav" data-v="${v}" aria-pressed="${S.view === v}">${l}</button>`).join('')}</div>`;

/* ---------- sheet, actions ---------- */
function habDraft(h) { return { ...h, name:h ? h.name : '', ic:h ? (h.ic || 'check') : 'check', cat:h ? h.cat : 'd', d:h ? (h.d || 0) : 1, days:h && Array.isArray(h.days) ? [...h.days] : [], auto:h ? (h.auto || '') : '', off:!!(h && h.off) }; }
SHEETS.hab = sh => {
  const d = sh.d;
  return `${sheetHead(sh.isNew ? 'Новая привычка' : 'Привычка')}<div class="sheet-body">
    <label class="lbl">Название<input class="field" id="hab-name" data-in="habF" data-f="name" value="${esc(d.name)}" placeholder="Например, чтение 20 минут" autocomplete="off" maxlength="40"></label>
    <div class="lbl" style="margin-top:12px">Значок<div class="hab-ics" role="group" aria-label="Значок">${HAB_ICONS.map(i => `<button class="hab-ic" data-act="habSet" data-f="ic" data-v="${i}" aria-pressed="${d.ic === i}" aria-label="${i}">${icon(i)}</button>`).join('')}</div></div>
    <div class="lbl" style="margin-top:12px">Что прокачивает<div class="chips wrap" role="group" aria-label="Атрибут">${HAB_CATS.map(c => `<button class="chip" data-act="habSet" data-f="cat" data-v="${c[0]}" aria-pressed="${d.cat === c[0]}"><i class="hab-dot" style="background:${c[2]}"></i>${c[1]}</button>`).join('')}</div></div>
    <div class="lbl" style="margin-top:12px">Сложность<div class="chips wrap" role="group" aria-label="Сложность">${HAB_DIFF.map(([n, x], i) => `<button class="chip" data-act="habSet" data-f="d" data-v="${i}" aria-pressed="${+d.d === i}">${n} · +${x}</button>`).join('')}</div></div>
    <div class="lbl" style="margin-top:12px">Дни недели<div class="chips wrap" role="group" aria-label="Дни недели"><button class="chip" data-act="habAllDays" aria-pressed="${!d.days.length}">Каждый день</button>${WD_ORDER.map(n => `<button class="chip" data-act="habDayT" data-v="${n}" aria-pressed="${d.days.includes(n)}">${WD[n]}</button>`).join('')}</div></div>
    <div class="lbl" style="margin-top:12px">Как отмечать<div class="chips wrap" role="group" aria-label="Как отмечать">${HAB_AUTO.map(([k, l]) => `<button class="chip" data-act="habSet" data-f="auto" data-v="${k}" aria-pressed="${d.auto === k}">${l}</button>`).join('')}</div></div>
    ${d.auto ? `<p class="fine" style="margin-top:6px">${d.auto === 'workout' ? 'Отметится сама, когда запишете тренировку.' : 'Отметится сама, когда отметите все добавки за день.'} Опыт даёт сама тренировка или план добавок.</p>` : ''}
    ${DayUI.habitFields(d)}
    ${sh.isNew ? '' : `<div class="srow"><div class="srow-t"><b>Пауза</b><span>Не показывать в плане, пока не включите снова</span></div><button class="switch" role="switch" aria-checked="${!!d.off}" aria-label="Пауза" data-act="habOffT"></button></div>`}
  </div><footer class="sheet-foot">${sh.isNew ? '' : `<button class="btn ${sh.confirm ? 'btn-danger' : 'btn-danger-soft'}" data-act="habDel">${sh.confirm ? 'Точно удалить' : 'Удалить'}</button>`}<button class="btn btn-primary" data-act="habSave">${sh.isNew ? 'Добавить' : 'Сохранить'}</button></footer>`;
};
Object.assign(IN, { habF: el => { const sh = top(); if (sh && sh.d) sh.d[el.dataset.f] = el.value; } });
Object.assign(A, {
  habTake: el => {
    const r = habToggle(el.dataset.id, +el.dataset.day || startOfDay(Date.now())); if (!r) return;
    if (r.on) buzz(r.full ? [10, 40, 10] : 10); sfx(r.full ? 'supFull' : r.on ? 'sup' : 'unset'); if (r.full && r.on) toast(`Все привычки за день · +${HAB_FULL} XP`);
    S.bubble = null; render();
  },
  habDayShift: el => { const today = startOfDay(Date.now()), cur = Math.min(today, S.habDay || today); S.habDay = Math.max(addDays(today, -6), Math.min(today, addDays(cur, +el.dataset.d))); render(); },
  habNew: () => openSheet({ type:'hab', isNew:true, id:uid(), d:habDraft(null), confirm:false }),
  habQuick: el => { const q = HAB_QUICK[+el.dataset.i]; if (!q) return; const d = habDraft(null); d.name = q[0]; d.ic = q[1]; d.cat = q[2]; d.d = q[3]; openSheet({ type:'hab', isNew:true, id:uid(), d, confirm:false }); },
  habEdit: el => { const h = S.profile.habits.find(x => x.id === el.dataset.id); if (h) openSheet({ type:'hab', isNew:false, id:h.id, d:habDraft(h), confirm:false }); },
  habSet: el => { const sh = top(); sh.d[el.dataset.f] = el.dataset.f === 'd' ? +el.dataset.v : el.dataset.v; render(); },
  habAllDays: () => { top().d.days = []; render(); },
  habDayT: el => { const d = top().d, v = +el.dataset.v, i = d.days.indexOf(v); if (i >= 0) d.days.splice(i, 1); else d.days.push(v); if (d.days.length === 7) d.days = []; render(); },
  habOffT: () => { const d = top().d; d.off = !d.off; render(); },
  habSave: () => {
    const sh = top(), d = sh.d, name = (d.name || '').trim();
    if (!name) { toast('Введите название'); const n = $('#hab-name'); if (n) n.focus(); return; }
    const list = S.profile.habits, i = list.findIndex(x => x.id === sh.id), old = i >= 0 ? list[i] : null;
    const h = { id:sh.id, name:name.slice(0, 40), ic:HAB_ICONS.includes(d.ic) ? d.ic : 'check', cat:habCat(d.cat)[0], d:Math.max(0, Math.min(2, +d.d || 0)), days:[...d.days].sort(), auto:d.auto === 'workout' || d.auto === 'supp' ? d.auto : '', ts:old ? old.ts : Date.now() };
    for(const k of ['anchor','target','why','minimum','standard','stretch','time','silent']) if(d[k]!=null) h[k]=d[k];
    if (d.off) h.off = true;
    if (old && old.ar) h.ar = true;
    if (i >= 0) list[i] = h; else list.push(h);
    habSyncAuto();
    const today = startOfDay(Date.now()); habFullFix(S.profile, today); // the plan for today may have changed; past days stay as they were
    saveProfile(); S.sheets.pop(); buzz(10); toast(i >= 0 ? 'Сохранено' : `«${h.name}» в привычках`); render();
  },
  habDel: () => {
    const sh = top(); if (!sh.confirm) { sh.confirm = true; render(); return; }
    habRemove(sh.id); S.sheets.pop(); toast('Привычка удалена'); render();
  },
});
/* ================= 3.2: swipe a row to the left to delete it (with «Отменить») =================
   A row is wrapped by swOpen(kind, id) … swClose(): .swp > .swp-act (a red rounded «Удалить» button that grows with the swipe) + .swp-fg (the row itself).
   Short swipe → the row stays open on the red button; long swipe (or a fast flick) → it flies out and is deleted.
   Two kinds of delete (SW_KINDS):
     commit — the data is hidden at once and really deleted only after the «Отменить» toast is gone (workouts, habits, supplements: they carry sync marks, xp, logs)
     run    — the data is deleted at once, run() returns a function that puts it back (sets, programme items, weight, measurements, own exercises); returns false to refuse */
const SW_OPEN = 92, SW_UNDO_MS = 8800;
const swAt = (list, i, item) => list.splice(Math.max(0, Math.min(i, list.length)), 0, item);
const SW_KINDS = {
  w:{ msg:'Тренировка удалена', commit:id => deleteWorkout(id) },
  h:{ msg:'Привычка удалена', commit:id => habRemove(id) },
  s:{ msg:'Добавка удалена', commit:id => supRemove(id) },
  set:{ msg:'Подход удалён', run:id => {
    const [xi, si] = String(id).split(':').map(Number), w = curW(), x = w && w.exercises[xi], s = x && x.sets[si]; if (!s) return false;
    x.sets.splice(si, 1); changed();
    return () => { const w2 = curW(), x2 = w2 && w2.exercises[xi]; if (x2) { swAt(x2.sets, si, s); changed(); } };
  } },
  ti:{ msg:'Упражнение убрано из программы', run:id => {
    const sh = top(), i = +id, it = sh && sh.draft && sh.draft.items[i]; if (!it) return false;
    sh.draft.items.splice(i, 1);
    return () => { if (sh.draft) swAt(sh.draft.items, i, it); };
  } },
  bw:{ msg:'Запись веса удалена', run:id => {
    const l=S.profile.body, i=l.findIndex(e=>e.id===id); if(i<0)return false;
    const e=l.splice(i,1)[0], mark=v=>Daily.stamp(S.profile,Daily.entryDate(S.profile,e),'deleted_body_'+e.id,v);
    mark(true);saveProfile();
    return ()=>{swAt(l,i,e);mark(false);saveProfile();};
  } },
  ms:{ msg:'Замер удалён', run:id => {
    const l=S.profile.meas, i=l.findIndex(e=>e.id===id); if(i<0)return false;
    const e=l.splice(i,1)[0], mark=v=>Daily.stamp(S.profile,Daily.entryDate(S.profile,e),'deleted_meas_'+e.id,v);
    mark(true);saveProfile();
    return ()=>{swAt(l,i,e);mark(false);saveProfile();};
  } },
  cx:{ msg:'Своё упражнение удалено', run:id => {
    if (D.usage[id]) { toast('Это упражнение уже есть в журнале, поэтому его нельзя удалить'); return false; }
    const l = S.profile.custom, i = l.findIndex(e => e.id === id); if (i < 0) return false;
    const e = l.splice(i, 1)[0]; saveProfile();
    return () => { swAt(S.profile.custom, i, e); saveProfile(); };
  } },
};
function swOpen(kind, id, cls = '') {
  return `<div class="swp" data-key="sw-${kind}-${esc(id)}" data-swipe="${kind}" data-sid="${esc(id)}"><div class="swp-act" data-act="swipeDel" aria-hidden="true"><span class="swp-btn"><span class="swp-lbl">${icon('trash')}<b>Удалить</b></span></span></div><div class="swp-fg${cls ? ' ' + cls : ''}">`;
}
const swClose = () => '</div></div>';
const swHid = id => !!(S.swHide && S.swHide.has(id));
function swVis(list) { return S.swHide && S.swHide.size ? list.filter(x => !S.swHide.has(x.id)) : list; }
function habRemove(id) {
  const p = S.profile, used = Object.values(p.hlog).some(t => t && t[id] != null);
  if (used) { const h = p.habits.find(x => x.id === id); if (h) h.ar = true; } // keep the history and the xp already earned
  else p.habits = p.habits.filter(x => x.id !== id);
  habFullFix(p, startOfDay(Date.now())); saveProfile();
}
function supRemove(id) {
  const p = S.profile; p.supps = p.supps.filter(x => x.id !== id);
  Object.keys(p.slog).forEach(k => { const l = p.slog[k].filter(x => x !== id); if (l.length) p.slog[k] = l; else delete p.slog[k]; });
  saveProfile();
}
function swCommit() {
  const p = S.swPend; if (!p) return;
  clearTimeout(p.timer); S.swPend = null;
  if (!p.undo && p.pid === S.pid) { try { SW_KINDS[p.kind].commit(p.id); } catch (e) { logErr('swipe', e); } } // another profile is open now: leave the data alone
  if (S.swHide) S.swHide.delete(p.id);
  if (!p.undo) render();
}
// returns false when the delete was refused (the row must come back)
function swipeDelete(kind, id) {
  const spec = SW_KINDS[kind]; if (!spec) return false;
  swCommit();
  if (spec.run) {
    const undo = spec.run(id); if (!undo) { render(); return false; }
    const p = { kind, id, pid:S.pid, undo }; p.timer = setTimeout(() => { if (S.swPend === p) S.swPend = null; }, SW_UNDO_MS); S.swPend = p;
  } else {
    (S.swHide || (S.swHide = new Set())).add(id);
    S.swPend = { kind, id, pid:S.pid, timer:setTimeout(swCommit, SW_UNDO_MS) };
  }
  render(); toast(spec.msg, '', { act:'swipeUndo', label:'Отменить' }); return true;
}
A.swipeUndo = () => {
  const p = S.swPend; if (!p) return;
  clearTimeout(p.timer); S.swPend = null;
  if (p.undo) { if (p.pid === S.pid) p.undo(); } else if (S.swHide) S.swHide.delete(p.id);
  clearTimeout(toast.t); S.toast = null; renderToast(); sfx('tab'); buzz(8); render();
};
(() => {
  let g = null, openSw = null;
  const fgOf = sw => sw.querySelector(':scope > .swp-fg'), armAt = w => Math.max(170, w * .5);
  function setX(sw, x, anim) {
    const fg = fgOf(sw); if (!fg) return;
    fg.style.transition = anim ? 'transform .32s cubic-bezier(.2,.8,.2,1)' : 'none'; fg.style.transform = x ? `translate3d(${x}px,0,0)` : '';
    sw.style.setProperty('--e', Math.max(0, -x).toFixed(1)); sw.style.setProperty('--p', Math.min(1, Math.max(0, -x / SW_OPEN)).toFixed(3));
    sw.classList.toggle('on', x < -2);
  }
  function closeSw(sw, anim = true) { if (!sw) return; setX(sw, 0, anim); sw.classList.remove('open', 'armed'); if (openSw === sw) openSw = null; }
  function swipeRun(sw) {
    const kind = sw.dataset.swipe, id = sw.dataset.sid, host = sw.closest('li') || sw, fg = fgOf(sw);
    buzz([10, 40, 10]); sfx('del');
    const done = () => { if (swipeDelete(kind, id) === false) { host.style.cssText = ''; closeSw(sw, false); } };
    if (RM) { done(); return; }
    sw.classList.add('on', 'armed', 'out'); sw.style.setProperty('--e', sw.offsetWidth);
    fg.style.transition = 'transform .26s cubic-bezier(.5,0,.9,.6)'; fg.style.transform = 'translate3d(-106%,0,0)';
    host.style.height = host.offsetHeight + 'px'; host.style.overflow = 'hidden'; void host.offsetHeight;
    host.style.transition = 'height .26s .16s cubic-bezier(.3,0,.2,1), opacity .22s .16s'; host.style.height = '0px'; host.style.opacity = '0';
    setTimeout(done, 440);
  }
  A.swipeDel = el => { const sw = el.closest('.swp'); if (sw) swipeRun(sw); };
  document.addEventListener('pointerdown', e => {
    const t = e.target, fg = t.closest && t.closest('.swp-fg');
    if (openSw && !(fg && fg.parentElement === openSw) && !(t.closest && t.closest('.swp-act'))) closeSw(openSw);
    if (!fg || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const sw = fg.parentElement; sw.classList.toggle('sm', sw.offsetHeight < 60); // short rows get an icon and a label side by side
    g = { sw, fg, id:e.pointerId, x0:e.clientX, y0:e.clientY, x:0, base:sw.classList.contains('open') ? -SW_OPEN : 0, mode:null, w:sw.offsetWidth, lx:e.clientX, lt:performance.now(), v:0, armed:false };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.mode) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } // the page is scrolling
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      g.mode = 'h'; g.sw.classList.add('drag'); try { g.fg.setPointerCapture(e.pointerId); } catch (err) { /* capture unsupported */ }
    }
    const now = performance.now(); g.v = (e.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = e.clientX; g.lt = now;
    let x = g.base + dx;
    if (x > 0) x *= .18; else if (x < -SW_OPEN) x = -SW_OPEN + (x + SW_OPEN) * .9; // a little resistance after the button
    x = Math.max(x, -g.w); g.x = x; setX(g.sw, x, false);
    const arm = -x >= armAt(g.w); if (arm !== g.armed) { g.armed = arm; g.sw.classList.toggle('armed', arm); buzz(arm ? 9 : 4); if (arm) sfx('arm'); }
  });
  const end = e => {
    if (!g || e.pointerId !== g.id) return;
    const s = g; g = null; if (s.mode !== 'h') return;
    s.sw.classList.remove('drag'); s.sw._moved = performance.now();
    if (e.type === 'pointercancel') { closeSw(s.sw); return; }
    const x = s.x;
    if (-x >= armAt(s.w) || (s.v < -1.1 && -x > SW_OPEN * .7)) swipeRun(s.sw);
    else if (-x > SW_OPEN * .5 || (s.v < -.6 && -x > 24)) { if (openSw && openSw !== s.sw) closeSw(openSw); setX(s.sw, -SW_OPEN, true); s.sw.classList.add('open'); openSw = s.sw; buzz(5); }
    else closeSw(s.sw);
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  // the click that ends a drag must not open the row; a tap on an opened row only closes it
  document.addEventListener('click', e => {
    const fg = e.target.closest && e.target.closest('.swp-fg'); if (!fg) return;
    const sw = fg.parentElement;
    if (sw._moved && performance.now() - sw._moved < 400) { e.stopPropagation(); e.preventDefault(); return; }
    if (sw.classList.contains('open')) { e.stopPropagation(); e.preventDefault(); closeSw(sw); }
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') swCommit(); });
  window.addEventListener('pagehide', swCommit);
})();
/* ================= 3.4: ИИ-тренер =================
   Ключи ИИ в приложении не хранятся: запросы идут к небольшому воркеру на Cloudflare (worker/podhod-ai.js), который проверяет вход,
   считает дневной лимит и спрашивает ИИ. Приложение отправляет вопрос и короткую сводку (без имени и почты) — только после согласия.
   Режимы: chat (вопрос-ответ), week (разбор недели), program (недельная программа, JSON), goal (шаги и привычки к цели, JSON). */
const AI_URL_DEFAULT = ''; // адрес воркера (https://…workers.dev); можно задать и на экране «ИИ-тренер», тогда он хранится на телефоне
const AI_KEEP = 30;
const aiUrl = () => { const u = String((S.meta && S.meta.aiUrl) || AI_URL_DEFAULT || '').trim().replace(/\/+$/, ''); return /^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(u) ? u : ''; };
const aiOn = () => !!aiUrl();
const aiAcc = () => { const a = accOf(); return a && verOk(a) ? a : null; }; // только аккаунт ЭТОГО профиля: чужой аккаунт с этого телефона не подставляется
const AI_QUICK = [
  ['week', 'Разбор недели', 'Разберите мою прошлую и текущую неделю.'],
  ['program', 'Программа по моим данным', 'Составьте мне программу на неделю под мой уровень и цель.'],
  ['goal', 'Цель и привычки', 'Хочу поставить цель и завести пару полезных привычек. С чего начать?'],
  ['chat', 'Что тренировать сегодня?', 'Что мне лучше потренировать сегодня и почему?'],
];
const AI_ERR = {
  nourl: 'Адрес ИИ-посредника не указан.', noacc: 'ИИ-тренер работает только в профиле, привязанном к аккаунту. Войдите в аккаунт для этого профиля.', relogin: 'Нужно войти в аккаунт заново (настройки → аккаунт).', auth: 'Сервер не принял вход. Выйдите и войдите в аккаунт заново.',
  net: 'Нет связи. Проверьте интернет и повторите.', slow: 'ИИ отвечает слишком долго. Попробуйте ещё раз.', limit: 'На сегодня вопросы закончились. Они обновятся завтра.', limitAll: 'Сегодня ИИ-тренер уже ответил слишком многим. Загляните завтра.',
  forbidden: 'Этот аккаунт не допущен к ИИ-тренеру. Владелец воркера должен добавить вашу почту в список ALLOWED_EMAILS.', down: 'ИИ сейчас не отвечает. Попробуйте через минуту.', conf: 'ИИ-посредник ещё не настроен до конца (см. инструкцию).', bad: 'Не получилось отправить вопрос. Сократите его и повторите.',
};

/* ---------- сводка для ИИ: всё о вас, кроме переписки; без имени и почты, без фото и данных партнёра ---------- */
const AI_CONSENT = 2; // версия согласия: при расширении данных число растёт, и приложение спрашивает заново
const AI_CTX_MAX = 20000; // знаков; воркер принимает до 24000
const WDN = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
function aiSets(x, e) { // подходы одного упражнения коротко: «3x(82.5x8), 80x6»
  const out = []; let last = '', n = 0;
  const flush = () => { if (last) out.push(n > 1 ? `${n}x(${last})` : last); };
  (x.sets || []).forEach(s => { if (s.warm || !valid(s, e.kind)) return; const t = s.w != null || s.r != null ? `${s.w != null ? nf(s.w, 1) : ''}x${s.r != null ? s.r : ''}` : s.t != null || s.d != null ? `${s.d != null ? s.d + 'км ' : ''}${s.t != null ? s.t + 'с' : ''}`.trim() : '1'; if (t === last) n++; else { flush(); last = t; n = 1; } });
  flush(); return out.slice(0, 6).join(', ');
}
function aiContext() {
  const p = S.profile, now = Date.now(), ws = weekStart(now), L = levelOf(totalXP()), sd = startOfDay(now);
  const wk = x => { const s = weekStats(x); return { trainings: s.list.length, tons: Math.round(s.st.vol / 100) / 10, sets: s.st.sets, records: s.prs.length, top: s.topEx ? exById(s.topEx[0]).name : null }; };
  const ctx = { profile: { level: L.k, title: L.title, goalTrainingsPerWeek: p.goal || 3, weeksInARow: goalStreak().n || 0, trainingsTotal: S.workouts.length, firstTraining: S.workouts.length ? dayKey(S.workouts[S.workouts.length - 1].start) : null }, thisWeek: wk(ws), lastWeek: wk(addDays(ws, -7)) };
  if (p.sex) ctx.profile.sex = p.sex;
  const byMonth = {}; S.workouts.forEach(w => { const k = dayKey(w.start).slice(0, 7); (byMonth[k] || (byMonth[k] = [])).push(w); });
  ctx.months = Object.keys(byMonth).sort().reverse().slice(0, 12).map(k => { const a = agg(byMonth[k]); return { m: k, trainings: a.n, tons: Math.round(a.vol / 100) / 10 }; });
  const bw = [...(p.body || [])].sort((a, b) => b.d - a.d).slice(0, 15).map(e => ({ d: dayKey(e.d), kg: e.w })); if (bw.length) ctx.weight = bw;
  const ms = [...(p.meas || [])].sort((a, b) => b.d - a.d).slice(0, 6).map(e => { const o = { d: dayKey(e.d) }; MEAS.slice(0,5).forEach(([k]) => { if (e[k] > 0) o[k] = e[k]; }); return o; }); if (ms.length) ctx.measurementsCm = ms;
  ctx.workouts = S.workouts.slice(0, 12).map(w => { const o = { d: dayKey(w.start), t: w.title || 'Тренировка' }; if (w.end > w.start) o.min = Math.round((w.end - w.start) / 60000); const f = FEELS.find(x => x[0] === w.feel); if (f) o.feel = f[1]; if (w.note) o.note = String(w.note).slice(0, 200); o.ex = (w.exercises || []).map(x => { const e = exById(x.ex), t = aiSets(x, e); return t ? `${e.name}: ${t}` : null; }).filter(Boolean).slice(0, 10); return o; });
  const top = Object.entries(D.usage).sort((a, b) => b[1] - a[1]).slice(0, 25);
  ctx.exercises = top.map(([id, n]) => { const e = exById(id), h = D.hist[id] || [], l = h[h.length - 1], bb = D.best[id] || {}; const o = { n: e.name, sessions: n, last: l ? dayKey(l.start) : null }; if (bb.maxW) o.maxKg = bb.maxW; const be = Math.round(Math.max(0, ...h.map(x => x.topE || 0))); if (be) { o.e1rmBest = be; o.e1rmLast = Math.round(l.topE || 0); } return o; });
  ctx.records = D.prEvents.slice(0, 8).map(r => ({ d: dayKey(r.start), ex: exById(r.ex).name, set: r.set && r.set.w != null ? `${nf(r.set.w, 1)}x${r.set.r != null ? r.set.r : ''}` : null }));
  if (p.templates.length) ctx.programs = p.templates.slice(0, 8).map(t => ({ name: t.name, ex: t.items.slice(0, 8).map(i => exById(i.ex).name) }));
  const plan = Object.entries(p.plan || {}).map(([d, id]) => { const t = p.templates.find(x => x.id === id); return t ? `${WDN[d]}: ${t.name}` : null; }).filter(Boolean); if (plan.length) ctx.weeklyPlan = plan;
  const hs = (p.habits || []).filter(h => !h.ar).slice(0, 15).map(h => ({ n: h.name, kind: habCat(h.cat)[1], paused: !!h.off || undefined, days: h.days && h.days.length ? h.days.map(d => WDN[d]).join(',') : 'каждый день', streak: habStreak(p, h), last14: Array.from({ length: 14 }, (_, i) => { const t = (p.hlog || {})[dayKey(addDays(sd, -i))]; return t && t[h.id] != null ? 1 : 0; }).join('') })); if (hs.length) ctx.habits = hs;
  const sp = (p.supps || []).slice(0, 12).map(x => ({ n: x.name, dose: x.dose ? `${x.dose} ${x.unit || ''}`.trim() : undefined, when: (SUP_WHEN.find(w => w[0] === x.when) || [])[1], paused: !!x.off || undefined, takenLast7: Array.from({ length: 7 }, (_, i) => ((p.slog || {})[dayKey(addDays(sd, -i))] || []).includes(x.id) ? 1 : 0).reduce((a, b) => a + b, 0) })); if (sp.length) ctx.supplements = sp;
  const lag = typeof lagMuscles === 'function' ? lagMuscles()[0] : null; if (lag) ctx.laggingMuscle = MUS[lag[0]] ? MUS[lag[0]][0] : lag[0];
  // too long: drop the least important detail first
  const size = () => JSON.stringify(ctx).length;
  while (size() > AI_CTX_MAX) { if (ctx.workouts.length > 5) ctx.workouts.pop(); else if (ctx.exercises.length > 12) ctx.exercises.pop(); else if (ctx.months.length > 6) ctx.months.pop(); else if (ctx.workouts.length > 2) ctx.workouts.pop(); else if (ctx.exercises.length > 4) ctx.exercises.pop(); else break; }
  return ctx;
}
const aiCtxText = () => JSON.stringify(aiContext(), null, 1);

/* ---------- запрос ---------- */
async function aiAsk(mode, messages, extra = {}) {
  const url = aiUrl(); if (!url) throw { code: 'nourl' };
  const acc = aiAcc(); if (!acc) throw { code: 'noacc' };
  let tok; try { tok = await accToken(acc); } catch (e) { throw { code: e && e.code === 'relogin' ? 'relogin' : 'net' }; }
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 35000); let r;
  try { r = await fetch(url + '/ask', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok }, body: JSON.stringify({ mode, messages, context: aiContext(), ...extra }), signal: ctl.signal }); }
  catch (e) { throw { code: ctl.signal.aborted ? 'slow' : 'net' }; } finally { clearTimeout(timer); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw { code: r.status === 429 ? (j.why === 'global' ? 'limitAll' : 'limit') : r.status === 401 ? 'auth' : (r.status === 403 && j.error === 'not_allowed') ? 'forbidden' : r.status === 502 ? 'down' : r.status === 503 ? 'conf' : 'bad' };
  if (typeof j.text !== 'string' || !j.text.trim()) throw { code: 'down' };
  return j;
}
const aiJson = t => { const s = String(t), a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; } };
const aiStr = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '';
const aiInt = (v, lo, hi, d) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
function aiExId(name) {
  const q = normQ(name).trim(); if (!q) return null;
  const list = allExercises(), exact = list.find(e => normQ(e.name) === q); if (exact) return exact.id;
  const part = list.filter(e => { const n = normQ(e.name); return n.includes(q) || q.includes(n); }).sort((a, b) => a.name.length - b.name.length)[0];
  return part ? part.id : null;
}
// ответ ИИ в виде JSON → безопасные данные для карточки; всё, чего нет в приложении, отбрасывается
function aiProgram(j) {
  if (!j || !Array.isArray(j.days)) return null; let skipped = 0;
  const days = j.days.slice(0, 6).map((d, i) => ({ name: aiStr(d && d.name, 40) || `День ${i + 1}`, items: (Array.isArray(d && d.items) ? d.items : []).slice(0, 10).map(it => { const id = aiExId(it && it.ex); if (!id) { skipped++; return null; } return { ex: id, sets: aiInt(it.sets, 1, 8, 3), reps: aiInt(it.reps, 1, 60, 10) }; }).filter(Boolean) })).filter(d => d.items.length);
  return days.length ? { name: aiStr(j.name, 40) || 'Программа от ИИ', note: aiStr(j.note, 200), days, skipped } : null;
}
function aiGoal(j) {
  if (!j || typeof j !== 'object') return null;
  const steps = (Array.isArray(j.steps) ? j.steps : []).map(s => aiStr(s, 120)).filter(Boolean).slice(0, 6);
  const habits = (Array.isArray(j.habits) ? j.habits : []).slice(0, 5).map(h => ({ name: aiStr(h && h.name, 40), cat: HAB_CATS.some(c => c[0] === (h && h.cat)) ? h.cat : 'd', d: aiInt(h && h.d, 0, 2, 1), days: [...new Set((Array.isArray(h && h.days) ? h.days : []).map(x => aiInt(x, 0, 6, -1)).filter(x => x >= 0))].sort() })).filter(h => h.name);
  const summary = aiStr(j.summary, 300); return summary || steps.length || habits.length ? { summary, steps, habits } : null;
}
function aiMd(t) {
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); let out = '', ul = false;
  for (const ln of String(t).split('\n')) {
    const m = ln.match(/^\s*[-•*]\s+(.*)$/);
    if (m) { if (!ul) { out += '<ul>'; ul = true; } out += '<li>' + inl(m[1]) + '</li>'; continue; }
    if (ul) { out += '</ul>'; ul = false; }
    if (ln.trim()) out += '<p>' + inl(ln) + '</p>';
  }
  return out + (ul ? '</ul>' : '');
}

/* ---------- разговор: хранится только на телефоне ---------- */
const coachS = () => S.coach || (S.coach = { pid: null, msgs: [], draft: '', busy: false, mode: 'chat', left: null, cfg: false, cfgUrl: '' });
function coachLoad() {
  const c = coachS(); if (c.pid === S.pid) return c.loading || Promise.resolve();
  const pid = c.pid = S.pid; c.msgs = []; c.err = ''; c.retry = null;
  return c.loading = KV.get('coach:' + pid).then(list => { c.loading = null; if (c.pid === pid && Array.isArray(list)) c.msgs = list.filter(m => m && typeof m.t === 'string').slice(-AI_KEEP); S.coachScroll = true; render(); });
}
const coachSave = () => { const c = coachS(); KV.set('coach:' + c.pid, c.msgs.slice(-AI_KEEP).map(m => ({ r: m.r, t: m.t, at: m.at, mode: m.mode, data: m.data }))); };
async function coachSend(text, mode) {
  const c = coachS(); text = String(text || '').trim().slice(0, 1000); if (!text || c.busy || !(S.meta && S.meta.aiOk === AI_CONSENT) || !aiOn() || !aiAcc()) return;
  await coachLoad(); if (c.busy) return;
  c.mode = mode || 'chat'; c.err = ''; c.draft = ''; c.msgs.push({ r: 'u', t: text, at: Date.now() }); c.busy = true; S.coachScroll = true; sfx('send'); render();
  const hist = c.msgs.slice(-8).map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t.slice(0, 1500) })); while (hist.length && hist[0].role !== 'user') hist.shift();
  try {
    const extra = c.mode === 'program' ? { names: allExercises().map(e => e.name).slice(0, 500) } : {};
    const j = await aiAsk(c.mode, hist, extra); let data = null;
    if (c.mode === 'program') data = aiProgram(aiJson(j.text)); else if (c.mode === 'goal') data = aiGoal(aiJson(j.text));
    const a = { r: 'a', t: data ? (c.mode === 'program' ? data.note || 'Вот программа.' : data.summary || 'Вот с чего можно начать.') : j.text, at: Date.now(), mode: c.mode };
    if (data) a.data = data; else if (c.mode === 'program' || c.mode === 'goal') a.t = 'ИИ ответил не в том виде. Попробуйте ещё раз или переформулируйте.';
    c.msgs.push(a); if (Number.isFinite(j.left)) c.left = j.left; sfx('tab'); coachSave();
  } catch (e) { c.err = AI_ERR[e && e.code] || AI_ERR.bad; c.errCode = e && e.code; c.retry = { text, mode: c.mode }; coachSave(); }
  c.busy = false; S.coachScroll = true; render();
}

/* ---------- экран ---------- */
const AI_DAY = d => ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][d];
function coachCard(m, i) {
  const d = m.data; if (!d) return '';
  if (m.mode === 'program') return `<div class="ai-card" data-key="aic-${i}"><b>${esc(d.name)}</b>${d.days.map(x => `<div class="ai-day"><span>${esc(x.name)}</span><small>${x.items.map(it => `${esc(exById(it.ex).name)} ${it.sets}×${it.reps}`).join(' · ')}</small></div>`).join('')}${d.skipped ? `<small class="muted">Без ${d.skipped} ${plural(d.skipped, ['упражнения', 'упражнений', 'упражнений'])}, которых нет в приложении.</small>` : ''}<button class="btn btn-primary btn-block" data-act="coachAddProg" data-i="${i}">${icon('plus')} Добавить в программы</button></div>`;
  if (m.mode === 'goal') return `<div class="ai-card" data-key="aic-${i}">${d.steps.length ? `<b>Шаги</b><ol>${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${d.habits.length ? `<b>Привычки</b>${d.habits.map((h, k) => { const have = S.profile.habits.some(x => !x.ar && normQ(x.name) === normQ(h.name)); return `<div class="ai-day"><span>${esc(h.name)}</span><small>${esc(habCat(h.cat)[1])} · ${h.days.length ? h.days.map(AI_DAY).join(', ') : 'каждый день'}</small><button class="btn btn-sm${have ? '' : ' btn-primary'}" data-act="coachAddHab" data-i="${i}" data-k="${k}"${have ? ' disabled' : ''}>${have ? 'Уже есть' : 'Добавить'}</button></div>`; }).join('')}` : ''}</div>`;
  return '';
}
function viewCoach() {
  const head = headHTML('ИИ-тренер', `${icon('spark')} Умный помощник`);
  if (!ready()) return head + loadingHTML(); coachLoad(); const c = coachS(), on = aiOn(), ok = !!(S.meta && S.meta.aiOk === AI_CONSENT);
  const setup = `<section class="panel ai-setup"><h3>Подключение</h3><p>Ключи ИИ не хранятся в приложении: вопросы идут через ваш небольшой посредник на Cloudflare. Инструкция на 10 минут — по ссылке ниже; после неё вы получите адрес вида <b>https://podhod-ai.….workers.dev</b>.</p>
    <label class="lbl">Адрес посредника<input class="field" id="ai-url" data-in="aiUrl" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://podhod-ai.имя.workers.dev" value="${esc(c.cfgUrl || (S.meta && S.meta.aiUrl) || '')}"></label>
    <div class="row" style="margin-top:12px"><button class="btn btn-primary" data-act="aiSaveUrl">Подключить</button>${on ? '<button class="btn" data-act="aiCfgToggle">Отмена</button>' : ''}</div>
    <p class="fine"><a href="worker/" target="_blank" rel="noopener">Как создать посредника</a></p></section>`;
  if (!on || c.cfg) return head + setup;
  if (!aiAcc()) return `${head}<section class="panel ai-setup"><h3>Нужен аккаунт</h3><p>ИИ-тренер видит только данные этого профиля и только если профиль привязан к вашему аккаунту. Другие профили на телефоне, чужие аккаунты и облако приложения ему недоступны.</p><button class="btn btn-primary btn-block" data-act="accOpen">Войти в аккаунт</button></section>`;
  if (!ok) return `${head}<section class="panel ai-setup"><h3>Перед началом</h3><p>Чтобы ИИ видел вашу картину целиком, с каждым вопросом в сервис уходит сводка о вас: уровень, вся история тренировок (последние подробно, остальное цифрами), рекорды, программы и расписание, привычки, добавки, замеры, вес и ваши заметки к тренировкам. <b>Не отправляются:</b> переписка с партнёром, фото, данные партнёра, имя и почта. Тренер видит только данные этого профиля, привязанного к вашему аккаунту: другие профили на телефоне, чужие аккаунты и облако приложения ему недоступны.</p><p>Ответы могут быть неточными и не заменяют врача или тренера.</p><button class="btn btn-block" data-act="aiCtxOpen">Посмотреть, что именно уйдёт</button><button class="btn btn-primary btn-block" data-act="aiConsent">Понятно, включить</button><p class="fine"><button class="btn btn-ghost btn-sm" data-act="aiCfgToggle">Изменить адрес посредника</button></p></section>`;
  const msgs = c.msgs.map((m, i) => `<div class="msg ai-msg${m.r === 'u' ? ' me' : ''}" data-key="am-${m.at}-${i}">${m.r === 'u' ? '' : `<span class="ai-ava">${icon('spark')}</span>`}<div class="msg-b ai-b">${m.r === 'u' ? esc(m.t) : aiMd(m.t)}${m.r === 'a' ? coachCard(m, i) : ''}</div></div>`).join('');
  const empty = !c.msgs.length && !c.busy ? `<div class="empty ai-empty"><h3>Спросите что угодно о тренировках</h3><p>Тренер видит вашу историю: упражнения, веса, привычки. Выберите готовый вопрос или напишите свой.</p></div>` : '';
  const chips = `<div class="chips ai-chips" role="group" aria-label="Готовые вопросы">${AI_QUICK.map(([m, l, t], i) => `<button class="chip" data-act="coachQuick" data-i="${i}"${c.busy ? ' disabled' : ''}>${esc(l)}</button>`).join('')}</div>`;
  const err = c.err ? `<div class="ai-err" role="alert">${esc(c.err)}${c.retry && !['limit', 'limitAll', 'noacc', 'relogin', 'auth', 'conf', 'nourl', 'forbidden'].includes(c.errCode) ? ' <button class="btn btn-sm" data-act="coachRetry">Повторить</button>' : ''}</div>` : '';
  return `${head}<div class="chat ai-chat" id="coach-list">${empty}${msgs}${c.busy ? `<div class="msg ai-msg" data-key="am-busy"><span class="ai-ava">${icon('spark')}</span><div class="msg-b ai-b ai-dots" aria-label="Тренер думает"><i></i><i></i><i></i></div></div>` : ''}${err}</div>
    <div class="ai-foot">${chips}<div class="ai-meta"><span>${c.left != null ? `Осталось вопросов сегодня: ${c.left}` : 'ИИ может ошибаться'}</span><span><button class="btn btn-ghost btn-sm" data-act="aiCtxOpen">Что видит тренер</button><button class="btn btn-ghost btn-sm" data-act="coachClear"${c.msgs.length ? '' : ' disabled'}>Очистить</button><button class="btn btn-ghost btn-sm" data-act="aiCfgToggle">Адрес</button></span></div></div>
    <div class="composer ai-composer"><textarea id="coach-in" data-in="coachText" rows="1" placeholder="Вопрос тренеру" aria-label="Вопрос тренеру" enterkeyhint="send" maxlength="1000">${esc(c.draft)}</textarea><button class="btn btn-primary" data-act="coachSend" aria-label="Отправить"${c.busy ? ' disabled' : ''}>${icon('send')}</button></div>`;
}

/* ---------- действия ---------- */
SHEETS.aictx = sh => `${sheetHead('Что видит тренер', 'уходит с каждым вопросом')}<div class="sheet-body">
  <p class="fine" style="margin:0 0 10px">Это сводка, которую приложение прикладывает к вопросу (${nf(sh.text.length, 0)} знаков). Имя и почта в неё не входят, переписки с партнёром, фото, данных партнёра и других профилей в ней нет. Ничего из этого не хранится в сервисе: он использует сводку, чтобы ответить.</p>
  <pre class="ai-pre">${esc(sh.text)}</pre></div>`;
Object.assign(IN, { coachText: el => { coachS().draft = el.value; }, aiUrl: el => { coachS().cfgUrl = el.value; } });
Object.assign(A, {
  aiSaveUrl: () => {
    const c = coachS(), v = String(c.cfgUrl || ($('#ai-url') || {}).value || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(v)) { toast('Нужен адрес вида https://…workers.dev'); return; }
    ensureMeta().aiUrl = v; saveMeta(); c.cfg = false; c.cfgUrl = ''; sfx('tab'); toast('ИИ-тренер подключён'); render();
  },
  aiCfgToggle: () => { const c = coachS(); c.cfg = !c.cfg; c.cfgUrl = (S.meta && S.meta.aiUrl) || ''; render(); },
  aiCtxOpen: () => openSheet({ type: 'aictx', text: aiCtxText() }),
  aiConsent: () => { ensureMeta().aiOk = AI_CONSENT; saveMeta(); sfx('tab'); render(); },
  coachSend: () => { const c = coachS(), v = c.draft || ($('#coach-in') || {}).value || ''; coachSend(v, 'chat'); },
  coachQuick: el => { const q = AI_QUICK[+el.dataset.i]; if (q) coachSend(q[2], q[0]); },
  coachRetry: () => { const c = coachS(); if (c.retry) { c.msgs = c.msgs.filter((m, i) => !(i === c.msgs.length - 1 && m.r === 'u' && m.t === c.retry.text)); coachSend(c.retry.text, c.retry.mode); } },
  coachClear: () => { const c = coachS(); c.msgs = []; c.err = ''; c.retry = null; coachSave(); render(); },
  coachAddProg: el => {
    const m = coachS().msgs[+el.dataset.i], d = m && m.data; if (!d || !d.days) return;
    const have = new Set(S.profile.templates.map(t => t.name)), uniq = n => { let r = n, i = 2; while (have.has(r)) r = n + ' ' + i++; have.add(r); return r; };
    d.days.forEach(x => S.profile.templates.push({ id: uid(), name: uniq(x.name), items: x.items.map(it => ({ ex: it.ex, sets: it.sets, reps: it.reps })) }));
    saveProfile(); sfx('goal'); toast(`Добавлено программ: ${d.days.length}`); render();
  },
  coachAddHab: el => {
    const m = coachS().msgs[+el.dataset.i], h = m && m.data && m.data.habits && m.data.habits[+el.dataset.k]; if (!h) return;
    if (S.profile.habits.some(x => !x.ar && normQ(x.name) === normQ(h.name))) return;
    S.profile.habits.push({ id: uid(), name: h.name, ic: 'check', cat: h.cat, d: h.d, days: [...h.days], auto: '', ts: Date.now() });
    habSyncAuto(); saveProfile(); sfx('sup'); toast(`«${h.name}» в привычках`); render();
  },
  coachWeek: () => { S.sheets = []; go('coach'); coachSend(AI_QUICK[0][2], 'week'); },
});
/* 3.6 · Пантера. Номера относятся к иллюстрациям программы, а не к маркировке в зале. */
let panLink = location.hash === '#pantera';
window.addEventListener('hashchange', () => { if (location.hash === '#pantera') { panLink = true; render(); } });
const PANTERA = [
  { d:1, title:'Верх А', items:[
    ['smith-bench', 3, '6-10', 180, 'Если Смит занят, жим от груди в тренажёре №5.'],
    ['lat-pulldown', 3, '8-12', 120, '№1 · Тяните локти вниз без раскачивания.'],
    ['incline-db', 2, '8-12', 120, 'Стопы на полу, гантели опускайте плавно.'],
    ['cable-row', 2, '10-12', 120, '№2 · Сидя, тяга к поясу.'],
    ['lateral', 2, '12-20', 90, 'Без раскачивания корпуса.'],
    ['triceps-push', 2, '10-15', 90, '№13 · Локти у корпуса.'],
    ['db-curl', 2, '10-15', 90, 'Если остались время и силы.', true]
  ] },
  { d:2, title:'Низ А', items:[
    ['smith-squat', 3, '8-12', 180, 'Если Смит занят, гакк-присед №8.'],
    ['db-rdl', 3, '8-12', 180, 'Таз назад, гантели близко к ногам.'],
    ['seated-leg-curl', 2, '10-15', 90, '№10 · Не отрывайте таз от сиденья.'],
    ['smith-calf', 3, '12-20', 90, 'Стоя, с короткой паузой вверху.'],
    ['dead-bug', 2, '8-12', 60, 'На каждую сторону. Опускайте противоположные руку и ногу.']
  ] },
  { d:4, title:'Верх Б', items:[
    ['smith-incline', 3, '8-12', 180, 'Сохраняйте один и тот же наклон скамьи.'],
    ['machine-row', 3, '10-12', 120, '№3 · С упором грудью.'],
    ['lat-pulldown', 2, '8-12', 120, '№1 · Тяните локти вниз без раскачивания.'],
    ['lateral', 3, '12-20', 90, 'Замена — махи на нижнем блоке №13.'],
    ['reverse-pec-deck', 2, '12-20', 90, '№4 · Разводите руки плавно.'],
    ['hammer', 2, '10-15', 90, 'Кисти в нейтральном положении.'],
    ['cable-overhead', 2, '10-15', 90, '№13 · Плавно разгибайте руки над головой.', true]
  ] },
  { d:5, title:'Низ Б', items:[
    ['leg-press', 3, '10-12', 180, '№7 · Платформа 45°. Таз прижат к опоре.'],
    ['bulgarian', 2, '8-12', 120, 'На каждую ногу. Начните со слабейшей.'],
    ['lying-leg-curl', 3, '10-15', 90, '№11 · Контролируйте возврат.'],
    ['machine-thrust', 2, '10-15', 120, '№12 · Не переразгибайте поясницу.'],
    ['seated-calf', 2, '12-20', 90, '№14 · Работайте в полной амплитуде.'],
    ['cable-crunch', 2, '12-15', 90, '№13 · Плавно сближайте рёбра и таз. Не тяните руками.']
  ] }
];
const panTemplate = d => S.profile.templates.find(t => t.panteraDay === d);
const panItem = x => x.panteraDay && PANTERA.find(day => day.d === x.panteraDay)?.items.find(it => it[0] === x.ex);
const panReps = r => String(r ?? '').replace('-', '–');
const panRest = ([ex,,,sec]) => +S.profile.rx?.[ex] ? fmtClock(+S.profile.rx[ex]) : sec === 180 ? '2–3 мин' : ex === 'machine-thrust' ? '90–120 с' : sec === 120 ? '2 мин' : sec === 90 && !ex.endsWith('leg-curl') ? '60–90 с' : sec + ' с';
function panSheet() {
  const d = new Date(Date.now()).getDay();
  return { type:'pantera', d:(PANTERA.find(day => day.d >= d) || PANTERA[0]).d };
}
function panTodayHTML() {
  const installed = PANTERA.some(day => panTemplate(day.d));
  if (!installed && S.meta?.v36seen) return '';
  const d = new Date(Date.now()).getDay();
  if (installed && S.profile.templates.some(t => t.id === S.profile.plan?.[d])) return '';
  const sub = !installed ? '4 недели · Пн, Вт, Чт, Пт' : !d ? 'Сегодня отдых' : [3,6].includes(d) ? 'Ходьба или велосипед · 20–30 мин' : 'Все тренировочные дни';
  return `<div class="pan-news"><button data-act="panOpen">${icon('today')}<span><b>${installed ? 'Пантера' : 'Новая программа «Пантера»'}</b><small>${sub}</small></span>${icon('chevron')}</button>${installed ? '' : `<button class="icon-btn" data-act="panHide" aria-label="Скрыть новость">${icon('x')}</button>`}</div>`;
}
function panConflict() {
  return PANTERA.filter(({d}) => S.profile.templates.some(t => t.id === S.profile.plan?.[d] && t.panteraDay !== d));
}
SHEETS.pantera = sh => {
  const day = PANTERA.find(a => a.d === sh.d), t = panTemplate(day.d);
  const count = PANTERA.filter(a => panTemplate(a.d)).length;
  const planned = PANTERA.every(a => panTemplate(a.d) && S.profile.plan?.[a.d] === panTemplate(a.d).id);
  const conflicts = panConflict().map(a => WD[a.d]).join(', ');
  const action = conflicts ? (sh.confirm ? 'Подтвердить замену' : 'Заменить дни в плане') : count === 4 ? 'Поставить в план' : count ? 'Дополнить и поставить в план' : 'Добавить в план на неделю';
  const items = t ? t.items : day.items.map(([ex, sets, reps]) => ({ex, sets, reps}));
  const opt = ex => day.items.find(i => i[0] === ex);
  return `${sheetHead('Пантера', '4 недели · 4 дня · до 60 мин')}<div class="sheet-body pan-body">
    <div class="pan-days" role="group" aria-label="Дни тренировок">${PANTERA.map(a => `<button data-act="panDay" data-d="${a.d}" aria-pressed="${day.d === a.d}"><small>${WD[a.d]}</small>${a.title}</button>`).join('')}</div>
    <div class="pan-summary"><b>${esc(t ? t.name : WD_FULL[day.d] + ' · ' + day.title)}</b><span>${items.reduce((n,it) => n + (+it.sets || 0), 0)} подх.</span></div>
    <ol class="pan-list">${items.map(({ex,sets,reps}) => { const it = opt(ex); return `<li><div>${gymButton(ex,exById(ex).name)}<small>${it?.[5] ? '<strong>По желанию</strong> · ' : ''}${esc(it?.[4] || '')}</small></div><div>${esc(sets)}${reps ? ' × ' + esc(panReps(reps)) : ' подх.'}<small>${it ? panRest(it) : ''}</small></div></li>`; }).join('')}</ol>
    <div class="pan-guide"><b>Разминка</b> 5–7 минут и 2–3 подводящих подхода. Оставляйте 2–3 повтора в запасе в основных упражнениях и 1–2 в изолирующих после адаптации.
    <p>Дошли до верхней границы во всех подходах с запасом? Прибавьте минимальный шаг веса.</p>
    <p>Ср и сб — 20–30 минут лёгкой ходьбы или велосипеда и 10 минут на подвижность. Вс — отдых.</p>
    <p>Номера взяты из схемы программы. В зале они могут отличаться. Таймер берёт верхнюю границу отдыха, если для упражнения не задан свой интервал.</p></div>
  </div><footer class="sheet-foot pan-foot">
    ${t ? `<button class="btn btn-block btn-primary" data-act="startTpl" data-id="${esc(t.id)}">${icon('play','ic-f')} Начать · ${day.title}</button>` : ''}
    ${planned ? '' : `${conflicts ? `<p class="fine">${sh.confirm ? 'Программы сохранятся. Заменить занятия в эти дни —' : 'Занятые дни —'} ${conflicts}.</p>` : '<p class="fine">В плане появятся Пн, Вт, Чт и Пт.</p>'}
      ${conflicts && count < 4 ? '<button class="btn btn-block btn-primary" data-act="panSave">Добавить без расписания</button>' : ''}
      <button class="btn btn-block ${t || conflicts ? 'btn-soft' : 'btn-primary'}" data-act="panSave" data-plan="1">${action}</button>`}
  </footer>`;
};
Object.assign(A, {
  panOpen: () => openSheet(panSheet()),
  panHide: () => { ensureMeta().v36seen = true; saveMeta(); render(); },
  panDay: el => { const d = +el.dataset.d; if (top().d === d) return; top().d = d; render(); panTransition(); },
  panSave: el => {
    const sh = top(), plan = !!el.dataset.plan;
    if (sh?.type !== 'pantera') return;
    if (plan && panConflict().length && !sh.confirm) { sh.confirm = true; render(); return; }
    for (const {d, title, items} of PANTERA) {
      let t = panTemplate(d);
      if (!t) {
        t = { id:uid(), panteraDay:d, name:`${WD[d][0].toUpperCase()+WD[d][1]} · ${title} · Пантера`, items:items.map(([ex,sets,reps]) => ({ex,sets,reps})) };
        S.profile.templates.push(t);
      }
      if (plan) (S.profile.plan ||= {})[d] = t.id;
    }
    ensureMeta().v36seen = true; saveMeta(); saveProfile(); flush(); S.sheets = []; sfx('goal');
    go('today'); window.scrollTo(0,0); toast(plan ? 'Пантера в плане на неделю' : 'Пантера в ваших программах');
  }
});
function panHint(x, last) {
  const it = panItem(x); if (!it) return '';
  const ws = last?.all.filter(s => !s.warm) || [], n = x.sets.filter(s => !s.warm).length;
  const max = Number(panReps(x.target).split('–').pop());
  const up = max > 0 && n > 0 && ws.length >= n && ws.every(s => +s.r >= max && +s.rir >= 1 && +s.w > 0 && +s.w === +ws[0].w);
  const reserve = it[3] >= 120 || x.ex === 'dead-bug' ? '2–3' : '1–2';
  return `<div class="pan-hint"><b>${it[5] ? 'По желанию · ' : ''}${n}${x.target ? ' × ' + esc(panReps(x.target)) : ' подх.'}</b> · запас ${reserve} · отдых ${panRest(it)}<small>${esc(it[4])}</small>${up ? '<small>В прошлый раз все подходы с запасом. Можно добавить минимальный шаг веса.</small>' : ''}</div>`;
}
/* 3.7 · Motion belongs to the controls. Starting a workout never waits for a transition. */
const fxMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOn = () => !fxMedia.matches && S.meta?.gameFx !== false;
function syncMotion() {
  const on = motionOn();
  document.documentElement.toggleAttribute('data-kinetic', on);
  if (!on) document.querySelectorAll('.fx-particles').forEach(el => el.remove());
}
fxMedia.addEventListener?.('change', () => { syncMotion(); if (top()?.type === 'set') render(); });
A.toggleMotion = () => { const m = ensureMeta(); m.gameFx = m.gameFx === false; saveMeta(); render(); };
function motionSettings() {
  return `<div class="sblock"><div class="srow" style="border:0;padding:0"><div class="srow-t"><b>Игровые эффекты</b><span>${fxMedia.matches ? 'Движение ограничено в настройках устройства' : 'Переходы, вращение диска и эффекты подходов'}</span></div><button class="switch" role="switch" aria-label="Игровые эффекты" aria-checked="${motionOn()}" data-act="toggleMotion"${fxMedia.matches ? ' disabled' : ''}></button></div></div>`;
}
function launchOrigin(tpl, repeat) {
  if (!motionOn() || repeat || S.sheets.length || S.view !== 'today') return null;
  const btn = document.querySelector(tpl ? '.fx-plan [data-act="startTpl"]' : '.fx-start');
  if (!btn || (tpl && tpl.id !== btn.dataset.id)) return null;
  const disk = btn.closest('.fx-plan,.fx-start')?.querySelector('.flywheel');
  const r = disk?.getBoundingClientRect();
  return r && r.top >= 0 && r.bottom <= innerHeight ? r : null;
}
function landWheel(from) {
  const disk = document.querySelector('.fx-stats .flywheel');
  if (!from || !motionOn() || !disk?.animate) return;
  const to = disk.getBoundingClientRect();
  if (!to.width) return;
  const dx = from.left + from.width/2 - to.left - to.width/2;
  const dy = from.top + from.height/2 - to.top - to.height/2;
  disk.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${Math.min(2.4,from.height/to.height)}) rotateY(-27deg) rotate(195deg)`},
    {transform:`translate(${dx*.32}px,${dy*.20-23}px) scale(1.34) rotateY(34deg) rotate(52deg)`,offset:.49},
    {transform:'translate(0,0) scale(.93) rotateY(0deg) rotate(-23deg)',offset:.8},
    {transform:'translate(0,0) scale(1) rotateY(0deg) rotate(-18deg)'}
  ],{id:'landing',duration:560,easing:'cubic-bezier(.15,.55,.3,1)'});
}
function motionEnter(main, prev) {
  const idx = v => tabsNow().findIndex(([id]) => id === tabOf(v));
  const before = prev && prev.split('|')[0];
  const a = before && idx(before), b = idx(S.view);
  main.dataset.fx = !before || before === S.view ? 'in' : a > b ? 'back' : 'next';
  if (!motionOn() || !before || a === b || b < 0) return;
  for (const btn of [$$('.tab')[b], $$('.rlink')[b]]) {
    const ic = btn && $('.ic',btn); if (!ic?.animate) continue;
    ic.getAnimations().filter(m => m.id === 'turn').forEach(m => m.cancel());
    ic.animate([{transform:'scale(.68) rotateY('+(a > b ? -160 : 160)+'deg)'},{transform:'scale(1.18) rotateY(-12deg)',offset:.7},{transform:'none'}],{id:'turn',duration:420,easing:'cubic-bezier(.2,.8,.25,1)'});
  }
}
// The plate rotates separately from the numbers so they stay readable.
function flywheel(id,turns=0) {
  const repeat = (n, shape) => Array.from({length:n}, (_,i) => `<g transform="rotate(${i*360/n})">${shape}</g>`).join('');
  return `<svg class="flywheel" style="--turn:${turns*82-18}deg" aria-hidden="true" focusable="false" viewBox="-60 -60 120 120">
    <defs>
      <linearGradient id="${id}-steel" x2="0.62" y2="1"><stop stop-color="#f6f7fa"/><stop offset=".23" stop-color="#545a65"/><stop offset=".46" stop-color="#15181d"/><stop offset=".73" stop-color="#333944"/><stop offset=".91" stop-color="#8f969f"/><stop offset="1" stop-color="#191b21"/></linearGradient>
      <linearGradient id="${id}-rubber" x2=".28" y2="1"><stop stop-color="#444850"/><stop offset=".52" stop-color="#181a20"/><stop offset="1" stop-color="#090a0d"/></linearGradient>
    </defs>
    <circle r="56" cy="3" fill="#060709"/><circle r="55" fill="url(#${id}-steel)"/><circle r="53.5" fill="#0c0d11"/>
    <circle r="51" fill="url(#${id}-rubber)" stroke="#626773" stroke-width=".8"/>
    <circle r="48" stroke="#030409" fill="none" stroke-width="2"/>
    <circle r="45" stroke="#8a94a5" stroke-dasharray=".54 2.405" stroke-width="3" opacity=".55" fill="none"/>
    <g class="fly-face">
      ${repeat(3,`<path d="M-19 -32 Q0 -42 19 -32" stroke="#696f78" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M-19 -33 Q0 -43 19 -33" stroke="#030406" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M-19 -33 Q0 -43 19 -33" stroke="#171a21" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M-20 -44 Q0 -53 20 -44" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M-9 38 L-5 30 H5 L9 38 L5 41 H-5Z" fill="#13151a" stroke="#484d56"/><circle cy="36" r="3" fill="url(#${id}-steel)"/><circle cy="36" r="1.5" fill="#08090c"/>`)}
    </g>
    <circle r="28" fill="#090a0e" stroke="url(#${id}-steel)" stroke-width="1.3"/><circle r="24" fill="url(#${id}-rubber)"/>
    <circle r="17" fill="url(#${id}-steel)"/><circle r="12" fill="#050607" stroke="#14171d" stroke-width="2"/>
    <circle r="10.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
  </svg>`;
}
function startControl(plan,done) {
  if (done) return plan + freeStart();
  return plan + `<button class="btn btn-ghost btn-block start free-start" data-act="startEmpty">${icon('plus')} Без программы</button>`;
}
function freeStart() {
  return `<button class="btn btn-primary btn-lg btn-block start fx-start" data-act="startEmpty">${icon('play','ic-f')}<span>Начать тренировку</span>${flywheel('free')}</button>`;
}
function setMeter(w, done) {
  const total = w.exercises.reduce((n,x) => n + x.sets.filter(s => !s.warm).length, 0);
  if (!total) return '';
  return `<div class="fx-meter" aria-label="Рабочие подходы" role="progressbar" aria-valuemin="0" aria-valuenow="${done}" aria-valuemax="${total}" style="--cells:${Math.min(total,48)}"><i style="transform:scaleX(${Math.min(1,done/total)})"></i></div>`;
}
function meterUpdate(done) {
  const disk = $('.fx-stats .flywheel'); if (disk) disk.style.setProperty('--turn', (done*82-18)+'deg');
  const m = $('.fx-meter'); if (!m) return;
  m.setAttribute('aria-valuenow',done);
  m.firstElementChild.style.transform = 'scaleX(' + Math.min(1,done / +m.getAttribute('aria-valuemax')) + ')';
}
function setImpulse(xi, si, pr) {
  if (!motionOn()) return;
  const btn = document.querySelector(`.set-check[data-x="${xi}"][data-i="${si}"]`);
  if (!btn?.animate) return;
  const rect = btn.getBoundingClientRect();
  if (!rect.width || rect.top > innerHeight || rect.bottom < 0) return;
  const spark = document.createElement('div');
  spark.className = 'fx-particles'; spark.setAttribute('aria-hidden','true');
  spark.style.cssText = `left:${rect.x+rect.width/2}px;top:${rect.y+rect.height/2}px;color:var(${pr ? '--gold-fill' : '--good'})`;
  for (let k=0;k<10;k++) {
    const s = document.createElement('i'); s.style.cssText = `--angle:${k*36+12}deg;--reach:${k%2?40:54}px`; spark.append(s);
  }
  document.body.append(spark); setTimeout(() => spark.remove(),650);
  const card = btn.closest('.xcard');
  if (card && $$('.set-check',card).every(el => el.getAttribute('aria-pressed') === 'true')) {
    card.animate([{boxShadow:'0 0 0 0 transparent'},{boxShadow:'0 0 0 2px var(--good),inset 0 0 26px var(--good-soft)',offset:.24},{boxShadow:'0 0 0 0 transparent'}],{duration:760});
  }
}
function panTransition() {
  if (!motionOn()) return;
  const list = $('.pan-list');
  if (!list?.animate) return;
  const parent = list.closest('.sheet-body'); if (parent) parent.scrollTop = 0;
  [...list.children].forEach((el,i) => {
    el.getAnimations().filter(m => m.id === 'plan').forEach(m => m.cancel());
    el.animate([{opacity:.18,transform:'perspective(520px) translateX(16px) rotateY(-12deg)'},{opacity:1,transform:'none'}],{id:'plan',duration:260,delay:i*21,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'});
  });
}
/* Technique viewer. Right-handed world in metres: x forward, y left, z up.
   One small articulated scene at a time. No downloads or video decoder. */
const Gym3D = (() => {
const {sin,cos,sqrt,PI,abs,min,max}=Math, rad=PI/180, tau=2*PI;
const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], DOWN=[0,0,-1], BACK=[-1,0,0];
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b)=>add(a,b,-1);
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix=(a,b,k)=>add(a,sub(b,a),k);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>sqrt(dot(a,a)),unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(t,a=0,b=1)=>max(a,min(b,t)), ease=t=>.5-.5*cos(PI*clamp(t));
const sag=(angle,length)=>[sin(angle*rad)*length,0,-cos(angle*rad)*length];
function keys(t,...p){const k=clamp(t)*(p.length-1),i=min(p.length-2,Math.floor(k));return mix(p[i],p[i+1],ease(k-i));}
function joint(a,b,pole,l=.316,r=.347){
 const delta=sub(b,a),d=max(.001,len(delta)),n=unit(delta);
 const h=clamp((l*l-r*r+d*d)/(2*d),-l,l);
 let v=add(pole,n,-dot(n,pole));
 if(len(v)<.00001)v=cross(n,abs(n[1])<.9?Y:X);
 return add(add(a,n,h),unit(v),sqrt(max(0,l*l-h*h)));
}
const skin=0xbec5ce,shade=0x9ca6b7,light=0xe0e7eb,dark=0x222936,cloth=0x303848,steel=0x8798ae,
 silver=0xd4e1f3,iron=0x526074,rubber=0x151b26,red=0xff4b5e,pink=0xf18287,blue=0x72ddff;
const sides=[-1,1];
function scene(ex,mus,t){
 const {id,equip}=ex; const elapsed=t;if(id==='walk-lunge'||id==='box-jump')t=min(1,t/.66);const is=(...a)=>a.includes(id), smith=equip==='smith',db=equip==='dumbbell';
 let q=ease((t-.09)/.405)-ease((t-.55)/.43), loop=t*tau;
 let hip=[0,0,.94],lean=0,twist=0,headTilt=0,spread=.14,lift=0,roll=0,shrug=0,bend=0;
 let leg,arm,props=()=>{},mode='arms',camera=-53,elev=15,track='hand',bar=false,weights=db,handAxis=Y;
 let cue=['Подготовка','Движение','Возврат'],hold=false,warning='',target;
 const move=(a,b,c)=>{cue=[a,b,c]};
 const shapes=[],links=[],limbs=[];
 const tube=(a,b,w,c,h=w,guide=Y,type='pipe')=>{if(len(sub(a,b))>1e-5)shapes.push({a,b,w,h,c,guide,type})};
 const oval=(a,b,w,c,h=w,guide=Y)=>tube(a,b,w,c,h,guide,'oval');
 const ball=(p,r,c,h=r,g=Y)=>oval(add(p,Z,-r),add(p,Z,r),h,c,r,g);
 const box=(a,b,w,h,c=iron,g=Y)=>tube(a,b,w/2,c,h/2,g,'box');
 const color=(key,fallback=skin)=>{let v=0;for(const k of key.split(' '))v=max(v,mus[k]||0);return v>=.7?red:v>=.25?pink:fallback};
 const pad=(a,b,w=.31,h=.087)=>{box(a,b,w,h,rubber);box(add(a,Z,-.044),add(b,Z,-.044),w*.93,.033,iron)};
 function post(p,r=.056){box([p[0],p[1],.035],p,r,r);box([p[0],p[1]-.23,.035],[p[0],p[1]+.23,.035],.075,.07,iron,X)}
 function bench(a,b,w=.3){pad(a,b,w);for(const k of [.13,.84])post(mix(a,b,k))}
 function seat(back=true){
  const u=[sin(lean*rad),0,cos(lean*rad)];
  const p=add(hip,Z,-.153);bench(add(p,X,-.15),add(p,X,.325),.34);
  if(back){const v=add(hip,[u[2],0,-u[0]],-.164);pad(add(v,u,-.12),add(v,u,.69),.34)}
 }
 function cable(a,b){tube(a,b,.006,silver);ball(b,.038,steel);box(add(b,Z,-.13),add(b,Z,.105),.047,.048);tube(a,add(a,unit(sub(b,a)),.08),.018,dark)}
 function dumb(p,v=Y){
  tube(add(p,v,-.159),add(p,v,.159),.017,silver);
  for(const s of sides){
   tube(add(p,v,s*.076),add(p,v,s*.146),.085,rubber);
   tube(add(p,v,s*.142),add(p,v,s*.15),.067,iron);
   tube(add(p,v,s*.15),add(p,v,s*.159),.029,steel)
  }
 }
 function lengthBar(p,r=.16,rail=smith){
  if(id==='ez-curl'){
   let a=add(p,Y,-.96);
   for(const y of [-.38,-.264,-.119,0,.119,.264,.38,.96]){
    const b=add(add(p,Y,y),Z,abs(y)===.264?-.033:abs(y)===.119?.015:0);
    tube(a,b,.017,silver);a=b
   }
  }else tube(add(p,Y,-.99),add(p,Y,.99),.016,silver);
  for(const s of sides){
   const h=d=>add(p,Y,s*d);
   tube(h(.72),h(.995),.026,steel);tube(h(.754),h(.813),r,rubber);
   tube(h(.811),h(.822),r*.93,iron);tube(h(.822),h(.826),r*.84,dark);
   tube(h(.826),h(.838),r*.32,steel);tube(h(.988),h(1.0),.02,light);
   for(const k of [.245,.3,.475,.55])tube(h(k),h(k+.007),.017,iron);
   if(rail){
    const x=p[0],y=.685*s,top=id==='smith-bench'?1.61:id==='smith-incline'?1.95:2.17;
    box([x-.52,y,.05],[x+.42,y,.05],.095,.09);
    tube([x,y,.075],[x,y,top],.021,silver);
    box([x-.145,y,.07],[x-.145,y,top],.072,.075);
    box([x-.19,y,top],[x+.05,y,top],.105,.075,dark);
    for(let z=.26;z<top-.06;z+=.125)tube([x-.145,y,z],[x-.082,y,z],.011,steel);
    box(add(h(.685),Z,-.067),add(h(.685),Z,.067),.09,.095,iron);
    const stop=is('smith-bench')?.602:is('smith-incline')?.84:is('smith-calf')?1.32:.81;
    box([x,y,stop-.045],[x,y,stop+.034],.085,.095,dark);
    box([x,y,stop+.018],[x,y,stop+.031],.087,.097,silver)
   }
  }
 }
 function bell(p){const a=add(p,Z,-.145);ball(a,.093,iron);for(const s of sides)tube(add(a,Y,s*.055),add(p,Y,s*.061),.015,steel);tube(add(p,Y,-.07),add(p,Y,.07),.016,steel)}
 function block(x,z,y=0,w=.52,depth=.46){box([x,y,0],[x,y,z],w,depth,iron);box([x,y,z-.025],[x,y,z],w+.012,depth+.012,dark)}
 const foot=(p,angle=0)=>[p,null,angle],hands=(p,pole=BACK)=>[p,null,pole];
 const straight=(a,v)=>[add(a,v,.66),add(a,v,.316)];
 const lower=()=>{mode='legs';track='knee';camera=-62};
 const stand=()=>{leg=(s,h)=>foot([0,s*spread,.082+lift])};
 const sit=(back=true)=>{hip=[0,0,.57];leg=(s,h)=>foot([.46,s*.14,.08]);seat(back)};
 const kneel=()=>{hip=[0,0,.484];leg=(s,h)=>[[-.426,s*.104,.079],[0,s*.104,.061],-83]};
 const rack=(height,wide=.65)=>{tube([0,-wide,height],[0,wide,height],.02,steel);for(const s of sides)tube([0,s*wide,.03],[0,s*wide,height],.03,iron)};
 const armsDown=(s,p)=>straight(p,[.06,.08*s,-.995]);
 arm=armsDown;stand();
 // Bench presses. Align the bar with the guide rails and solve the elbows in 3D.
 if(is('bench','incline-bench','db-bench','incline-db','fly','decline-bench','smith-bench','smith-incline','db-decline','incline-fly','floor-press','cg-bench','pullover','skull','neck-curl','neck-ext')){
  const incline=id.includes('incline'),decline=id.includes('decline'),floor=id==='floor-press',fly=id.includes('fly'),neck=id.startsWith('neck');
  const angle=incline?32:decline?-15:0;
  lean=id==='neck-ext'?90:-90+angle;hip=[0,0,floor?.119:decline?.789:.564];
  const u=[sin(lean*rad),0,cos(lean*rad)],front=[u[2],0,-u[0]];
  if(!floor){
   const a=add(hip,front,lean===90?.16:-.16);
   bench(add(a,X,lean===90?-.69:.25),add(a,u,neck?.595:.899));
   if(incline)pad([-.04,0,.405],[.284,0,.443]);
  }
  leg=(s,h)=>floor?[[.61,s*.18,.081],joint(h,[.61,s*.18,.081],[.06,s*.09,1],.429,.431),0]:decline?[[.417,s*.124,.727],[.27,s*.124,1.095],0]:foot([floor?.635:.47,s*.238,.08]);
  if(decline)tube([.42,-.27,.801],[.42,.27,.801],.056,dark);
  camera=-49;elev=29;
  if(neck){
   const prone=id==='neck-ext',sign=prone?-1:1;
   headTilt=prone?18*(1-q):q*19;track='head';camera=-78;elev=18;
   if(prone)leg=s=>[[-.85,s*.116,.538],[-.424,s*.115,.549],-72];
   const offset=prone?.098:.116;
   arm=(s,p)=>hands(at(.058,s*.091,sign*(offset+.028)),[-.24*sign,s,.46]);
   props=()=>{
    const point=d=>at(.058,0,sign*(offset+d));
    tube(point(-.005),point(.013),.067,light,.058);
    tube(point(.013),point(.036),.091,iron);
    tube(point(.036),point(.039),.072,dark);
    tube(point(.039),point(.041),.021,steel)
   };
   move('Исходное положение','Плавное движение','Медленный возврат')
  }
  else if(id==='pullover'){
   arm=(s,p)=>hands(add(p,[-.6*sin(q*1.54),-.135*s,.595*cos(q*1.54)]),[0,s,-.12]);weights=false;
   props=([a,b])=>dumb(mix(a.hand,b.hand,.5),Z);move('Над грудью','За голову','К груди')
  }else if(id==='skull'){
   arm=(s,p)=>{const e=add(p,[-.054,0,.311]);return [add(e,sag(180+97*q,.345)),e]};bar=true;
   move('Руки над грудью','Сгибание локтей','Разгибание')
  }else{
   const w=id==='cg-bench'?.225:db?.441:.412;
   arm=(s,p)=>{
    if(fly){const a=q*1.48;return hands(add(p,[.018,s*(-.092+.684*sin(a)),.63*cos(a)]),[.8,s,-.25])}
    const y=db?.18+(w-.18)*q:w, x=incline?.083:decline?.138:.158;
    const dx=smith?x:.018+(x-.018)*q, dz=sqrt(.66**2-(y-.193)**2-dx**2);
    return hands(add(p,[dx,s*(y-.193),dz*(1-q)+(floor?.303:incline?.115:decline?.202:.17)*q]),[x,s*(w-.193),-.183])
   };
   bar=!db;handAxis=fly?X:Y;
   move('Опора и хват',fly?'Разведение':'Опускание',fly?'Сведение':'Жим вверх');
   warning=smith?'Проверь положение скамьи и страховочных упоров с пустым грифом. Не отбивай гриф от груди.':'Не теряй опору лопатками и не отбивай вес в нижней точке.'
  }
 }else if(is('chest-press','incline-machine','pec-deck','crossover','low-cable-fly','high-cable-fly','svend','reverse-pec-deck','cable-rear-delt','band-pull-apart')){
  const seated=equip==='machine',rev=is('reverse-pec-deck','cable-rear-delt','band-pull-apart'),press=is('chest-press','incline-machine','svend');
  lean=id==='incline-machine'?-25:seated||id==='svend'?0:10;
  if(seated)sit(!rev);else if(!rev&&id!=='svend')leg=s=>foot([s*.235,s*.17,.08]);
  const v=rev?1-q:q, tilt=(id==='low-cable-fly'?-.37:id==='high-cable-fly'?.37:0)*(1-2*v);
  arm=(s,p)=>{
   if(press)return hands(add(p,[.146+.456*q,s*(id==='svend'?-.15:.105-.07*q),id==='incline-machine'?.04+.215*q:-.08]),[-1,s*.63,-1]);
   const a=v*(id==="band-pull-apart"?1.43:1.69);
   return hands(add(p,[(.575-abs(tilt)*.3)*sin(a)+.045,s*(.528*cos(a)-.073*v),-.055+tilt]),[-.45,s,-.64])
  };
  props=ls=>{
   if(id==='svend'){const p=mix(ls[0].hand,ls[1].hand,.5);tube(add(p,Y,-.03),add(p,Y,.03),.125,iron)}
   else if(id==='band-pull-apart')tube(ls[0].hand,ls[1].hand,.014,red);
   else for(const {hand:h,s} of ls){
    if(seated){const b=[rev?.65:-.22,s*.455,1.59];tube(h,b,.025,iron);tube(add(h,Z,-.095),add(h,Z,.095),.019,dark);tube(b,[rev?.65:-.22,0,1.59],.028,iron)}
    else cable(h,[rev?.87:-.32,(rev?-s:s)*.995,id==='low-cable-fly'?.06:id==='high-cable-fly'?1.99:1.415])
   }
   if(seated)post([rev?.65:-.22,0,1.59]);
   if(rev&&seated)pad([.19,0,.642],[.19,0,1.107])
  };
  move('Положение плеч',rev?'Разведение':press?'Жим':'Сведение','Плавный возврат')
 }else if(is('pushup','wide-pushup','incline-pushup','decline-pushup','diamond-pushup','plank','mountain-climber','pike-pushup','hspu','burpee')){
  const plank=id==='plank',climb=id==='mountain-climber',pike=id==='pike-pushup',inv=id==='hspu',burpee=id==='burpee';
  let dh=id==='incline-pushup'?.39:0,df=id==='decline-pushup'?.34:0;
  if(dh)block(0,dh,0,.86);if(df)block(-1.43,df);
  let z=dh+(plank?.36:climb?.675:.696-.413*q),a=Math.asin((z-df-.11)/1.44);
  lean=90-a/rad;hip=[-.551*cos(a),0,z-.551*sin(a)];
  let x=-1.396*cos(a);
  leg=(s,h)=>foot([x+(climb?.56*(1+s*sin(loop))*.5:0),s*.12,df+.123+(climb?.113*(1+s*sin(loop)):0)],-73);
  if(plank){hold=true;arm=(s,p)=>[[.32,s*.18,.052],[0,s*.196,.056]]}
  else if(pike){hip=[-.45,0,.865-.111*q];lean=125+6*q;leg=s=>foot([-.827,s*.15,.105],-30)}
  else if(inv){camera=-117;hip=[0,0,1.23-.213*q];lean=180;leg=s=>foot([.045,s*.124,hip[2]+.846],-90);box([.16,0,0],[.16,0,2.38],.73,.02,iron)}
  if(!plank)arm=(s,p)=>hands([pike?.02:0,s*(id==='wide-pushup'?.43:id==='diamond-pushup'?.055:.29),dh+.051],[-1,s*.76,.05]);
  if(burpee){
   hip=keys(t,[0,0,.94],[-.16,0,.441],[-.54,0,.49],[-.16,0,.441],[0,0,1.09],[0,0,.94]);
   lean=keys(t,[2,0,0],[57,0,0],[73,0,0],[57,0,0],[0,0,0],[2,0,0])[0];
   leg=s=>foot(keys(t,[0,s*.15,.08],[0,s*.15,.08],[-1.28,s*.12,.128],[0,s*.15,.08],[0,s*.15,.235],[0,s*.15,.08]),-65*max(0,1-abs(t-.4)*5));
   arm=(s,p)=>t<.6?hands(keys(t*.5/.6,add(p,DOWN,.64),[.38,s*.24,.06],[.01,s*.24,.06],[.38,s*.24,.06],[.38,s*.24,.06],[.38,s*.24,.06], [.38,s*.24,.06]),[-1,s,0]):hands(add(p,sag((12*(1-ease((t-.6)/.154)))+167*sin(PI*(t-.6)/.4),.64)),[-1,s,0])
  }
  move('Положение корпуса',plank?'Удержание':climb?'Колено к груди':burpee?'Упор лёжа':'Опускание',plank?'Дыхание':burpee?'Подъём и прыжок':'Возврат');camera=inv?-125:-65
 }else if(is('dips','assist-dips','bench-dips')){
  const low=id==='bench-dips',assist=id==='assist-dips';lean=low?0:assist?6+7*q:12+9*q;
  hip=[low?.18:0,0,(low?.51:1.1)-.282*q];
  leg=s=>assist?[[-.423,s*.125,hip[2]-.406],[.005,s*.125,hip[2]-.424],-75]:low?foot([.935,s*.13,.081]):[[ -.28,s*.113,hip[2]-.641],[.057,s*.113,hip[2]-.418],-45];
  const z=low?.44:1.015;
  arm=(s,p)=>hands([low?-.012:0,s*.283,z],BACK);
  if(low)bench([-.47,0,.352],[0,0,.352],.82);
  else for(const s of sides){tube([-.324,s*.283,z],[.32,s*.283,z],.025,steel);post([.302,s*.283,z])}
  if(assist)pad([-.23,0,hip[2]-.512],[.196,0,hip[2]-.512],.45);
  track='shoulder';move('Упор','Сгибание локтей','Подъём')
 }else if(is('pullup','assist-pullup','chinup','neutral-pullup','leg-raise','hanging-knee','dead-hang')){
  const raise=is('leg-raise','hanging-knee'),assist=id==='assist-pullup',neutral=id==='neutral-pullup';
  hold=id==='dead-hang';hip=[0,0,1.174+(raise||hold?0:q*.498)];lean=raise||hold?0:-7*q;
  const w=id==='chinup'?.204:neutral?.254:.355;
  arm=(s,p)=>hands([0,s*w,2.36],[-.49,s*.96,-1]);
  leg=(s,h)=>{
   const k=add(h,sag(raise?101*q:assist?4:0,.427));
   const a=add(k,sag(assist?-79:id==='hanging-knee'?0:raise?88*q:-9,.421));return [a,k,-31]
  };
  if(neutral){for(const s of sides){tube([-.19,s*w,2.36],[.19,s*w,2.36],.021,iron);tube([.19,s*w,2.36],[.19,s*.634,2.36],.025,steel);post([.19,s*.634,2.36])}}else rack(2.36);
  if(assist)pad([-.34,0,hip[2]-.526],[.14,0,hip[2]-.526],.41);
  if(raise)lower();track=raise?'ankle':'shoulder';move('Хват и вис',raise?'Подъём ног':hold?'Удержание':'Подтягивание','Контроль корпуса')
 }else if(is('lat-pulldown','wide-pulldown','close-pulldown','reverse-pulldown','high-row','straight-pulldown','face-pull','triceps-push','rope-pushdown','cable-crunch','ski-erg')){
  const straightPull=id==='straight-pulldown',push=is('triceps-push','rope-pushdown'),face=id==='face-pull',crunch=id==='cable-crunch',ski=id==='ski-erg';
  const w=id==='wide-pulldown'?.484:id==='close-pulldown'?.112:id==='reverse-pulldown'?.215:.349;
  if(push){lean=8;arm=(s,p)=>{const e=add(p,[-.016,0,-.315]);return [add(add(e,sag(100-87*q,.346)),Y,s*(id==='rope-pushdown'?.07*q-.056:0)),e]}}
  else if(face){arm=(s,p)=>hands(add(p,[.649-.509*q,s*(-.108+.235*q),.149*q]),[-.45,s,.18])}
  else if(crunch){kneel();lean=17+44*q;bend=35*q;arm=(s,p)=>hands(add(p,[.172,-.075*s,-.04-.167*q]),[1,0,-1]);track='head'}
  else if(straightPull||ski){lean=ski?9+56*q:21;if(ski)hip=[-.166*q,0,.935-.123*q];arm=(s,p)=>straight(p,sag((ski?143:121)-(ski?155:131)*q,1))}
  else{
   lean=id==="high-row"?-4:-9;sit(false);tube([.28,-.295,.705],[.28,.295,.705],.064,dark);
   arm=(s,p)=>id==="high-row"?hands(add(p,[.49-.271*q,s*.105,.395-.495*q]),[-1,s*.45,-1]):hands(add(p,[.226+.07*q,s*(w-.193),(.59-.65*q)-(w-.33)*.36*(1-q)]),[-.85,s*.59,-1])
  }
  props=ls=>{
   const p=mix(ls[0].hand,ls[1].hand,.5),h=crunch?[-.35,0,1.88]:face?[1.12,0,1.486]:[push||ski||straightPull?.927:.226,0,push?2.08:2.1];
   if(id!=='high-row'){
    const base=add(h,X,crunch?-.307:.522);
    post(base);box(h,base,.074,.061);
    for(let i=0;i<8;i++){const a=[base[0],0,.092+i*.032];box(a,add(a,Z,.028),.31,.16,dark)}
   }
   if(crunch||face||id==='rope-pushdown'||ski){
    for(const l of ls)cable(l.hand,add(h,Y,l.s*(ski?.33:.02)))
   }else if(id==='high-row'){
    for(const l of ls){tube(l.hand,[.937,l.s*.33,1.76],.03,iron);tube(add(l.hand,X,-.08),add(l.hand,X,.08),.019,dark)}
   }else{
    const b=push?.23:w+.106;tube(add(p,Y,-b),add(p,Y,b),.017,steel);cable(p,h)
   }
  };
  move('Исходное положение',push?'Разгибание':crunch?'Скручивание':'Тяга','Плавный возврат')
 }else if(is('row','db-row','cable-row','t-row','pendlay-row','yates-row','seal-row','chest-row','machine-row','meadows-row','single-cable-row','inverted-row','row-erg')){
  const low=is('cable-row','single-cable-row','machine-row','row-erg'),one=is('single-cable-row','meadows-row','db-row'),erg=id==='row-erg',inv=id==='inverted-row';
  if(low){
   lean=erg?18-31*q:0;hip=[erg?.32-.32*clamp(q*1.6):0,0,.492];
   leg=s=>foot([id==='machine-row'?.46:.762,s*.148,id==='machine-row'?.081:.168],15);
   if(erg){pad(add(hip,[-.11,0,-.139]),add(hip,[.11,0,-.139]));box([-.35,0,.24],[1.08,0,.24],.09,.085);post([.816,0,.24]);post([-.26,0,.24])}else seat(false);
   if(id==='machine-row'){post([.798,0,.239]);box([.798,-.291,.221],[.798,.291,.221],.061,.066,iron,X)}
   if(id==='machine-row')pad([.19,0,.691],[.19,0,1.016],.24);
   else for(const s of sides)box([.793,s*.146,.065],[.87,s*.146,.326],.145,.05)
  }else if(inv){
   const z=.41+.423*q;lean=-90+Math.asin((z-.085)/1.383)/rad;hip=[.55*cos((lean+90)*rad),0,z-.55*sin((lean+90)*rad)];
   leg=s=>foot([1.383*cos((lean+90)*rad),s*.13,.09],63);rack(1.054);track='shoulder'
  }else{
   lean=id==='seal-row'?90:id==='chest-row'?55:id==='yates-row'?30:id==='pendlay-row'?83:id==='db-row'?76:id==='meadows-row'?61:46;
   hip=[-.283,0,id==='seal-row'?.85:id==='pendlay-row'?.803:.85];
   if(id==='db-row'){
    bench([-.547,.14,.395],[.486,.14,.395],.28);
    leg=s=>s>0?[[-.694,.14,.486],[-.273,.14,.455],-77]:foot([-.218,-.285,.08])
   }
   if(is('seal-row','chest-row')){
    bench([-.45,0,.677],[.16,0,id==='seal-row'?.677:1.04],.265);
    leg=(s,h)=>id==='seal-row'?[add(h,X,-.843),add(h,X,-.425),-63]:foot([-.693,s*.157,.081])
   }
  }
  arm=(s,p)=>{
   if(inv)return hands([0,s*.305,1.054],[1,s*.6,-.4]);
   if(one&&s===1)return id==='db-row'?hands([.325,.168,.477]):straight(p,[.186,.066,-.974]);
   const f=erg?clamp((q-.54)/.46):q;
   const dest=low?[p[0]+.65-.38*f,s*(id==='machine-row'?.266:.15),p[2]-.083-.119*f]:[p[0]-.306*f,s*(id==='t-row'?.094:.307),p[2]-.646+.343*f];
   return hands(dest,[-1,s*.325,.08])
  };
  if(id==='db-row')weights=false;if(id==='chest-row')handAxis=X;
  props=ls=>{
   const a=ls[0].hand,b=ls[1].hand,p=one?a:mix(a,b,.5);
   if(id==='db-row')dumb(a,X);
   else if(id==='machine-row')for(const h of [a,b]){tube(add(h,Z,-.11),add(h,Z,.11),.017,dark);tube(h,[.81,h[1],.21],.032,iron)}
   else if(low){if(!one)tube(a,b,.021,steel);cable(p,[1.212,0,erg?.54:.39]);if(erg)tube([1.18,-.087,.52],[1.18,.087,.52],.199,iron)}
   else if(is('t-row','meadows-row')){const end=id==='t-row'?[-1.28,0,.04]:[.11,-1.627,.04];tube(p,end,.023,steel);tube(p,add(p,unit(sub(p,end)),.09),.155,iron);if(!one)tube(a,b,.02,silver)}
   else if(!inv&&!db)lengthBar(p,id==='pendlay-row'?.216:.144)
  };
  move('Исходное положение',erg?'Толчок и тяга':'Тяга к корпусу','Обратный ход')
 }else if(is('deadlift','rdl','db-rdl','single-rdl','stiff-deadlift','good-morning','trap-deadlift','sumo-deadlift','rack-pull','kb-swing','pull-through','power-clean','kb-clean','kb-snatch')){
  const classic=is('deadlift','sumo-deadlift','trap-deadlift','rack-pull','power-clean'),sumo=id==='sumo-deadlift',one=id==='single-rdl',clean=is('power-clean','kb-clean','kb-snatch'),swing=id==='kb-swing',good=id==='good-morning';
  const d=clean?1-clamp(q*1.66):classic?1-q:q,catching=clean?clamp((q-.6)/.4):0;
  lean=(sumo?39:id==='rack-pull'?36:one?78:classic?55:65)*d;
  spread=sumo?.34:.145;
  hip=[-(one?.148:classic?.278:id==='stiff-deadlift'?.264:.34)*d,0,.935-(sumo?.301:id==='rack-pull'?.115:classic?.353:one?.052:id==='stiff-deadlift'?.054:.133)*d-.125*sin(catching*PI)];
  if(one)leg=(s,h)=>s===1?[add(h,sag(-lean,.845)),add(h,sag(-lean,.423)),-73]:foot([0,-.14,.08]);
  arm=(s,p)=>{
   if(good)return hands(add(p,[-.084,.181*s,.039]),[-1,s,-1]);
   if(swing||id==='pull-through'){
    const a=swing?78-78*d:12-35*d;
    return hands(add(add(p,sag(a,.631)),Y,-.131*s),BACK)
   }
   if(clean&&id!=='power-clean'&&s>0)return armsDown(s,p);
   const v=[one?p[0]-.107*d:.087-(classic?.042:.06)*d,s*(sumo?.167:db?.271:id==='trap-deadlift'?.332:.267),p[2]-.644];
   if(clean){
    const t=catching,dx=id==='kb-snatch'?.109:.165;
    const goal=add(p,[dx,.025*s,id==='kb-snatch'?.627:.055]);
    const pos=mix(v,goal,t);pos[0]+=.074*sin(PI*t);
    return hands(pos,[.86*t,s*(1.12-.73*t),-.75])
   }
   return hands(v,BACK)
  };
  handAxis=X;
  props=ls=>{
   const a=ls[0].hand,b=ls[1].hand,p=mix(a,b,.5);
   if(good)lengthBar(p);
   else if(id==='trap-deadlift'){for(const s of sides){const h=add(p,Y,.33*s);tube(add(h,X,-.26),add(h,X,.26),.018,silver);for(const j of sides)tube(add(h,X,.26*j),add(h,Y,.26*s),.018,steel);tube(add(h,Y,.259*s),add(h,Y,.42*s),.026,silver);tube(add(h,Y,.32*s),add(h,Y,.393*s),.193,dark)}}
   else if(swing)bell(p);else if(id==='pull-through')cable(p,[-1.28,0,.09]);else if(clean&&id!=='power-clean')bell(a);
   else if(!db){lengthBar(p,classic?.216:.151);if(id==='rack-pull')for(const s of sides)block(.06,.388,s*.786,.25)}
  };
  lower();track='hand';move('Положение спины',clean?'Разгибание и приём':classic?'Подъём':'Наклон таза','Обратное движение')
 }else if(is('hyperext','glute-hyper','reverse-hyper','superman','cobra','foam-roll')){
  const hyper=id.includes('hyper')&&id!=='reverse-hyper',rev=id==='reverse-hyper',foam=id==='foam-roll';
  hip=[foam?.22*q:0,0,hyper?.735:rev?.934:foam?.219:.117];lean=hyper?98-53*q:id==='cobra'?90-38*q:id==='superman'?90-13*q:90;
  if(hyper){
   if(id==='glute-hyper')bend=10;leg=(s,h)=>[add(h,sag(-45,.844)),add(h,sag(-45,.43)),-15];
   arm=(s,p)=>hands(add(p,[.108,-s*.299,-.165]),[1,s,-1]);pad([-.246,0,.345],[.014,0,.611],.46);post([-.13,0,.48]);tube([-.663,-.31,.182],[-.663,.31,.182],.058,dark)
  }else{
   const a=rev?-14-76*q:id==='superman'?-90-12*q:-88;
   leg=(s,h)=>[add(h,sag(a,.85)),add(h,sag(a,.431)),-87];
   if(rev){bench([.012,0,.776],[.921,0,.776]);arm=(s,p)=>hands([.907,s*.17,.775])}
   else if(id==='superman')arm=(s,p)=>straight(p,sag(90+15*q,1));
   else if(foam){tube([-.222,-.321,.077],[-.222,.321,.077],.079,iron);arm=(s,p)=>hands([p[0]+.532,s*.235,.047],[-1,s*.143,-.63])}
   else arm=(s,p)=>hands([.456,s*.224,.052],[-1,s,0])
  }
  lower();track=rev?'ankle':'shoulder';move('Опора',foam?'Прокат':'Подъём','Возврат')
 }else if(is('squat','front-squat','goblet','hack-squat','smith-squat','box-squat','zercher','pistol','sissy','wall-sit','jump-squat','box-jump','belt-squat','plie','thruster','wall-ball')){
  lower();
  const wall=id==='wall-sit',hack=id==='hack-squat',jump=is('box-jump','jump-squat'),front=is('front-squat','goblet','zercher','thruster','wall-ball'),press=is('thruster','wall-ball');
  hold=wall;const d=wall?1:press?1-clamp(q*1.68):jump?max(0,(q-.4)/.6):q,f=press?clamp((q-.61)/.39):0;
  const air=jump?sin(PI*clamp((t-.58)/.355)):0,onBox=id==='box-jump'?ease((t-.58)/.355):0;
  const dx=.715*onBox,dz=.365*onBox+.278*air;
  if(id==="box-jump")block(.715,.365);
  lean=wall?0:hack?-36:id==='sissy'?-26*d:front?17*d:smith?13*d:30*d;
  spread=id==='plie'?.317:.182;
  hip=[dx-(wall?.426:id==='sissy'?-.141:hack?.33-.185*d:smith?.132+.126*d:front?.166*d:.245*d),0,.931+dz-(hack?.063:0)-(wall?.377:id==='sissy'?.204:hack?.407:smith?.455:.467)*d-(id==='plie'?.04:0)];
  leg=(s,h)=>id==='pistol'&&s>0?[add(h,sag(30+62*d,.84)),add(h,sag(30+62*d,.423)),45]:foot([dx,s*spread,.08+dz+(id==='sissy'?.062*d:0)],id==='sissy'?-29*d:0);
  if(wall)box([-.593,0,0],[-.593,0,1.65],.671,.056);
  if(elapsed>.66&&id==='box-jump'){
   const v=(elapsed-.66)/.34,k=ease(v),a=ease(v*1.7),b=ease((v-.43)/.57);
   hip=[.715*(1-k),0,.931+.365*(1-k)-.149*sin(PI*k)];lean=15*sin(PI*k);
   leg=s=>{const f=s<0?a:b;return foot([.715*(1-f),s*.182,.08+.365*(1-f)+.151*sin(PI*f)])}
  }
  if(id==="box-squat"){hip[0]-=.077*d;hip[2]+=.01*d;lean=36*d;block(-.365,.355)}
  if(hack){pad([-.205,0,.18],[-1.076,0,1.445],.51);box([-.205,0,.018],[.282,0,.018],.681,.04)}
  arm=(s,p)=>{
   if(id==='plie')return hands(add(p,[.113,-s*.139,-.62]));
   if(id==='belt-squat'||wall||jump||is('sissy','pistol'))return straight(p,sag(jump?10+114*air:wall?14:84,1));
   if(front||hack)return hands(add(p,[hack?.18:.167,s*(id==='goblet'?-.131:id==='wall-ball'?-.077:.049),id==='zercher'?-.102:.023+f*.593]),[1,s*.31,id==='front-squat'?0:-1]);
   return hands(add(p,[-.083,.203*s,.01]),[-1,s*.6,-1])
  };
  weights=false;
  props=ls=>{
   const h=mix(ls[0].hand,ls[1].hand,.5);
   if(id==='plie'||id==='goblet')dumb(h,Z);
   else if(id==='wall-ball'){ball(add(h,[.082+.54*f*f,0,.02+.48*f*f]),.138,iron);box([.984,0,0],[.984,0,2.77],.51,.03)}
   else if(id==='belt-squat'){const mid=add(hip,[sin(lean*rad),0,cos(lean*rad)],.106);
    tube(add(mid,Z,-.049),add(mid,Z,.049),.184,iron,.146);
    for(const s of sides)tube(add(mid,[.092,s*.142,-.033]),[hip[0]+.093,0,hip[2]-.216],.018,steel);
    tube([hip[0]+.093,0,hip[2]-.216],[hip[0]+.093,0,.064],.011,silver);
    tube([hip[0]+.093,0,0],[hip[0]+.093,0,.069],.082,dark)}
   else if(hack)for(const l of ls)pad(add(l.shoulder,[-.186,0,.062]),add(l.shoulder,[.094,0,.158]),.131);
   else if(equip==='barbell'||smith)lengthBar(smith?[-.21,0,h[2]]:h)
  };
  move('Опора на стопы',press?'Вставание и жим':wall?'Удержание':'Приседание',jump?'Прыжок и приземление':wall?'Дыхание':'Возврат')
 }else if(is('lunge','bulgarian','split-squat','walk-lunge','reverse-lunge','stretch-hip','step-up')){
  lower();handAxis=X;const step=id==='step-up',bul=id==='bulgarian',stretch=id==='stretch-hip',dynamic=is('lunge','reverse-lunge','walk-lunge'),rev=id==='reverse-lunge';
  const d=dynamic?clamp(q*2.7):1,shift=dynamic?(rev?-.25:.454)*d:0;
  hip=step?[-.241+.536*q,0,.878+.419*q]:[.093*d+shift,0,stretch?.42:.912-.405*q-.064*d];
  lean=stretch?0:step?21*(1-q):bul?19:11;
  if(step){block(.303,.36);leg=s=>s<0?foot([.298,-.121,.44]):foot([-.322+.61*q,.129,.082+.358*q+.091*sin(PI*q)])}
  else leg=s=>s<0?foot([shift+.441*d,-.133,.08+(dynamic&&!rev?.08*sin(d*PI):0)]):foot([shift-(bul?.551:.422)*d,.14,bul?.483:.08+.069*d+(dynamic&&rev?.086*sin(d*PI):0)],bul?-80:-52*d);
  if(id==='walk-lunge'&&t>.55){
   const f=ease((t-.55)/.43);
   hip[0]=.547+.339*f;
   leg=s=>s<0?foot([.895,-.133,.08]):foot([.032+.811*f,.14,.08+.149*sin(PI*f)+.069*(1-f)],-52*(1-f))
  }
  if(elapsed>.66&&id==='walk-lunge'){
   const v=(elapsed-.66)/.34,k=ease(v);hip=[.886*(1-k),0,.912-.045*sin(PI*k)];
   leg=s=>{const f=s>0?ease(v*1.65):ease((v-.38)/.62);return foot([(s<0?.895:.843)*(1-f),s<0?-.133:.14,.08+.118*sin(PI*f)])}
  }
  if(bul)bench([-.763,0,.362],[-.487,0,.362],.611);
  if(stretch)leg=s=>s<0?foot([.517,-.14,.081]):[[-.485,.138,.07],[-.066,.138,.054],-89];
  move('Положение стоп',step?'Подъём':'Сгибание ног','Плавный возврат')
 }else if(is('leg-press','press-calf')){
  lower();lean=-45;hip=[0,0,.371];seat();
  const calf=id==='press-calf',d=calf?0:q;
  const a=[.691-.242*d,0,.853-.237*d];
  leg=s=>foot(add(a,Y,s*.16),135-(calf?23*q:0));
  const b=add(a,[.072+(calf?.049*q:0),0,.072+(calf?.049*q:0)]);
  box(add(b,[-.24,0,.24]),add(b,[.24,0,-.24]),.735,.044);
  for(const s of sides){tube([.014,s*.413,.18],[1.06,s*.413,1.226],.027,steel);tube(add(b,Y,s*.34),add(b,Y,s*.535),.123,iron)}
  arm=(s,p)=>hands([-.081,s*.233,.317],[-1,s,0]);track='ankle';move('Опора',calf?'Работа стоп':'Сгибание ног',calf?'Возврат':'Жим платформы')
 }else if(is('leg-ext','leg-curl','lying-leg-curl','seated-leg-curl','hip-add','hip-abd','seated-calf','wrist-curl','reverse-wrist')){
  const prone=id==='lying-leg-curl',calf=id==='seated-calf',wrist=id.includes('wrist'),open=is('hip-add','hip-abd');
  if(!wrist)lower();track=wrist?'hand':'ankle';
  if(prone){lean=90;hip=[0,0,.68];bench([-.367,0,.525],[.85,0,.525]);arm=(s,p)=>hands([.805,s*.212,.519]);leg=(s,h)=>{const k=add(h,[-.423,0,-.042]);return [add(k,sag(-83-q*109,.42)),k,-81-109*q]}}
  else{
   lean=wrist?26:-6;hip=[0,0,.558];seat(!wrist);
   if(calf){leg=s=>foot([.433,s*.135,.08+.08*q],-31*q)}
   else if(open){const a=.08+.865*(id==='hip-add'?1-q:q);camera=-19;leg=(s,h)=>{const k=add(h,[.422*cos(a),s*.422*sin(a),-.063]);return [add(k,[.027,0,-.414]),k,0]}}
   else if(!wrist)leg=(s,h)=>{const k=add(h,[.424,0,-.019]),a=id==='leg-ext'?-5+91*q:82-(id==='leg-curl'?94:87)*q;return [add(k,sag(a,.42)),k,a]};
   arm=(s,p)=>wrist?[[.58,s*.182,.653+(id==='wrist-curl'?1:-1)*.063*(2*q-1)],[.249,s*.18,.724]]:hands([.015,s*.264,.47],BACK);
   if(wrist){bar=true;pad([.202,0,.58],[.486,0,.58],.54)}
  }
  if(!wrist)props=ls=>{
   if(!open){
    const y=.306,ax=prone?-.427:.424,az=prone?.632:.538;
    box([ax,y,.048],[ax,y,az],.052,.059);box([ax,y,.041],[0,y,.041],.072,.061);
    tube([ax,y-.109,az],[ax,y+.053,az],.064,iron)
   }
   for(const l of ls){
   const b=open?add(l.knee,Y,l.s*(id==='hip-add'?-.077:.077)):calf?add(l.knee,Z,.125):mix(l.ankle,l.knee,.13);
   if(open)tube(add(b,Z,-.093),add(b,Z,.084),.059,dark);
   else{const p=add(b,unit(cross(sub(l.ankle,l.knee),Y)),id==='leg-ext'?.097:prone||calf?0:-.094);tube(add(p,Y,-.121),add(p,Y,.121),.061,iron);tube(add(p,Y,l.s*.122),add(l.knee,Y,l.s*.122),.024,steel)}
  }};
  move('Настройка опоры',open?id==='hip-add'?'Сведение':'Разведение':calf?'На носки':is('leg-ext','reverse-wrist')?'Разгибание':'Сгибание','Возврат')
 }else if(is('calf','smith-calf','tib-raise','nordic')){
  lower();const nordic=id==='nordic',tib=id==='tib-raise';track=nordic?'shoulder':'toe';
  if(nordic){kneel();lean=58*q;hip=add([0,0,.061],sag(180-lean,.42));leg=s=>[[-.425,s*.105,.078],[0,s*.105,.06],-89];arm=(s,p)=>hands(add(p,[.368,0,-.277]));tube([-.385,-.29,.155],[-.385,.29,.155],.064,iron)}
  else{
   lift=tib?0:q*.083;hip[2]+=lift;
   leg=s=>foot([0,s*.149,.081+lift],tib?29*q:-32*q);
   if(!tib){arm=(s,p)=>hands(add(p,[smith?-.064:.114,.18*s,.026]),[-1,s,-1]);
    if(smith)bar=true;else for(const s of sides){pad([-.176,s*.183,1.596+lift],[.171,s*.183,1.596+lift],.139);tube([-.248,s*.282,.02],[-.248,s*.282,1.89],.027,steel)}}
  }
  move('Опора',nordic?'Наклон':tib?'Носки вверх':'Пятки вверх','Контроль возврата')
 }else if(is('hip-thrust','glute-bridge','machine-thrust','single-thrust','frog-pump')){
  lower();track='hip';const benchTop=is('hip-thrust','machine-thrust'),frog=id==='frog-pump';
  const pivot=[-.535,0,benchTop?.538:.131];
  lean=id==="machine-thrust"?-59-29*q:benchTop?-55-35*q:-90-24*q;hip=add(pivot,sag(-lean,.55));
  if(benchTop)bench([-.681,0,.371],[-.374,0,.371],.776);
  leg=(s,h)=>id==='single-thrust'&&s>0?[add(h,[.579,0,.579]),add(h,[.297,0,.297]),42]:[[.48,s*(frog?.043:.16),.08],joint(h,[.48,s*(frog?.043:.16),.08],[.1,frog?s*1.52:0,1],.431,.437),0];
  const b=add(hip,Z,.153);
  arm=(s,p)=>benchTop?hands(add(b,Y,s*.283),[0,s,-1]):hands([.067,s*.276,.049],[0,s,-1]);
  if(id==='hip-thrust')lengthBar(b);
  if(id==='machine-thrust'){tube(add(b,Y,-.29),add(b,Y,.29),.073,iron);for(const s of sides)tube(add(b,Y,s*.288),[-.49,s*.288,.184],.03,steel)}
  move('Стопы и плечи','Подъём таза','Опускание таза')
 }else if(is('donkey-kick','fire-hydrant','bird-dog','cat-cow','child-pose','pigeon')){
  lower();lean=90;hip=[0,0,.48];
  const child=id==='child-pose',cat=id==='cat-cow',bird=id==='bird-dog',pigeon=id==='pigeon';
  if(cat){bend=-18+36*q;lean=99-19*q;headTilt=22*q-11;track='head'}
  if(child){hip=[-.36,0,.284];lean=101;hold=true}
  if(pigeon){hip=[0,0,.196];lean=39+31*q;leg=s=>s<0?[[.272,.156,.085],[.337,-.233,.073],-54]:[[-.833,.106,.066],[-.413,.106,.081],-84]}
  else leg=(s,h)=>{
   if(s>0||child||cat)return [[-.422,s*.105,.078],[0,s*.105,.06],-83];
   const k=id==='fire-hydrant'?add(h,[0,-.423*sin(q*1.28),-.423*cos(q*1.28)]):add(h,sag(-q*91,.425));
   return [add(k,sag(-87-(id==='donkey-kick'?91*q:0),.418)),k,-83-(id==='donkey-kick'?91*q:0)]
  };
  arm=(s,p)=>bird&&s>0?hands(mix([.55,s*.212,.051],add(p,X,.648),q),[0,s,-1]):hands([child?.851:pigeon?.76:.551,s*.21,.054],[-1,s*.61,0]);
  move('Опора',cat?'Округление':child?'Вытяжение':pigeon?'Наклон':'Подъём','Возврат')
 }else if(is('side-abd','copenhagen','side-plank')){
  lower();roll=-90;const cop=id==='copenhagen',abd=id==='side-abd';hold=!abd;
  hip=[0,0,abd?.215:cop?.553:.413];lean=abd?-90:cop?-90:-74;
  if(cop)bench([.293,0,.552],[.664,0,.552],.554);
  leg=(s,h)=>{const a=abd&&s>0?q*39:cop?(s>0?0:-17): -20;
   return [add(h,sag(90+a,.843)),add(h,sag(90+a,.425)),a+80]};
  arm=(s,p)=>s>0?hands(add(hip,Z,.211),[0,-1,.45]):abd?straight(p,BACK):hands([p[0],.34,.054],[0,-1,-1]);
  move('Опора на бок',abd?'Отведение ноги':'Удержание','Контроль таза')
 }else if(is('glute-kick','cable-abd','band-walk')){
  lower();track='ankle';lean=id==='glute-kick'?27:9;
  const walk=id==='band-walk';hip=[-.113,walk?.172*sin(loop):.08,.891-(walk?.087:0)];
  leg=(s,h)=>walk?foot([0,s*(.192+.135*q)+hip[1],.08+.044*max(0,s*sin(loop))]):s>0?foot([0,.164,.082]):[add(h,[-(id==='glute-kick'?.524:.051)*q,-(id==='cable-abd'?.518:.038)*q,-.77+.217*q]),null,-21];
  props=ls=>{if(walk)tube(ls[0].knee,ls[1].knee,.028,red);else cable(ls[0].ankle,id==='glute-kick'?[.975,-.126,.123]:[.1,1.08,.12])};
  if(!walk)arm=(s,p)=>hands(add(p,[.568,0,-.276]));
  move('Опорная нога',walk?'Шаг в сторону':'Отведение','Возврат')
 }else if(is('ohp','db-press','arnold','machine-ohp','smith-ohp','push-press','landmine-press','overhead-ext','cable-overhead')){
  const ext=id.endsWith('overhead')||id==='overhead-ext',land=id==='landmine-press',arnold=id==='arnold';
  if(is('db-press','machine-ohp','smith-ohp','arnold')){lean=-7;sit()}
  const dip=id==='push-press'?sin(PI*clamp(q*3)):0;
  hip[2]-=.157*dip;hip[0]-=.073*dip;
  if(ext){lean=id==='cable-overhead'?19:0;weights=false;arm=(s,p)=>{const e=add(p,[.08,-s*.079,.293]);return [add(e,sag(299-139*q-(id==='cable-overhead'?23:0),.345)),e]}}
  else arm=(s,p)=>land?s<0?hands([1.66-2.116*cos(.79+.183*q),-.193,.064+2.116*sin(.79+.183*q)],[.18,-.21,-1]):armsDown(s,p):
    hands(add(p,[smith?.137:.215-.172*q,s*((arnold?-.052+.173*sin(q*PI):.175)*(1-q)+.059*q),.026+.614*q]),[.178,s,-1]);
  bar=!ext&&!land&&(smith||equip==='barbell');if(arnold)handAxis=[cos(q*PI/2),sin(q*PI/2),0];
  props=ls=>{
   if(land){const p=ls[0].hand,b=[1.66,-.193,.064];tube(p,b,.022,steel);tube(mix(p,b,.081),mix(p,b,.12),.127,dark);block(1.66,.065,-.193,.26,.23)}
   if(id==='overhead-ext')dumb(mix(ls[0].hand,ls[1].hand,.5),Z);
   if(id==='cable-overhead')post([-.518,0,.487]);
   if(id==='cable-overhead')for(const l of ls)cable(l.hand,[-.518,l.s*.061,.46]);
   if(id==='machine-ohp')for(const l of ls){tube(l.hand,[-.55,l.s*.39,1.56],.03,iron);tube(add(l.hand,X,-.09),add(l.hand,X,.09),.017,dark)}
  };
  move('Опора и хват',ext?'Разгибание':'Жим вверх','Опускание')
 }else if(is('lateral','machine-lateral','cable-lateral','front-raise','rear-delt','shrug','barbell-shrug','upright-row','ext-rotation','y-raise')){
  const back=id==='rear-delt',y=id==='y-raise',shrugs=id.includes('shrug'),front=id==='front-raise';
  if(back||y){lean=y?64:72;hip=[-.268,0,.82];if(y)bench([-.402,0,.61],[.255,0,.96])}
  if(id==='machine-lateral')sit();
  if(shrugs){shrug=.074*q;track='shoulder'}
  handAxis=front||id==='barbell-shrug'?Y:X;
  bar=is('barbell-shrug','upright-row');
  camera=back?142:-30;
  arm=(s,p)=>{
   if(id==='ext-rotation'){const e=add(p,[.018,s*.023,-.313]);return [add(e,[.344*cos(1.59*q-.65),s*.344*sin(1.59*q-.65),0]),e]}
   if(shrugs)return straight(p,db?[.018,s*.111,-.99]:[.243,s*.053,-.967]);
   if(id==='upright-row')return hands(add(p,[.176,s*.082,-.629+.521*q]),[0,s,1]);
   if(id==='cable-lateral'&&s>0)return armsDown(s,p);
   const a=(id==='cable-lateral'?-.36:.119)+(id==='cable-lateral'?1.86:1.393)*q;
   const v=unit([front?sin(a):y?.878*sin(a):.129,front?0:s*sin(a)*(y?.632:1),-cos(a)+(y?.312*q:0)]);
   const e=add(p,v,.316);
   return [add(e,unit(add(v,front?Z:X,id==='machine-lateral'?2.9:.242)),.344),e]
  };
  props=ls=>{if(is('cable-lateral','ext-rotation'))cable(ls[0].hand,[.29,.938,id==='ext-rotation'?1.17:.065]);
   if(id==='machine-lateral')for(const l of ls){tube(l.elbow,[-.246,l.s*.205,1.12],.028,iron);ball(l.elbow,.069,dark)}
  };
  if(id==='ext-rotation'){const both=arm;arm=(s,p)=>s>0?armsDown(s,p):both(s,p)}
  move('Положение плеч',shrugs?'Подъём плеч':front?'Вперёд':id==='ext-rotation'?'Вращение':bar?'Тяга':'Разведение','Возврат')
 }else if(is('curl','db-curl','hammer','ez-curl','preacher','incline-curl','concentration','cable-curl','spider-curl','reverse-curl','machine-curl','kickback','machine-triceps')){
  const conc=id==='concentration',kick=id==='kickback',pre=is('preacher','machine-curl','machine-triceps'),ext=id==='machine-triceps',spider=id==='spider-curl';
  if(pre||conc||id==='incline-curl'){lean=conc?28:pre?5:-31;sit(!pre&&!conc);if(conc)leg=s=>foot([.392,s*.31,.081])}
  if(pre)pad([.106,0,.961],[.421,0,.663],.547);
  if(kick||spider){lean=spider?49:66;hip=[-.222,0,.813];if(spider)bench([-.43,0,.61],[.217,0,1.035],.244)}
  handAxis=is('hammer','kickback')?X:Y;
  arm=(s,p)=>{
   if((conc||kick)&&s>0)return hands([.308,.29,conc?.645:.724]);
   const e=add(p,sag(kick?-84:id==="machine-curl"?49:pre?42:conc?13:id==="cable-curl"?11:4,.318));
   if(is('curl','db-curl','ez-curl','reverse-curl','cable-curl')){
    const w=id==='db-curl'?.264-.052*q:id==='ez-curl'?.237:id==='reverse-curl'?.224:id==='cable-curl'?.157:.193;
    const a=id==='db-curl'?6+137*q:id==='reverse-curl'?11+117*q:id==='cable-curl'?19+117*q:10+131*q;
    if(id==='db-curl')handAxis=[cos(q*PI/2),sin(q*PI/2),0];
    return [add(add(e,sag(a,sqrt(.344**2-(w-.193)**2))),Y,s*(w-.193)),e]
   }
   return [add(e,sag(kick?2-85*q:pre?47+108*(ext?1-q:q):10+131*q,.343)),e]
  };
  bar=equip==='barbell';if(conc||kick)weights=false;
  props=ls=>{
   if(conc||kick)dumb(ls[0].hand,handAxis);
   if(id==='cable-curl'){tube(ls[0].hand,ls[1].hand,.018,silver);cable(mix(ls[0].hand,ls[1].hand,.5),[.537,0,.068])}
   if(equip==='machine')for(const l of ls)tube(l.hand,add(l.elbow,Y,l.s*.116),.021,iron)
  };
  move('Локти и хват',ext||kick?'Разгибание':'Сгибание','Возврат')
 }else if(is('crunch','decline-crunch','dead-bug','bicycle','v-up','reverse-crunch','hollow','russian-twist','turkish-getup')){
  const dec=id==='decline-crunch',bug=id==='dead-bug',bike=id==='bicycle',fold=id==='v-up',tw=id==='russian-twist',rev=id==='reverse-crunch',get=id==='turkish-getup';
  hip=[0,0,dec?.734:rev?.122+.105*q:.124];
  lean=tw?-39:fold?-82+44*q:dec?-109+27*q:bike?-72:bug||rev?-90:-89+17*q;hold=id==='hollow';
  if(hold)lean=-76;
  if(dec)bench([-.874,0,.267],[.303,0,.673]);
  if(bike||tw)twist=(bike?23:47)*sin(loop);
  if(get){hip=keys(q,[0,0,.128],[.052,0,.31],[.098,0,.498],[.086,0,.503],[.362,0,.922]);track='hip'}
  if(get){lean=-90+90*clamp(q*1.39);camera=-46}
  leg=(s,h)=>{
   const v=bug?(s>0?q:0):bike?.5+.5*s*sin(loop):0;
   if(get){
    if(s<0)return foot([.475,-.153,.082]);
    const v=ease((q-.16)/.41),u=ease((q-.77)/.23);
    return foot([.831-1.228*v+.676*u,.116+.282*sin(PI*v),.085+.117*sin(PI*v)+.127*sin(PI*u)],-49*v*(1-u))
   }
   if(bug||bike||fold||rev||hold){
    const k=add(h,sag(rev?166+42*q:fold?102+46*q:hold?107:176-67*v,.428));
    return [add(k,sag(fold?102+46*q:hold?107:rev?96+42*q:90+19*v,.421)),k,45]
   }
   return foot([dec?.477:tw?.661:.545,s*.129,dec?.736:tw?.14:.082])
  };
  arm=(s,p)=>{
   if(get)return s<0?straight(p,Z):hands(mix([p[0]-.05,.42,max(.066,p[2]-.576)],add(p,DOWN,.636),clamp((q-.56)*3)));
   if(tw)return hands(add(p,[.539*cos(twist*rad),.539*sin(twist*rad)-s*.146,-.1]),DOWN);
   if(bug)return straight(p,sag(180+(s<0?73*q:0),1));
   if(fold)return straight(p,sag(245-165*q,1));
   if(hold)return straight(p,sag(249,1));
   if(rev)return hands([.082,s*.255,.05]);
   return hands(add(p,[-.107,s*-.06,.106]),[.08,s,.62])
  };
  if(get)props=ls=>bell(ls[0].hand);
  else if(!bug)track=rev?'knee':'head';
  move('Положение корпуса',get?'Подъём через колено':bug?'Рука и нога':tw?'Поворот':hold?'Удержание':'Сокращение','Контроль корпуса')
 }else if(is('ab-wheel','pallof','woodchop','l-sit')){
  if(id==='ab-wheel'){
   kneel();lean=58+19*q;hip=add([0,0,.058],sag(180-58*q,.421));leg=s=>[[-.423,s*.105,.074],[0,s*.106,.061],-84];
   arm=(s,p)=>hands([hip[0]+.551*sin(lean*rad)+sqrt(max(0,.655**2-(hip[2]+.551*cos(lean*rad)-.107)**2)),s*.134,.107]);
   props=ls=>{const x=ls[0].hand[0];tube([x,-.049,.107],[x,.049,.107],.105,dark);tube([x,-.19,.107],[x,.19,.107],.016,steel)}
  }else if(id==='l-sit'){
   hold=true;hip=[0,0,.326];lean=-7;leg=(s,h)=>[add(h,X,.849),add(h,X,.425),49];arm=(s,p)=>hands([0,s*.232,.247]);for(const s of sides)bench([-.2,.232*s,.153],[.236,.232*s,.153],.084)
  }else{
   const wood=id==='woodchop';twist=wood?45-90*q:0;arm=(s,p)=>hands([wood?.31:.211+.39*q,wood?.391-.782*q:s*.037,wood?1.628-.533*q:1.398],[-1,s,-.322]);props=ls=>cable(ls[0].hand,[.21,1.013,wood?2.132:1.398])
  }
  move('Положение корпуса',id==='pallof'?'Жим':hold?'Удержание':id==='woodchop'?'Поворот':'Прокат','Возврат')
 }else if(is('run','treadmill','sprint','farmer','walk','incline-walk','stairs','ellipse','bike','air-bike','sled-push','swim')){
  lower();track='ankle';const cycle=is('bike','air-bike'),ell=id==='ellipse',stair=id==='stairs',fast=is('run','treadmill','sprint'),sled=id==='sled-push',swim=id==='swim',belt=is('treadmill','incline-walk');
  lean=swim?90:cycle?29:sled?38:id==="treadmill"?8:fast?12:5;camera=-68;handAxis=X;
  hip=swim?[0,0,.447]:cycle?[0,0,.895]:[sled?-.181:0,0,(stair?.985:ell?.941:fast?.871:sled?.767:.893)+.029*cos(loop*2)];
  const step=id==='sprint'?.456:fast?.374:.296;
  leg=(s,h)=>{
   if(swim){const k=add(h,sag(-90+s*sin(loop)*12,.428));return [add(k,sag(-94+s*cos(loop)*24,.421)),k,-81]}
   const f=s*sin(loop),r=s*cos(loop);
   if(cycle)return foot([.202+.169*f,s*.121,.346+.169*r]);
   const x=stair?.236+.059*f:step*f;
   return foot([x,s*.112,(ell?.197:stair?.301:.08)+(ell?.094*r:stair?.144*r:(fast?.319:.097)*max(0,r))+(id==='incline-walk'?.118*x:0)],fast?-46*max(0,r):0)
  };
  arm=(s,p)=>{
   if(cycle||ell)return hands([(ell?.48:.73)+(id==='bike'?0:-s*sin(loop)*.13),s*.27,ell?1.343:1.245]);
   if(sled)return hands([.413,s*.311,1.065]);if(swim)return straight(p,sag(90+360*t+(s>0?180:0),1));
   const a=-s*sin(loop)*(fast?44:id==='farmer'?5:21),e=add(p,sag(a,.316));return [add(e,sag(a+(fast?86:id==='farmer'?4:25),.344)),e]
  };
  props=ls=>{
   if(belt){box([-.72,0,id==='incline-walk'?-.124:-.046],[.78,0,id==='incline-walk'?.047:-.046],.65,.093);post([.682,0,1.09]);pad([.566,0,1.111],[.741,0,1.192],.438)}
   if(cycle){pad([-.138,0,.747],[.143,0,.747],.243);post([0,0,.738]);tube([0,0,.12],[.73,0,1.211],.038,iron);tube([.603,-.067,.32],[.603,.067,.32],.281,dark)}
   for(const l of ls){
    if(cycle||ell||stair){const p=add(l.ankle,[.06,0,-.077]);box(add(p,X,-.109),add(p,X,.186),.155,.044);tube(p,[cycle?.256:.419,0,cycle?.271:.073],.022,steel)}
    if(cycle||ell||sled)tube(l.hand,[sled?.416:.598,l.s*.246,sled?.041:.244],.026,iron)
   }
   if(sled){block(.435,.093,0,.682,.74);tube([.432,0,.096],[.432,0,.274],.199,dark)}
  };
  move('Положение тела',swim?'Гребок':cycle?'Вращение педалей':'Перенос веса','Ритм')
 }else if(is('jump-rope','jumping-jack','battle-ropes','boxing')){
  const rope=id==='jump-rope',jack=id==='jumping-jack',boxer=id==='boxing';
  if(jack||rope){hip[2]+=(jack?.094*sin(q*PI):.115*(1-cos(loop))*.5)-(jack?.114*q:0);leg=s=>foot([0,s*(.131+(jack?.366*q:0)),.081+(jack?.094*sin(q*PI):.107*(1-cos(loop))*.5)],-9)}
  else{hip=[-.134,0,.809];lean=17;twist=boxer?16*sin(loop):0;leg=s=>foot([boxer?s*.304:0,s*.21,.079])}
  arm=(s,p)=>{
   if(boxer){const k=max(0,s*sin(loop));return hands(add(p,[.179+.453*k,-.05*s,.13-.074*k]),DOWN)}
   if(jack)return straight(p,[0,s*sin(.11+2.848*q),-cos(.11+2.848*q)]);
   if(rope)return hands(add(p,[.088+.036*sin(loop),s*.187,-.567+.036*cos(loop)]));
   return hands(add(p,[.469,0,-.236+s*.211*sin(loop*2)]))
  };
  if(boxer)tube([1.028,0,.504],[1.028,0,1.956],.211,dark);
  if(!jack&&!boxer)props=ls=>{for(const l of ls){let a=l.hand;for(let i=1;i<=21;i++){
   const k=i/21,b=rope?[(1-k)*l.hand[0]+1.064*sin(loop)*sin(k*PI/2),l.hand[1]*(1-k),l.hand[2]+.972*cos(loop)*sin(k*PI/2)]:[l.hand[0]+1.46*k,l.hand[1],(1-k)*(.969+l.s*.211*sin(loop*2-12*k))+.071*k];
   tube(a,b,rope?.010:.022,steel);a=b
  }}};
  move('Стойка',boxer?'Удар':jack||rope?'Прыжок':'Волна','Возврат')
 }else if(is('stretch-hams','stretch-quad','stretch-chest','stretch-shoulder','stretch-calf')){
  hold=true;
  if(id==='stretch-hams'){lean=49;hip=[-.17,0,.804];leg=s=>s<0?foot([.288,-.138,.118],43):foot([-.221,.138,.081]);lower()}
  if(id==='stretch-quad'){lean=-6;leg=(s,h)=>s<0?[[-.249,-.143,.883],[-.029,-.142,.516],-131]:foot([0,.126,.082]);arm=(s,p)=>s<0?hands([-.249,-.143,.883]):armsDown(s,p);lower()}
  if(id==='stretch-shoulder')arm=(s,p)=>s<0?hands([.162,.395,1.422],[1,0,0]):hands([.318,.032,1.542],[1,0,-1]);
  if(id==='stretch-chest'){camera=32;twist=15;arm=(s,p)=>s<0?[[-.11,-.508,1.791],[-.11,-.508,1.456]]:armsDown(s,p);box([-.12,-.575,0],[-.12,-.575,1.97],.06,.588)}
  if(id==='stretch-calf'){camera=-109;lean=17;hip=[.057,0,.823];leg=s=>foot([s*.251,s*.142,.082]);arm=(s,p)=>hands([.788,s*.244,1.438]);box([.916,0,0],[.916,0,1.863],.723,.06)}
  move('Положение тела','Удержание','Спокойное дыхание')
 }else throw Error('Нет движения: '+id);
 // Resolve joint centres before adding the muscle volumes and equipment.
 const enter=ease(t/.245)-ease((t-.735)/.265),out=1-enter;
 if(hold||id==='stretch-hip'){
  hold=true;move('Вход в позу','Удержание','Выход из позы');
  if(id==='wall-sit'){hip[2]+=.243*out;arm=(s,p)=>straight(p,sag(14+54*out,1))}
  if(id==='plank'){hip[2]+=.074*out;lean+=7*out;hip[0]=-.551*sin(lean*rad);leg=(s,h)=>{const k=add(h,sag(-79+28*out,.429));return [add(k,sag(-81-15*out,.431)),k,-55]}}
  if(id==='l-sit'){hip[2]-=.088*out;leg=(s,h)=>[add(h,sag(90-11*out,.849)),add(h,sag(90-11*out,.425)),49-29*out]}
  if(id==='dead-hang'){hip[2]+=.094*out;leg=(s,h)=>{const k=add(h,sag(38*out,.429));return [add(k,sag(-9-38*out,.428)),k,-31]}}
  if(id==='hollow'){lean-=14*out;leg=(s,h)=>[add(h,sag(107-15*out,.849)),add(h,sag(107-15*out,.428)),45-31*out];arm=(s,p)=>straight(p,sag(249+23*out,1))}
  if(id==='child-pose'){hip= [0,0,.061];hip=add(hip,sag(180+58*enter,.423));lean=90+11*enter;arm=(s,p)=>hands([.551+.30*enter,s*.21,.054],[-1,s,0])}
  if(is('copenhagen','side-plank')){const cop=id==='copenhagen';hip[2]-=out*(cop?.225:.187);lean+=(cop?19:18)*out;const ll=leg;leg=(s,h)=>{let [a,k,r]=ll(s,h);return [add(a,Z,(cop?.225:.187)*out),add(k,Z,(cop?.115:.093)*out),r]}}
  if(id==='stretch-hip'){hip[0]-=.151*out;hip[2]+=.045*out;lean=12*out}
  if(id==='stretch-hams'){lean=9+40*enter;hip= mix([-.05,0,.859],hip,enter)}
  if(id==='stretch-calf'){lean=8+9*enter;hip[0]-=.061*out}
  if(id==='stretch-shoulder'){arm=(s,p)=>hands(mix(add(p,[.283,s*.061,-.558]),s<0?[.21,.375,1.422]:[.318,.032,1.542],enter),[.71,s*.47,-.42])}
  if(id==='stretch-chest'){twist=15*enter-12*out;hip[0]-=.09*out;arm=(s,p)=>s<0?hands([-.11,-.508,1.791],[0,-1,-1]):armsDown(s,p)}
  if(id==='stretch-quad'){const ankle=add([-.029,-.142,.516],sag(-149+64*out,.426));leg=s=>s<0?[ankle,[-.029,-.142,.516],-131+53*out]:foot([0,.126,.082]);arm=(s,p)=>s<0?hands(mix(add(p,[0,-.059,-.64]),ankle,enter)):armsDown(s,p)}
 }
 if(id==='zercher'){
  arm=(s,p)=>{const e=add(p,[.164,s*.013,-.27]);return [add(e,[.164,-.138*s,.264]),e]};
  props=ls=>lengthBar(add(mix(ls[0].elbow,ls[1].elbow,.5),[.045,0,.028]))
 }
 if(is('squat','box-squat','smith-squat','front-squat')){const old=arm;arm=(s,p)=>{const [h,e,pole]=old(s,p);if(smith)h[0]=-.21;else if(is('front-squat','zercher'))h[0]-=.053;else h[2]+=.046;return hands(h,pole)}}
 if(is('high-row','neutral-pullup','machine-ohp','dips','assist-dips','close-pulldown','l-sit'))handAxis=X;
 const upAt=a=>[sin(a*rad)*cos(twist*rad),sin(a*rad)*sin(twist*rad),cos(a*rad)];
 const axis=upAt(lean+bend),side0=[-sin(twist*rad),cos(twist*rad),0];
 const side=add(mul(side0,cos(roll*rad)),cross(side0,axis),-sin(roll*rad)),front=cross(side,axis);
 const chest=add(add(hip,upAt(lean),.239),axis,.312+shrug);
 const skullAxis=upAt(lean+bend+headTilt),face=cross(side,skullAxis),head=add(chest,skullAxis,.209);
 const center=(v,w=0,f=0)=>add(add(add(chest,axis,v),side,w),front,f);
 const at=(d,w=0,f=0)=>add(add(add(head,skullAxis,d),side,w),face,f);
 const equipment=shapes.slice(),base=add(hip,axis,-.058);
 tube(base,center(.052),.203,skin,.127,side,'body');
 tube(add(hip,axis,-.086),add(hip,axis,.114),.174,cloth,.12,side,'short');
 tube(add(hip,axis,.083),add(hip,axis,.123),.16,dark,.111,side);
 oval(center(-.07),at(-.046),.08,color('neck',shade),.077,side);
 tube(at(-.119,0,.019),at(.118),.091,skin,.103,side,'head');
 oval(at(-.068,0,-.021),at(.124,0,-.013),.097,dark,.104,side);
 tube(at(-.03,0,.007),at(.054,0,.007),.099,0x151e2b,.112,side,'short');
 tube(at(.008,0,.012),at(.016,0,.012),.098,steel,.109,side);
 for(const s of sides){
  const shoulder=center(0,s*.193),pelvis=add(hip,roll?side:Y,s*.102);
  let [hand,e,pole]=arm(s,shoulder);
  if(!e&&!is("pullup","assist-pullup","neutral-pullup","dead-hang","chinup","leg-raise","hanging-knee","pushup","wide-pushup","diamond-pushup","incline-pushup","decline-pushup","plank","wall-sit")&&len(sub(hand,shoulder))>.665)hand=add(shoulder,unit(sub(hand,shoulder)),.661);
  const elbow=e||joint(shoulder,hand,pole||BACK);
  const [ankle,k,angle=0]=leg(s,pelvis);
  const knee=k||joint(pelvis,ankle,is('crunch','decline-crunch','russian-twist')?[0,s*.06,1]:is('leg-press','press-calf')?[-1,0,1]:[1,(spread-.14)*s*1.65,0],.429,.431);
  const fw=roll?[0,1,0]:[cos(angle*rad),0,sin(angle*rad)],sole=roll?X:[sin(angle*rad),0,-cos(angle*rad)];
  const toe=add(add(ankle,fw,.188),sole,.042);
  const limb={s,hip:pelvis,shoulder,elbow,hand,knee,ankle,toe,head,fw,sole};limbs.push(limb);
  const mark=mode==='arms'?[shoulder,elbow,hand]:[pelvis,knee,ankle];links.push(mark);
  const ear=at(0,.089*s,-.002);tube(ear,add(ear,side,s*.016),.021,iron,.021,face);
  oval(center(.061,.039*s,-.018),center(-.141,.089*s,.01),.126,skin,.104,side);
  oval(center(.025,s*.142,.082),center(-.174,s*.075,.104),.098,color('pec pec_up'),.058,side);
  oval(center(.057,s*.027,-.063),center(-.135,s*.126,-.063),.084,color('traps_up traps_mid traps_low',shade),.055,side);
  oval(center(-.071,s*.127,-.048),center(-.398,s*.083,-.045),.086,color('lats teres rotator',shade),.071,side);
  oval(center(-.227,s*.123,.024),center(-.432,s*.106,.034),.051,color('obliques serratus',shade),.051,side);
  for(let i=0;i<3;i++){const z=-.158-i*.079;oval(center(z,.047*s,.105-i*.009),center(z-.101,.043*s,.09-i*.006),.05,color(i?'abs_low':'abs_up'),.029,side)}
  // Deltoid, upper arm and forearm. The elbow flexor faces the bend plane.
  const upper=unit(sub(elbow,shoulder)),fore=unit(sub(hand,elbow)),flex=add(fore,upper,-dot(upper,fore));
  const f=len(flex)>.08?unit(flex):unit(add(front,upper,-dot(front,upper)));
  tube(shoulder,elbow,.073,skin,.07,f,'arm');
  oval(add(shoulder,upper,-.084),add(shoulder,upper,.141),.092,color('delt_side delt_front delt_rear'),.092,f);
  const bicep=(sign,c)=>oval(add(mix(shoulder,elbow,.18),f,sign*.044),add(mix(shoulder,elbow,.895),f,sign*.033),.044,c,.04,f);
  bicep(1,color('biceps brachiorad'));bicep(-1,color('triceps_long triceps_lat',shade));
  ball(elbow,.045,shade);tube(elbow,hand,.055,color('forearm_f forearm_e brachiorad'),.052,Y,'arm');
  tube(mix(elbow,hand,.695),mix(elbow,hand,.818),.038,dark);
  tube(mix(elbow,hand,.721),mix(elbow,hand,.743),.039,steel);
  const grip=unit(handAxis),palm=add(hand,fore,-.016);
  oval(add(palm,grip,-.054),add(palm,grip,.054),.044,dark);
  const knuckle=unit(cross(grip,abs(dot(grip,fore))>.96?(abs(grip[0])>.9?Y:X):fore));
  const underhand=is('db-curl','curl','ez-curl','chinup','reverse-pulldown','preacher','yates-row','wrist-curl','incline-curl','concentration','cable-curl');
  const thumb=add(hand,grip,(underhand?1:-1)*s*.04);
  oval(add(thumb,knuckle,-.036),add(add(thumb,fore,.031),knuckle,.009),.016,steel);
  for(let j=0;j<4;j++){const v=add(hand,grip,.021*(j-1.5));oval(add(add(v,fore,.019),knuckle,-.03),add(add(v,fore,.021),knuckle,.031),.011,iron,.011,grip)}
  const thigh=unit(sub(knee,pelvis)),calf=unit(sub(ankle,knee));
  const ext=add(thigh,calf,-dot(thigh,calf)),quadVec=add(mul(calf,-1),thigh,dot(calf,thigh));
  const quad=len(quadVec)>.17?unit(quadVec):unit(add(front,thigh,-dot(front,thigh)));
  tube(pelvis,knee,.091,shade,.101,quad,'arm');
  tube(add(pelvis,thigh,-.073),mix(pelvis,knee,.44),.106,cloth,.113,quad,'short');
  oval(add(pelvis,front,-.059),add(add(pelvis,thigh,.132),front,-.062),.099,color('glute_max glute_med',cloth),.076,side);
  for(const sign of sides){
   const c=sign>0?color('rect_fem vast_lat vast_med adductors'):color('biceps_fem semitend',shade);
   oval(add(mix(pelvis,knee,.275),quad,.04*sign),add(mix(pelvis,knee,.943),quad,.029*sign),.073,c,.052,side)
  }
  ball(knee,.057,skin);tube(knee,ankle,.062,color('tibialis'),.058,Y,'arm');
  const cv=len(ext)>.07?unit(ext):mul(quad,-1);
  oval(add(mix(knee,ankle,.08),cv,.023),add(mix(knee,ankle,.683),cv,.027),.064,color('gastro soleus',shade),.051,side);
  tube(mix(knee,ankle,.674),ankle,.042,dark,.042,side,'short');
  for(const v of [.697,.741])tube(mix(knee,ankle,v),mix(knee,ankle,v+.018),.044,light);
  const heel=add(add(ankle,fw,-.067),sole,.032),footSide=roll?Z:Y;
  tube(heel,add(toe,fw,.022),.06,dark,.054,footSide,'short');
  oval(add(heel,fw,.017),add(ankle,fw,.102),.056,dark,.058,footSide);
  tube(add(heel,sole,.032),add(add(toe,fw,.022),sole,.026),.061,light,.016,footSide,'short');
  for(let j=0;j<3;j++){const v=add(add(ankle,fw,.049+j*.022),sole,-.022+j*.004);tube(add(v,footSide,-.044),add(v,footSide,.044),.004,steel)}
  if(weights){const start=shapes.length;dumb(hand,id==='db-curl'||id==='arnold'?[handAxis[0]*s,handAxis[1],0]:handAxis);equipment.push(...shapes.slice(start))}
 }
 if(is('pushup','wide-pushup','incline-pushup','decline-pushup','diamond-pushup','hspu','pike-pushup','pigeon'))track='shoulder';
 if(is('press-calf'))track='toe';
 if(is('mountain-climber')){mode='legs';track='knee'}
 if(id==='side-abd')track='ankle';
 if(id==='stretch-hip'){hold=true;move('Вход в позу','Удержание','Выход из позы')}
 if(is('kb-swing','pull-through'))move('Опора и хват','Таз назад','Разгибание бёдер');
 if(is('deadlift','trap-deadlift','rack-pull','sumo-deadlift','power-clean','pendlay-row','db-rdl','rdl','single-rdl','row','leg-press','smith-squat','squat','lying-leg-curl','seated-leg-curl','wall-sit','bulgarian','leg-ext','hip-thrust','machine-thrust','cable-crunch','triceps-push','cable-overhead','lat-pulldown','machine-row','ab-wheel','cable-row','pushup','dead-bug'))camera=-68;
 if(is('lateral','jumping-jack','cable-lateral','machine-lateral','fire-hydrant'))camera=-24;
 if(is('stretch-hip','stretch-quad','cobra','step-up','donkey-kick','stretch-hams','cat-cow','pike-pushup','incline-walk'))camera=-78;
 if(is('pullover','skull','incline-fly','fly','bench','smith-bench','smith-incline','incline-bench','cg-bench','db-bench','incline-db','floor-press','db-decline','decline-bench'))elev=28;
 if(is('dead-bug','bird-dog'))track='ankle';
 const markEquip=shapes.length; if(bar)lengthBar(mix(limbs[0].hand,limbs[1].hand,.5));
 props(limbs);
 target=limbs[is('side-abd','dead-bug')?1:0][track];
 if(ex.id==='plank'||ex.id==='hollow'||ex.id==='l-sit'||ex.id==='wall-sit'||ex.id==='side-plank'||ex.id==='copenhagen'||ex.id==='dead-hang'||ex.id==='child-pose')cue[1]='Удержание';
 if(bar&&track==='hand')target=mix(limbs[0].hand,limbs[1].hand,.5);
 equipment.push(...shapes.slice(markEquip));return {equipment,side,front,axis,skullAxis,hip,chest,handAxis,shapes,limbs,links,mode,camera,elev,cue,hold,warning,target};
}
/* Indexed surfaces of revolution. The same depth buffer works offline and on
   devices that refuse WebGL contexts. Normals are shaded in camera space. */
const profiles={
 oval:[[0,.012],[.035,.367],[.13,.673],[.27,.89],[.5,1],[.73,.89],[.87,.673],[.965,.367],[1,.012]],
 body:[[0,.59],[.108,.79],[.296,.71],[.49,.747],[.7,.986],[.85,1.072],[.93,1],[1,.58]],
 arm:[[0,.65],[.105,.96],[.276,1.03],[.46,.916],[.736,.677],[.931,.566],[1,.46]],
 head:[[0,.34],[.13,.737],[.405,.946],[.677,1],[.893,.734],[1,.236]],
 short:[[0,.81],[.108,.983],[.49,1],[.89,.965],[1,.874]],
 pipe:[[0,.001],[0,.91],[.038,1],[.962,1],[1,.91],[1,.001]]
};
const meshes=new Map();
function mesh(type,n){
 const key=type+n;if(meshes.has(key))return meshes.get(key);
 const v=[],idx=[];
 if(type==='box'){
  for(let axis=0;axis<3;axis++)for(const s of sides){
   const b=v.length;
   for(const j of [0,1,3,2]){
    let p=[0,0,0],normal=[0,0,0];normal[axis]=s;p[axis]=s;p[(axis+1)%3]=j&1?1:-1;p[(axis+2)%3]=j&2?1:-1;
    v.push([...p.slice(0,2),(p[2]+1)/2,...normal])
   }
   idx.push(b,b+1,b+2,b,b+2,b+3)
  }
 }else{
  const path=profiles[type];
  for(let i=0;i<path.length;i++){
   const [z,r]=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
   for(let j=0;j<n;j++){
    const x=cos(j*tau/n),y=sin(j*tau/n);
    v.push([r*x,r*y,z,x*(b[0]-a[0]),y*(b[0]-a[0]),a[1]-b[1]]);
    const k=i*n+j,l=i*n+(j+1)%n;
    if(i)idx.push(k-n,l-n,k,k,l-n,l)
   }
  }
 }
 const m={v,idx};meshes.set(key,m);return m
}
function samples(ex,mus){
 const frames=[],points=[],focus=[],path=[];
 for(let i=0;i<=24;i++){
  const f=scene(ex,mus,i/24);
  if(i===0)frames.push(f);
  for(const l of f.limbs){
   for(const name of ['head','shoulder','hip','knee','ankle','toe','hand','elbow'])points.push(l[name]);
  }
  for(const l of f.links)focus.push(...l);
  path.push(f.target);
  if(i%4===0)for(const o of f.shapes)if(o.w>=.075&&o.w<.18&&[rubber,iron,dark].includes(o.c))points.push(o.a,o.b)
 }
 return {info:frames[0],points,focus,path}
}
function cameraFor(sample,w,h,az,el,detail=false,zoom=1){
 const a=az*rad,b=el*rad,right=[-sin(a),cos(a),0],eye=[cos(a)*cos(b),sin(a)*cos(b),sin(b)],up=cross(eye,right);
 const pts=detail?sample.focus:sample.points;
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const p of pts){const x=dot(p,right),y=dot(p,up);x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)}
 const margin=detail?.295:.368;
 const scale=min(w/(x1-x0+margin),h/(y1-y0+margin))*zoom;
 const cx=w*.5-scale*(x0+x1)/2,cy=h*.5+scale*(y0+y1)/2;
 const project=p=>[cx+scale*dot(p,right),cy-scale*dot(p,up),dot(p,eye)];
 return {project,scale,right,eye,up}
}
function renderer(w,h,rgba){
 const dep=new Float32Array(w*h),pixel=new Uint32Array(rgba.buffer,rgba.byteOffset,w*h);
 const sx=new Float32Array(220),sy=sx.slice(),sz=sx.slice(),lum=sx.slice(),rim=sx.slice();
 let cr,cg,cb;
 function triangle(i,j,k){
  const ax=sx[i],ay=sy[i],bx=sx[j],by=sy[j],cx=sx[k],cy=sy[k];
  const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
  if(abs(det)<.01)return;
  const xa=max(0,Math.ceil(min(ax,bx,cx))),xb=min(w-1,Math.floor(max(ax,bx,cx)));
  const ya=max(0,Math.ceil(min(ay,by,cy))),yb=min(h-1,Math.floor(max(ay,by,cy)));
  if(xb<xa||yb<ya)return;
  const ux=(cy-ay)/det,uy=(ax-cx)/det,vx=(ay-by)/det,vy=(bx-ax)/det;
  const az=sz[i],bz=sz[j]-az,cz=sz[k]-az,al=lum[i],bl=lum[j]-al,cl=lum[k]-al;
  const ar=rim[i],br=rim[j]-ar,dr=rim[k]-ar;
  for(let y=ya;y<=yb;y++){
   let u=(xa-ax)*ux+(y-ay)*uy,v=(xa-ax)*vx+(y-ay)*vy;
   for(let x=xa,p=y*w+xa;x<=xb;x++,p++,u+=ux,v+=vx){
    if(u<-.0002||v<-.0002||u+v>1.0002)continue;
    const z=az+bz*u+cz*v;if(z<=dep[p])continue;
    dep[p]=z;
    const l=al+bl*u+cl*v,r=ar+br*u+dr*v;
    pixel[p]=0xff000000|min(255,cr*l+r)|(min(255,cg*l+r*1.12)<<8)|(min(255,cb*l+r*1.34)<<16)
   }
  }
 }
 function paint(o,cam){
  const {right,eye,up,project,scale}=cam,{a,b,w:rx,h:ry,c,guide,type}=o;
  const axis=sub(b,a),L=len(axis),n=mul(axis,1/L),u=unit(cross(n,abs(dot(guide,n))>.994?(abs(n[0])<.9?X:Y):guide)),v=cross(u,n);
  const x=project(a),dx=scale*dot(axis,right),dy=-scale*dot(axis,up),dz=dot(axis,eye);
  const vx=dot(v,right),vy=dot(v,up),vz=dot(v,eye),ux=dot(u,right),uy=dot(u,up),uz=dot(u,eye);
  const {idx,v:verts}=mesh(type,rx*scale<7?7:rx*scale<18?11:16);
  const metal=c===silver||c===steel||c===iron;
  cr=c>>16;cg=c>>8&255;cb=c&255;
  for(let i=0;i<verts.length;i++){
   const r=verts[i],aa=r[0]*rx,bb=r[1]*ry,t=r[2];
   sx[i]=x[0]+scale*(aa*vx+bb*ux)+dx*t;sy[i]=x[1]-scale*(aa*vy+bb*uy)+dy*t;sz[i]=x[2]+aa*vz+bb*uz+dz*t;
   let A=r[3]/rx,B=r[4]/ry,C=r[5]/L;
   const d=1/(sqrt(A*A+B*B+C*C)||1);A*=d;B*=d;C*=d;
   const hx=A*vx+B*ux+C*dx/scale/L,hy=A*vy+B*uy-C*dy/scale/L,hz=A*vz+B*uz+C*dz/L;
   const light1=max(0,-.452*hx+.699*hy+.553*hz),light2=max(0,.865*hx+.359*hy-.34*hz);
   const spec=max(0,-.25*hx+.391*hy+.886*hz),f=1-abs(hz);
   lum[i]=.494+.596*light1+.256*light2+.082*hy;
   rim[i]=f*f*(metal?46:17)+light2**4*31+spec**(metal?33:15)*(metal?101:22)
  }
  for(let i=0;i<idx.length;i+=3)triangle(idx[i],idx[i+1],idx[i+2])
 }
 return (frame,cam)=>{dep.fill(-100);pixel.fill(0);for(const shape of frame.shapes)paint(shape,cam)}
}
return {scene,samples,cameraFor,renderer};
})();
/* Exercise sheet. Local technique media never changes a workout. */
const gymButton = (id,name) => `<button class="gym-open" data-act="techOpen" data-id="${esc(id)}" aria-label="Техника выполнения: ${esc(name)}">${esc(name)}<span>Техника</span></button>`;
const gymSteps = {
 'smith-bench':['Сведи лопатки. Упрись стопами в пол.','Плавно опусти гриф к нижней части груди.','Выжми гриф вверх, сохраняя таз на скамье.'],
 'smith-incline':['Угол скамьи 30–45°. Прижми лопатки.','Опускай гриф к верху груди, кисти над локтями.','Выжми гриф плавно, не поднимая плечи.'],
 'incline-db':['Ляг на наклонную скамью. Держи гантели над грудью.','Опусти гантели по сторонам груди.','Выжми их вверх, не сталкивая вверху.'],
 'lat-pulldown':['Зафиксируй бёдра под валиками.','Веди локти вниз, рукоять к верхней части груди.','Разогни руки плавно, не раскачивайся.'],
 'machine-row':['Настрой сиденье и упрись грудью в подушку.','Своди лопатки, тяни локти назад.','Выпрями руки, сохраняя опору грудью.'],
 'cable-row':['Сядь ровно, оставь колени чуть согнутыми.','Веди рукоять к животу, локти вдоль тела.','Выпрями руки без раскачивания корпуса.'],
 'lateral':['Слегка согни локти. Расслабь шею.','Подними локти в стороны до высоты плеч.','Опусти руки подконтрольно, без раскачки.'],
 'triceps-push':['Держи локти у корпуса, плечи опусти.','Разгибай руки, не двигая плечами.','Согни локти, сохраняя их положение.'],
 'db-curl':['Встань устойчиво, ладони вперёд.','Согни руки, не выводя локти вперёд.','Плавно опусти гантели без раскачки.'],
 'hammer':['Держи гантели ладонями друг к другу.','Согни локти, не разворачивая кисти.','Опусти гантели, сохраняя нейтральный хват.'],
 'cable-overhead':['Встань спиной к блоку. Канат за головой, локти вверх.','Выпрями руки вперёд и вверх.','Плавно согни локти, не разводя их в стороны.'],
 'reverse-pec-deck':['Прижми грудь к опоре. Слегка согни локти.','Разведи руки до линии корпуса.','Плавно сведи руки, не поднимай плечи.'],
 'smith-squat':['Положи гриф на трапеции. Стопы чуть впереди грифа.','Присядь, направляя колени вдоль носков.','Встань с опорой на всю стопу.'],
 'db-rdl':['Слегка согни колени. Держи гантели у бёдер.','Отведи таз назад. Веди гантели вдоль ног.','Выпрямись, не отклоняясь назад.'],
 'seated-leg-curl':['Прижми бёдра, валик расположи над пятками.','Заведи голени под сиденье без рывка.','Медленно разогни ноги, не отрывая таз.'],
 'lying-leg-curl':['Совмести колени с осью тренажёра.','Сгибай ноги, сохраняя таз на опоре.','Опускай валик без удара о стопку весов.'],
 'smith-calf':['Расположи гриф на трапециях.','Поднимись на носки без пружинящего движения.','Плавно опусти пятки.'],
 'seated-calf':['Поставь носки на опору. Валик над коленями.','Подними пятки и задержись наверху.','Медленно вернись в исходное положение.'],
 'dead-bug':['Ляг на спину, поясница на полу. Руки вверх, бёдра вертикально, колени согнуты.','Опусти противоположные руку и ногу.','Верни их обратно. Повтори на другую сторону.'],
 'leg-press':['Прижми таз и спину, стопы на платформе.','Сгибай ноги до комфортной глубины без отрыва таза.','Толкай платформу всей стопой, не блокируя колени.'],
 'bulgarian':['Поставь заднюю ногу на устойчивую опору.','Опускай таз вниз, передняя пятка на полу.','Встань за счёт передней ноги. Повтори на другую.'],
 'machine-thrust':['Упрись лопатками. Валик лежит на сгибе бёдер.','Подними таз до линии корпуса, сожми ягодицы.','Опускай таз плавно, не прогибай поясницу.'],
 'cable-crunch':['Встань на колени, канат по сторонам головы.','Сближай рёбра и таз. Не тяни канат руками.','Подними корпус, оставляя таз на месте.']
};
// Variations share the phases of their lift. The original catalogue tips
// remain available below each viewer, including grip and equipment specifics.
function gymGuide(ids,a,b,c){
 for(const id of ids.split(' '))if(!gymSteps[id])gymSteps[id]=[a,b,c];
}
gymGuide('bench db-bench incline-bench decline-bench db-decline floor-press cg-bench','Зафиксируй лопатки и выровняй хват.','Опускай вес под контролем. Кисти над локтями.','Выжми вес, сохраняя устойчивое положение корпуса.');
gymGuide('fly incline-fly','Руки над грудью, локти слегка согнуты.','Разводи гантели по дуге, не меняя угол локтей.','Сведи руки над грудью без удара гантелей.');
gymGuide('crossover pec-deck high-cable-fly low-cable-fly','Расположи плечи симметрично.','Сведи руки перед собой по дуге.','Контролируй обратное движение.');
gymGuide('chest-press incline-machine svend','Приготовься к жиму, опусти плечи.','Выжимай вес от груди обеими руками.','Подведи вес обратно без рывка.');
gymGuide('dips assist-dips bench-dips','Удерживай корпус на руках. Плечи опущены.','Согни локти до комфортной глубины.','Оттолкнись руками без раскачивания.');
gymGuide('pushup wide-pushup incline-pushup decline-pushup hspu pike-pushup diamond-pushup','Прижми ладони к опоре. Напряги корпус.','Плавно сгибай локти, контролируя положение головы.','Оттолкнись обеими руками.');
gymGuide('pullover','Удерживай гантель обеими руками.','Веди руки по дуге без прогиба в пояснице.','Верни вес по той же дуге.');
gymGuide('deadlift rack-pull sumo-deadlift trap-deadlift','Натяни руки и зафиксируй спину.','Дави стопами в пол, выпрямляя ноги и корпус.','Отведи таз назад и согни ноги, опуская вес.');
gymGuide('pullup assist-pullup chinup neutral-pullup','Возьмись за перекладину. Убери раскачку.','Тяни локти вниз, приближаясь к перекладине.','Подконтрольно разогни руки.');
gymGuide('row db-row t-row pendlay-row yates-row seal-row chest-row meadows-row single-cable-row inverted-row','Сохраняй опору и ровное положение спины.','Веди локти назад, своди лопатки.','Разогни руки плавно и без разворота таза.');
gymGuide('wide-pulldown close-pulldown reverse-pulldown high-row','Зафиксируй ноги и расправь грудь.','Тяни локти вниз к рёбрам.','Вытяни руки вверх под контролем.');
gymGuide('straight-pulldown','Слегка наклонись, вытянув руки к блоку.','Веди рукоять к бёдрам, сохраняя угол локтей.','По той же дуге верни руки вверх.');
gymGuide('face-pull','Выпрями руки перед собой.','Тяни канат к лицу, разводя его концы.','Без рывка вернись к началу.');
gymGuide('hyperext glute-hyper','Расположи таз у края подушки.','Выпрямись до одной линии с ногами.','Сгибайся в тазобедренных суставах.');
gymGuide('reverse-hyper superman','Ляг животом на опору. Держи шею ровно.','Подними ноги без маха и чрезмерного прогиба.','Плавно опусти ноги.');
gymGuide('rdl stiff-deadlift single-rdl good-morning','Сохраняй нейтральное положение спины.','Отводи таз назад, наклоняя корпус.','Верни таз вперёд без прогиба в пояснице.');
gymGuide('squat front-squat goblet hack-squat box-squat zercher pistol belt-squat plie','Поставь стопы устойчиво. Собери корпус.','Сгибай ноги в направлении носков.','Встань, опираясь на всю стопу.');
gymGuide('sissy','Удерживай равновесие с помощью опоры.','Плавно подай колени вперёд, приподнимая пятки.','Разогни колени под контролем.');
gymGuide('lunge split-squat walk-lunge reverse-lunge','Поставь ноги на две параллельные линии.','Опусти таз, сохраняя переднюю стопу на полу.','Поднимись с опорой на переднюю ногу.');
gymGuide('leg-curl leg-ext','Совмести колено с осью тренажёра.','Двигай валик голенями, прижимая таз к сиденью.','Верни вес без удара о стопку.');
gymGuide('calf press-calf tib-raise','Сохраняй устойчивую опору.','Двигай стопами без раскачивания корпуса.','Плавно верни стопы в исходное положение.');
gymGuide('hip-add hip-abd','Упрись спиной в спинку. Поставь ноги на опоры.','Перемещай колени симметрично, удерживая таз.','Плавно верни валики на место.');
gymGuide('nordic','Зафиксируй голени. Подложи мягкую опору под колени.','Наклоняй прямой корпус только до контролируемой точки.','Помоги себе руками при необходимости.');
gymGuide('jump-squat box-jump','Проверь место для приземления.','Согни ноги и подготовься к толчку.','Оттолкнись обеими ногами и мягко приземлись.');
gymGuide('hip-thrust glute-bridge single-thrust frog-pump','Прижми стопы к полу. Удерживай плечи на опоре.','Подними таз, сокращая ягодицы.','Верни таз вниз под контролем.');
gymGuide('glute-kick cable-abd side-abd','Зафиксируй таз и рабочую ногу.','Отводи ногу без разворота корпуса.','Верни её медленно, без маха.');
gymGuide('donkey-kick fire-hydrant bird-dog','Ладони под плечами, колени под тазом.','Подними ногу, не разворачивая таз.','Вернись в упор. Повтори на другую сторону.');
gymGuide('step-up','Поставь всю рабочую стопу на тумбу.','Перенеси вес на верхнюю ногу и поднимись.','Спустись плавно, удерживая равновесие.');
gymGuide('band-walk','Слегка согни ноги, натяни резинку.','Шагни в сторону, удерживая колени над стопами.','Подтяни вторую ногу, сохраняя натяжение.');
gymGuide('kb-swing pull-through','Проверь хват. Оставь место между ногами.','Согнись в тазобедренных суставах.','Выпрями бёдра, не тяни вес плечами.');
gymGuide('ohp db-press arnold machine-ohp smith-ohp push-press landmine-press','Зафиксируй корпус и положение кистей.','Выжми вес вверх без прогиба в пояснице.','Подконтрольно верни вес к плечам.');
gymGuide('rear-delt cable-lateral machine-lateral y-raise front-raise','Опусти плечи, слегка согни локти.','Подними руки в заданном направлении без рывка.','Плавно опусти руки.');
gymGuide('shrug barbell-shrug','Выпрями руки, держи голову ровно.','Подними плечи строго вверх.','Опусти плечи без круговых движений.');
gymGuide('upright-row','Держи гриф перед бёдрами.','Веди локти в стороны до комфортной высоты.','Плавно опусти гриф.');
gymGuide('cable-rear-delt band-pull-apart','Вытяни руки перед собой.','Разведи руки, сохраняя положение спины.','Вернись в начало, сохраняя натяжение.');
gymGuide('ext-rotation','Прижми локоть к боку.','Разверни предплечье наружу, не поворачивая корпус.','Верни кисть под контролем.');
gymGuide('curl ez-curl preacher incline-curl concentration cable-curl spider-curl reverse-curl machine-curl','Удерживай плечо и локоть в исходном положении.','Согни руку в локте без раскачивания.','Медленно разогни руку.');
gymGuide('rope-pushdown overhead-ext kickback machine-triceps','Удерживай локти на месте.','Разогни руки за счёт трицепса.','Согни локти, контролируя вес.');
gymGuide('skull','Удерживай плечи неподвижно.','Согни руки в локтях, подведи гриф к голове.','Разогни руки под контролем.');
gymGuide('wrist-curl reverse-wrist','Положи предплечья на опору.','Двигай только кистями.','Медленно вернись к началу.');
gymGuide('farmer run treadmill ellipse stairs walk sprint sled-push incline-walk','Найди устойчивый темп, смотри вперёд.','Плавно перенеси вес с ноги на ногу.','Сохраняй ритм и контроль корпуса.');
gymGuide('crunch bicycle reverse-crunch v-up decline-crunch','Займи устойчивое положение, расслабь шею.','На выдохе сближай рёбра и таз.','Плавно вернись, не бросая корпус.');
gymGuide('leg-raise hanging-knee','Стабилизируй вис.','Подними ноги, слегка подкручивая таз.','Опусти ноги без раскачивания.');
gymGuide('ab-wheel','Встань на колени, возьмись за ручки.','Выкати ролик, сохраняя контроль поясницы.','Верни ролик к коленям.');
gymGuide('russian-twist woodchop','Стабилизируй таз.','Поверни корпус вместе с руками.','Контролируй обратное движение.');
gymGuide('pallof','Удерживай рукоять у груди.','Выжми её перед собой, сопротивляясь повороту.','Верни руки к груди.');
gymGuide('mountain-climber','Ладони под плечами, корпус напряжён.','Подтяни одно колено к груди.','Верни ногу и поменяй стороны.');
gymGuide('turkish-getup','Ляг, подними руку вертикально. Разучи движение без веса.','Через опору на локоть и ладонь перейди на колено. Встань.','Вернись в обратном порядке. Смотри за положением руки.');
gymGuide('thruster wall-ball','Удерживай вес перед грудью.','Разогни ноги и продолжи движение руками вверх.','Прими вес у груди, смягчая движение ногами.');
gymGuide('power-clean kb-clean kb-snatch','Зафиксируй спину. Отработай движение без тяжёлого веса.','Разогни ноги и таз, удерживай снаряд близко.','Стабилизируй вес перед возвратом.');
gymGuide('burpee','Стопы устойчивы, место вокруг свободно.','Через присед перейди в упор на ладони.','Верни ноги к рукам, встань и мягко приземлись.');
gymGuide('bike air-bike','Настрой высоту седла.','Нажимай на педали плавно и поочерёдно.','Поддерживай ровный темп.');
gymGuide('row-erg','Подъедь к маховику, руки выпрямлены.','Сначала разогни ноги, затем корпус, подтяни рукоять.','Выпрями руки, наклонись и согни ноги.');
gymGuide('jump-rope jumping-jack','Расслабь плечи и слегка согни колени.','Оттолкнись стопами, сохраняя ритм.','Мягко приземлись и повтори.');
gymGuide('ski-erg','Возьмись за рукояти, смягчи колени.','Тяни вниз, включая в движение корпус.','Выпрямись и подними руки.');
gymGuide('swim','Вытяни тело вдоль поверхности воды.','Чередуй гребки руками и работу ног.','Сохраняй равномерный ритм дыхания.');
gymGuide('battle-ropes','Слегка согни колени, удерживай канаты.','Чередуй движения рук вверх и вниз.','Поддерживай ритм волн.');
gymGuide('boxing','Руки у лица, колени мягкие.','Выведи кулак вперёд с небольшим поворотом корпуса.','Сразу верни руку к лицу.');
gymGuide('pigeon','Расположи согнутую ногу впереди.','Плавно наклонись, не дави на колено.','Медленно выпрямись и смени сторону.');
gymGuide('cat-cow','Расположи ладони под плечами, колени под тазом.','На выдохе плавно округли спину.','На вдохе плавно прогнись.');
gymGuide('foam-roll','Расположи ролик под мышцей бедра.','Медленно смести тело относительно ролика.','Прокатись обратно, обходя суставы.');
gymGuide('neck-curl neck-ext','Начни без отягощения, шея в удобном положении.','Выполни маленькое движение без рывка.','Медленно верни голову к исходному положению.');
gymGuide('cobra','Ляг на живот. Положи ладони рядом с грудью.','Мягко подними грудь, не отрывая таз.','Плавно опустись на пол.');
CHG.gymDemo = el => {
 const sh=top(); if(sh?.type!=='tech')return;
 const rec=S.profile.custom.find(x=>x.id===sh.id);if(!rec)return;
 if(EXMAP[el.value])rec.demoId=el.value;else delete rec.demoId;
 saveProfile();render()
};
const quickErrors = {
 'smith-bench':'Таз отрывается от скамьи при жиме.',
 'smith-incline':'Плечи поднимаются к ушам при жиме.',
 'incline-db':'Гантели сталкиваются в верхней точке.',
 'lat-pulldown':'Корпус резко отклоняется назад, чтобы дотянуть рукоять.',
 'machine-row':'Грудь отрывается от опоры в конце тяги.',
 'cable-row':'Корпус раскачивается вслед за рукоятью.',
 'lateral':'Плечи поднимаются к ушам вместе с гантелями.',
 'triceps-push':'Локти уходят вперёд при возврате рукояти.',
 'db-curl':'Корпус отклоняется назад, подбрасывая гантели.',
 'hammer':'Запястья сгибаются при подъёме гантелей.',
 'cable-overhead':'Локти расходятся в стороны при сгибании рук.',
 'reverse-pec-deck':'Руки уходят далеко за спину, плечи заворачиваются вперёд.',
 'smith-squat':'Колени заваливаются внутрь при подъёме.',
 'db-rdl':'Спина округляется в попытке опустить гантели ниже.',
 'seated-leg-curl':'Таз приподнимается при сгибании ног.',
 'lying-leg-curl':'Таз отрывается от опоры при подъёме валика.',
 'smith-calf':'Подъём начинается с толчка коленями.',
 'seated-calf':'Пятки пружинят в нижней точке.',
 'dead-bug':'Поясница отрывается от пола. Сократи амплитуду.',
 'leg-press':'Таз подкручивается и отрывается от спинки.',
 'bulgarian':'Передняя пятка отрывается от пола.',
 'machine-thrust':'Вверху поясница прогибается вместо разгибания бёдер.',
 'cable-crunch':'Руки тянут канат вниз, а спина остаётся прямой.',

 pullup:'Не подбрасывай себя махом ног. Начинай подъём без рывка из виса.'
};
// The preview is part of the local test pack, never an external embed.
function pullupClip(){
 return `<figure class="pullup-clip" data-pullup-clip data-key="pullup-local-clip">
  <div class="pullup-frame" data-noswipe>
   <video data-pullup-video src="./media/pullups.webm" preload="metadata" muted loop playsinline ${motionOn()?'autoplay':''} aria-label="Подтягивания прямым хватом"></video>
  </div>
  <figcaption class="pullup-meta"><span>Видео: FitnessScape · CC BY 3.0</span>
   <button type="button" class="btn btn-sm pullup-toggle" data-act="pullupVideo" aria-label="Воспроизвести видео">Смотреть</button></figcaption>
  <p class="fine pullup-unavailable" role="status" hidden>Видео не загрузилось. Подсказки и схема ниже.</p>
 </figure>`;
}
const pullupPlayer=v=>v instanceof HTMLVideoElement && v.hasAttribute('data-pullup-video');
function pullupControl(v){
 const btn=v.closest('[data-pullup-clip]')?.querySelector('[data-act="pullupVideo"]');
 if(!btn)return;
 btn.textContent=v.paused?'Смотреть':'Пауза';
 btn.setAttribute('aria-label',v.paused?'Воспроизвести видео':'Пауза');
}
A.pullupVideo=btn=>{
 const v=btn.closest('[data-pullup-clip]')?.querySelector('[data-pullup-video]');
 if(!v)return;
 if(v.paused){v.muted=true;v.play().catch(()=>pullupControl(v))}
 else{v.autoplay=false;v.pause()}
};
for(const name of ['play','pause','loadedmetadata'])document.addEventListener(name,e=>{
 if(pullupPlayer(e.target))pullupControl(e.target)
},true);
document.addEventListener('error',e=>{
 const v=e.target;if(!pullupPlayer(v))return;
 if(!v.dataset.triedMp4){v.dataset.triedMp4='1';v.src='./media/pullups.mp4';v.load();return}
 const fig=v.closest('[data-pullup-clip]');if(!fig)return;
 fig.querySelector('.pullup-frame').hidden=true;
 fig.querySelector('.pullup-unavailable').hidden=false;
 fig.querySelector('[data-act="pullupVideo"]').hidden=true;
},true);
function quickTechnique(ex,head,chooser){
 const m=musOf(ex.id);
 const names=Object.keys(m).sort((a,b)=>m[b]-m[a]).slice(0,3).map(k=>MUS[k][0]);
 const cues=ex.id==='pullup'
  ? ['Возьмись чуть шире плеч, ладони от себя. Повисни на прямых руках.',
     'Тяни локти вниз, подбородок выше перекладины. Плавно вернись в вис.']
  : [gymSteps[ex.id][0], gymSteps[ex.id].slice(1).join(" ")];
 const map = `<div class="quick-map">${anatSVG(k=>heatCls(m[k]),k=>MUS[k][0],{label:'Работающие мышцы'})}
    <div><b>Работают</b>${names.map(n=>`<div>${esc(n)}</div>`).join('')}</div>
   </div>`;
 const notes = `<ol class="gym-steps">${cues.map((t,i)=>`<li><i>${i+1}</i><div>${esc(t)}</div></li>`).join('')}</ol>
   <div class="gym-error"><b>Частая ошибка</b><p>${esc(quickErrors[ex.id])}</p></div>`;
 return `${head}<div class="sheet-body gym-body">${chooser}
  <section class="quick-tech" data-quick="${esc(ex.id)}">
   ${ex.id==='pullup'?pullupClip()+notes+map:map+notes}
  </section></div>`;
}
function gymSheet(sh){
 const original=exById(sh.id),custom=!Object.hasOwn(EXMAP,sh.id);
 const ex=custom?EXMAP[original.demoId]:original;
 const chooser=custom&&S.profile.custom.includes(original)?`<label class="gym-choose">Показать технику похожего упражнения<select class="field" data-ch="gymDemo"><option value="">Выбери упражнение</option>${Object.keys(MUSCLES).map(k=>`<optgroup label="${esc(MUSCLES[k])}">${BUILTIN.filter(b=>b.muscle===k).map(b=>`<option value="${esc(b.id)}"${b===ex?' selected':''}>${esc(b.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`:'';
 const head=sheetHead(esc(original.name),'Техника упражнения');
 if(!ex||!Object.hasOwn(EXMAP,ex.id))return head+`<div class="sheet-body">${chooser}<p class="fine">Для своего упражнения можно выбрать пример из каталога. Индивидуальные настройки запиши в заметку.</p></div>`;
 if(Object.hasOwn(quickErrors,ex.id))return quickTechnique(ex,custom?head:sheetHead(esc(ex.name),ex.id==='pullup'?'Прямой хват':'Техника упражнения'),chooser);
 const m=musOf(ex.id),keys=Object.keys(m),tips=TECH[ex.id]||gymSteps[ex.id]||[];
 return `${head}<div class="sheet-body gym-body">${chooser}
 <ol class="tech">${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
 ${keys.length?`<details class="gym-more"><summary>Карта мышц</summary><div class="ex-map">${anatSVG(k=>heatCls(m[k]),k=>MUS[k][0],{cls:'mid',label:'Мышцы упражнения'})}${musListHTML(m)}</div></details>`:''}
 </div>`;
}
/* Shared by the PWA and Telegram. All calendar keys are civil dates in the profile zone. */
const Daily = (() => {
  const formatters = new Map(), dayMs = 86400000;
  const cfg = p => ({ zone:'Europe/Moscow', am:'08:00', pm:'21:00', quiet:'22:00', wake:'08:00',
    limit:1, weigh:1, measure:14, photo:0, review:7, ...p.settings4 });
  const modes = { normal:'Обычный', train:'Тренировка', rest:'Отдых', sick:'Болезнь', easy:'Восстановление',
    trip:'Поездка', holiday:'Праздники', scales:'Без весов', gym:'Без зала', min:'Минимум', maintain:'Поддержание' };
  const measures = [['chest','Грудь'],['waist','Талия'],['hips','Ягодицы'],['neck','Шея'],['belly','Живот'],
    ...[['arm','Бицепс'],['fore','Предплечье'],['thigh','Бедро'],['calf','Икра']].flatMap(([k,l])=>[['L','лев.'],['R','прав.']].map(([s,t])=>[k+s,l+' '+t]))];
  function clock(p, at=Date.now()) {
    let z = p.settings4?.zone || 'Europe/Moscow';
    if (!formatters.has(z)) {
      try { formatters.set(z,new Intl.DateTimeFormat('sv-SE',{timeZone:z,dateStyle:'short',timeStyle:'short',hourCycle:'h23'})); }
      catch { return clock({},at); }
    }
    const [day,time] = formatters.get(z).format(at).split(' ');
    return {day,time};
  }
  const shift = (d,n) => new Date(Date.parse(d)+n*dayMs).toISOString().slice(0,10);
  const diff = (a,b) => Math.round((Date.parse(a)-Date.parse(b))/dayMs);
  const validDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && shift(d,0)===d;
  const dow = d => new Date(d).getUTCDay();
  function noon(p,d) {
    const t=Date.parse(d+'T12:00Z'), local=clock(p,t);
    return 2*t-Date.parse(local.day+'T'+local.time+'Z');
  }
  const range = (d,n) => Array.from({length:n},(_,i)=>shift(d,i+1-n));
  const read = (p,d) => p.days4?.[d] || {};
  const write = (p,d) => (p.days4 ??= {})[d] ??= {};
  const stamp = (p,d,key,value,at=Date.now()) => {
    const r=write(p,d);
    r[key]=value;
    (r.updated ??= {})[key]=at;
  };
  const entryDate = (p,x) => x.date4 || clock(p,x.d).day;
  const onDay = (p,k,d) => (p[k]||[]).find(x=>entryDate(p,x)===d);
  function measure(p,d,key,value,at=Date.now()) {
    const k=key==='w'?'body':'meas', list=p[k]??=[];
    let x=onDay(p,k,d);
    if (!x) { x={id:k+d,d:noon(p,d),date4:d}; list.push(x); }
    const flag='deleted_'+k+'_'+x.id;
    if(read(p,d)[flag])stamp(p,d,flag,false,at);
    x[key]=value; (x.changed4??={})[key]=at;
    return x;
  }
  const mean = values => {
    const v=values.filter(Number.isFinite);
    return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
  };
  const round = x => Math.round(x*10)/10;
  const num = v => Number.isFinite(v)?String(round(v)).replace('.',','):'—';
  const macros=['kcal','protein','fat','carbs'];
  const foods = r => Object.values(r.food||{}).filter(x=>x && !x.deleted).sort((a,b)=>a.at-b.at);
  const total = list => Object.fromEntries(macros.map(k=>[k,list.length&&list.every(x=>Number.isFinite(x[k]))?round(list.reduce((s,x)=>s+x[k],0)):null]));
  function portion(x,grams) {
    if (!(grams>0 && grams<=50000 && x.grams>0)) throw Error('Проверьте массу порции');
    const base=x.base||Object.fromEntries(macros.map(k=>[k,Number.isFinite(x[k])?x[k]/x.grams:null]));
    return {...x,base,grams,...Object.fromEntries(macros.map(k=>[k,base[k]==null?null:round(base[k]*grams)]))};
  }
  function putFood(p,d,id,item,at=Date.now()) {
    const r=write(p,d);
    (r.food??={})[id]={...item,id,at};
    if (r.closed) stamp(p,d,'closed',false,at);
  }
  function parse(raw,p,d) {
    const s=raw.trim().toLowerCase().replace(/ё/g,'е').replace(/,/g,'.').replace(/\s+/g,' ').replace(/^(сегодня |добавь |съел |запиши )/,'');
    let m;
    if ((m=s.match(/^вес (\d+(?:\.\d+)?)\s*(кг|г)?$/))) return {key:'w',value:+m[1]/(m[2]==='г'?1000:1)};
    if ((m=s.match(/^(?:сон|спал) (\d+(?:\.\d+)?)\s*(?:час(?:а|ов)?|ч)?(?:\s*(\d{1,2})\s*(?:мин(?:ут[ыа]?)?|м))?$/)) && !(+m[2]>=60))
      return {key:'sleep',value:+m[1]+(Number(m[2])||0)/60};
    if ((m=s.match(/^(?:прошел )?(\d+) шаг(?:ов|а|и)?$/))) return {key:'steps',value:+m[1]};
    if ((m=s.match(/^талия (\d+(?:\.\d+)?)\s*(см|мм|м)?$/))) return {key:'waist',value:+m[1]*(m[2]==='м'?100:m[2]==='мм'?.1:1)};
    if (/^заболел[а]?$/.test(s)) return {key:'mode',value:'sick'};
    if (/^не тренировался$/.test(s)) return {key:'skip_train',value:'Отдых'};
    if (/^перенеси тренировку на завтра$/.test(s)) return {key:'move'};
    if (/^(завершить|закрой) (дневник|день)$/.test(s)) return {key:'closed',value:true};
    if ((m=s.match(/^(\d+(?:\.\d+)?)\s*(?:ккал|калорий)(?: б(\d+(?:\.\d+)?) ж(\d+(?:\.\d+)?) у(\d+(?:\.\d+)?))?$/)))
      return {key:'food',item:{name:'Быстрая запись',kcal:+m[1],protein:m[2]?+m[2]:null,fat:m[3]?+m[3]:null,carbs:m[4]?+m[4]:null,source:'Вручную'}};
    if ((m=s.match(/^(\d+(?:\.\d+)?)\s*(грамм(?:ов|а)?|г|кг) (.+)$/))) {
      const match=Object.values(p.products4||{}).filter(x=>!x.deleted&&x.name.toLowerCase().replace(/ё/g,'е').replace(/а$/,'')===m[3].replace(/а$/,''));
      const g=+m[1]*(m[2]==='кг'?1000:1);
      if (match.length===1 && g>0 && g<=50000) return {key:'food',item:portion(match[0],g)};
      return {error:'Уточните продукт и КБЖУ в «Питании» или укажите итог порции, например «205 ккал Б16 Ж7 У19».'};
    }
    return {error:'Что записать? Например «Вес 80,7», «Спал 7 ч 30 мин», «205 ккал» или «8500 шагов».'};
  }
  function validate(key,v) {
    if (key==='food') return !!v && Number.isFinite(v.kcal) && v.kcal>0 && v.kcal<=50000 && macros.slice(1).every(k=>v[k]==null||Number.isFinite(v[k])&&v[k]>=0&&v[k]<=5000);
    const [lo,hi]=({w:[20,400],sleep:[0,24],steps:[0,200000]})[key]||[10,300];
    return Number.isFinite(v)&&v>=lo&&v<=hi&&(key!=='steps'||Number.isInteger(v));
  }
  const dueHabit = (p,h,d) => !h.off&&!h.ar&&(!h.ts||clock(p,h.ts).day<=d)&&(!h.days?.length||h.days.includes(dow(d)));
  function habit(p,h,d) {
    const history=range(d,90).filter(k=>dueHabit(p,h,k)), done=k=>p.hlog?.[k]?.[h.id]!=null;
    const rate=(n,offset=0)=>{
      const a=history.filter(k=>diff(d,k)>=offset&&diff(d,k)<n+offset);
      return a.length?Math.round(a.filter(done).length*100/a.length):null;
    };
    let run=0,best=0;
    const reasons=new Map(), times=[];
    for (const k of history) {
      const r=read(p,k), reason=r['skip_h'+h.id], time=r['time_h'+h.id];
      if (done(k)) { best=Math.max(best,++run); if(time) times.push(time); }
      else { if(k!==d) run=0; if(reason) reasons.set(reason,(reasons.get(reason)||0)+1); }
    }
    const missed=history.filter(k=>k!==d).slice(-3).filter(k=>!done(k)).length;
    return {history,run,best,rates:[rate(7),rate(30),rate(90)],prev:rate(7,7),reason:[...reasons].sort((a,b)=>b[1]-a[1])[0],
      usual:times.length>=3?times.sort()[Math.floor(times.length/2)]:null,
      tip:missed>=2?'Вернитесь с минимума. Попробуйте другое время.':run>=7?'Можно убрать напоминание или попробовать следующий уровень.':'Сохраните привычный ритм.'};
  }
  const template = (p,d) => (p.templates||[]).find(t=>t.id===(read(p,d).moved||p.plan?.[dow(d)]));
  const protectedDay = r => r.pain||['sick','easy','rest','gym','min'].includes(r.mode);
  function recovery(r) {
    if (r.pain||r.mode==='sick') return 'Отложите нагрузку. При выраженной боли или ухудшении самочувствия обратитесь за медицинской помощью.';
    if (protectedDay(r)) return 'Сегодня без зала. Оставьте время на восстановление.';
    if ((r.energy??5)<=2||(r.feel??5)<=2||r.fatigue>=4||Number.isFinite(r.sleep)&&r.sleep<6) return 'Если устали, облегчите занятие или отдохните. Не увеличивайте нагрузку.';
    if (['trip','holiday','scales'].includes(r.mode)) return 'Можно отмечать порции примерно. Не нужно компенсировать пропуски.';
    return 'Держитесь своего плана. Одна цифра на весах не определяет результат.';
  }
  function plan(p,d,ws=[],time='23:59') {
    const c=cfg(p), r=read(p,d), prev=read(p,shift(d,-1)), t=template(p,d), out=[];
    const simple=['sick','min'].includes(r.mode), away=['trip','scales','holiday'].includes(r.mode);
    const add=(id,label,done,when,enabled=true,notify=true)=>{
      if (!enabled||c.disabled?.includes(id)||c.paused?.[id]>=d||r['skip_'+id]&&!done) return;
      const at=r['later_'+id]||when;
      out.push({id,label,done:!!done,at,ready:at<=time,notify});
    };
    const due=(type,key)=>{
      if (!+c[type]) return false;
      if(type==='weigh'&&onDay(p,'body',d)||type==='measure'&&onDay(p,'meas',d)||r[type])return true;
      if(r['force_'+type]) return true;
      if(Object.entries(p.days4||{}).some(([k,a])=>k<d&&a['defer_'+type]>d))return false;
      if (type==='weigh' && c.weekdays?.length) return c.weekdays.includes(dow(d));
      const last=key?(p[key]||[]).map(x=>entryDate(p,x)).filter(k=>k<d).sort().at(-1):
        Object.keys(p.days4||{}).filter(k=>k<d&&read(p,k)[type]).sort().at(-1);
      const anchor=last||c.start;
      if(!anchor) return true;
      return last?diff(d,anchor)>=+c[type]:diff(d,anchor)>=0;
    };
    add('weigh','Записать вес',onDay(p,'body',d),c.am,!simple&&!away&&due('weigh','body'));
    add('sleep','Отметить сон',r.sleep!=null,c.am);
    add('feel','Как самочувствие?',r.feel,c.am);
    add('measure','Снять замеры',onDay(p,'meas',d),c.am,!simple&&due('measure','meas'));
    add('photo','Сделать фото',r.photo,c.am,!simple&&due('photo'));
    add('food',away?'Оценить порцию':'Записать питание',foods(r).length,'10:00',!simple);
    add('train',t?.name||'Тренировка',ws.some(w=>clock(p,w.start).day===d),'12:00',!protectedDay(r)&&(!!t||r.mode==='train'));
    add('steps','Шаги · '+c.steps,r.steps>=c.steps,'17:00',!!c.steps&&!simple&&!r.pain&&r.mode!=='easy');
    for (const h of p.habits||[]) {
      if(!dueHabit(p,h,d)||h.auto||((simple||r.pain)&&['s','v'].includes(h.cat))) continue;
      const stats=habit(p,h,d), small=simple||(r.energy??5)<=2||stats.tip.startsWith('Вернитесь');
      add('h'+h.id,h.name+(small&&h.minimum?' · '+h.minimum:''),p.hlog?.[d]?.[h.id]!=null,h.time||stats.usual||'12:00',true,!h.silent);
    }
    add('closed','Завершить дневник',r.closed,c.pm,!!foods(r).length);
    add('energy','Итоги дня',r.energy,c.pm,!simple);
    add('catch','Вчерашний дневник',r.catch,c.am,!simple&&foods(prev).length&&!prev.closed);
    add('review','Разбор недели',r.review,c.pm,!simple&&c.review>0&&(r.force_review||c.review===7&&dow(d)===0||c.review!==7&&due('review')));
    add('goal','Проверить цели',r.goal,c.pm,!simple&&(r.force_goal||d===c.end||d.endsWith('-01')));
    return out.sort((a,b)=>Number(a.done)-Number(b.done)||a.at.localeCompare(b.at));
  }
  function move(p,d,id,to) {
    if(!validDate(to)||to<=d) throw Error('Выберите будущую дату');
    if(id==='train') {
      const t=template(p,d);
      if(!t||template(p,to)||protectedDay(read(p,to))) throw Error('Проверьте программу и выберите свободный день');
      stamp(p,to,'moved',t.id);
    } else if (['measure','weigh','review','photo','goal'].includes(id)) {stamp(p,to,'force_'+id,true);stamp(p,d,'defer_'+id,to);}
    else throw Error('Для ежедневного действия выберите время');
    stamp(p,d,'skip_'+id,'Перенос');
  }
  function series(p,ws=[]) {
    const rows=new Map(), row=d=>{if(!rows.has(d)) rows.set(d,{day:d}); return rows.get(d);};
    for(const [d,r] of Object.entries(p.days4||{})) {
      const list=foods(r);
      Object.assign(row(d),{sleep:r.sleep,steps:r.steps,energy:r.energy,feel:r.feel,mode:r.mode,closed:r.closed,approx:list.some(x=>x.approx)},total(list));
    }
    for (const x of p.body||[]) row(entryDate(p,x)).w=x.w;
    for (const x of p.meas||[]) row(entryDate(p,x)).waist=x.waist;
    for (const w of ws) {
      const a=row(clock(p,w.start).day);
      a.sessions=(a.sessions||0)+1;
      for(const x of w.exercises||[]) for(const s of x.sets||[]) if(!s.warm&&s.w>0&&s.r>0) a.volume=(a.volume||0)+s.w*s.r;
    }
    for(const [d,v] of Object.entries(p.hlog||{})) row(d).habits=Object.keys(v).length;
    return [...rows.values()].sort((a,b)=>a.day.localeCompare(b.day));
  }
  function report(p,d,ws=[]) {
    const all=series(p,ws).filter(r=>r.day<=d), c=cfg(p);
    const window=(n,offset=0)=>all.filter(r=>diff(d,r.day)>=offset&&diff(d,r.day)<n+offset);
    const weeks=[0,7,14,21].map(i=>window(7,i)), [a,b]=weeks, recent=window(14);
    const weights=l=>l.map(r=>r.w).filter(Number.isFinite);
    const avg=weeks.map(l=>mean(weights(l))), counts=weeks.map(l=>weights(l).length);
    const delta=counts[0]>=3&&counts[1]>=3?avg[0]-avg[1]:null;
    const full=l=>l.filter(r=>r.closed&&r.kcal>0), fed=full(recent);
    const waist=window(28).filter(r=>r.waist>0), wc=waist.length>=2?waist.at(-1).waist-waist[0].waist:null;
    const activity=weeks.map(l=>mean(l.map(r=>r.steps))), sleep=mean(a.map(r=>r.sleep));
    const sessions=a.reduce((n,r)=>n+(r.sessions||0),0), volume=weeks.map(l=>l.reduce((n,r)=>n+(r.volume||0),0));
    const recoveryData=recent.filter(r=>Number.isFinite(r.sleep)&&Number.isFinite(r.feel)).length;
    const ill=recent.some(r=>['sick','easy','trip','holiday','maintain'].includes(r.mode)||(r.feel??5)<=2||(r.energy??5)<=2||read(p,r.day).pain);
    const enough=counts.every(n=>n>=3), change=enough?avg[0]-avg[3]:null;
    const intake=mean(fed.map(r=>r.kcal)), rate=delta==null?null:delta/avg[1]*100;
    const last=weights(recent).slice(-2), jump=last.length===2&&Math.abs(last[1]-last[0])>=.7;
    let advice='Соберите хотя бы по три взвешивания в каждой неделе. Пересмотр пока преждевременен.';
    if(delta!=null) {
      if(rate<=-1) advice='Быстрое снижение. Не сокращайте питание. Обсудите темп и восстановление со специалистом.';
      else if(ill||sleep!=null&&sleep<6) advice='На динамику мог повлиять режим или самочувствие. Сначала восстановление.';
      else if(jump) advice='Резкое колебание может быть связано с водой. По одному скачку причина неизвестна.';
      else if(rate<-.2||wc!=null&&wc<-.5) advice='Вес или талия снижаются. Оснований дополнительно сокращать питание нет.';
      else if(!enough||fed.length<10||fed.some(r=>r.approx)||!c.kcal||Math.abs(intake-c.kcal)>c.kcal*.1) advice='Сверьте полноту дневника и цель. Для оценки плато нужны четыре недели наблюдений.';
      else if([a,b].some(l=>l.filter(r=>r.steps!=null).length<4)||activity[0]<activity[1]*.8||volume[0]<volume[1]*.8) advice='Проверьте регулярность активности и тренировок до пересмотра питания.';
      else if(recoveryData<7||!volume[0]||!volume[1]) advice='Проверьте сон, самочувствие и журнал нагрузки. Пока мало данных о восстановлении.';
      else if(Math.abs(change)<avg[3]*.005&&wc!=null&&Math.abs(wc)<=.5) advice='Возможно плато. Проверьте порции, движение и восстановление. Цель остаётся прежней.';
      else advice='Понаблюдайте ещё неделю. Устойчивое плато не подтверждено.';
    }
    const confidence=delta==null?'низкая':enough&&fed.length>=10&&recoveryData>=7&&!ill&&!jump&&!fed.some(r=>r.approx)?'выше средней':'ограниченная';
    const due=range(d,7).flatMap(k=>(p.habits||[]).filter(h=>dueHabit(p,h,k)).map(h=>p.hlog?.[k]?.[h.id]!=null));
    const lastReview=Object.keys(p.days4||{}).filter(k=>k<=d&&read(p,k).review).sort().at(-1);
    const next=c.review===7?shift(d,7-dow(d)):shift(lastReview&&diff(d,lastReview)<c.review?lastReview:d,c.review||7);
    const lines=[
      'Вес за неделю '+num(avg[0])+' кг ('+counts[0]+'/7) · ранее '+num(avg[1])+' кг ('+counts[1]+'/7)',
      'Δ средних за 14 дней '+num(delta)+' кг · '+num(rate)+'% за неделю. За 28 дней '+num(change)+' кг. Талия за 28 дней '+num(wc)+' см.',
      'Питание '+num(mean(full(a).map(r=>r.kcal)))+' ккал · закрыто '+full(a).length+'/7. Сон '+num(sleep)+' ч. Шаги '+num(activity[0])+'.',
      'Тренировок в журнале '+sessions+' · цель '+(p.goal||'—')+'. Объём с весом '+(volume[0]||'—')+' кг. Привычки '+num(due.length?100*due.filter(Boolean).length/due.length:null)+'%.',
      'За 14 дней закрыто '+fed.length+'/14, из них приблизительно '+fed.filter(r=>r.approx).length+'. Среднее '+num(intake)+' ккал. Шаги неделей ранее '+num(activity[1])+'.',
      advice,'Надёжность вывода '+confidence+'. '+(c.review?'Следующий обзор '+next:'Обзоры отключены')+'.'
    ];
    return {lines,avg,delta,counts,change,rate,advice,confidence,next,full:full(a).length};
  }
  return {cfg,modes,measures,clock,shift,diff,validDate,dow,noon,range,read,write,stamp,entryDate,onDay,measure,mean,round,num,macros,foods,total,portion,putFood,parse,validate,dueHabit,habit,template,protectedDay,recovery,plan,move,series,report};
})();

/* Only the month index travels with the private profile. Never put diary data in pb/main. */
const Journal4 = (() => {
  function split(p) {
    const {days4,...profile}=p, chunks={};
    for (const [d,r] of Object.entries(days4||{})) {
      if(!Daily.validDate(d)) throw Error('Invalid diary date');
      (chunks[d.slice(0,7)]??={})[d]=r;
    }
    const months=Object.keys(chunks).sort();
    if(months.length) profile.months4=months;
    return {profile,chunks};
  }
  function hydrate(p,docs) {
    for(const m of p.months4||[]) {
      if(!/^\d{4}-\d\d$/.test(m)||!docs[m]) throw Error('Missing private month');
      Object.assign(p.days4??={},docs[m]);
    }
    delete p.months4;
    return p;
  }
  function merge(l,r) {
    if (r.settings4&&(!l.settings4||(r.settings4.at||0)>(l.settings4.at||0))) l.settings4=r.settings4;
    const newer=(a,b)=>{for(const [id,x] of Object.entries(b||{})) if(!a[id]||a[id].at<x.at) a[id]=x;};
    if(r.products4) newer(l.products4??={},r.products4);
    for(const [d,b] of Object.entries(r.days4||{})) {
      const a=Daily.write(l,d);
      if(b.food) newer(a.food??={},b.food);
      for(const [key,at] of Object.entries(b.updated||{})) {
        if((a.updated?.[key]||0)<at) Daily.stamp(l,d,key,b[key],at);
      }
    }
    for (const [d,a] of Object.entries(l.days4||{})) {
      for(const h of l.habits||[]) if(a['tick_'+h.id]!=null) {
        const log=(l.hlog??={})[d]??={};
        if(a['tick_'+h.id]===false) delete log[h.id]; else log[h.id]=a['tick_'+h.id];
      }
    }
    for (const key of ['body','meas']) {
      const map=new Map();
      for(const x of [...(l[key]||[]),...(r[key]||[])]) {
        const day=Daily.entryDate(l,x);
        // Keep distinct legacy entries (including repeated measurements) even on the same day.
        const d=x.id===key+day?day:day+'/'+x.id, old=map.get(d);
        if(!old) {map.set(d,x);continue;}
        for(const k of Object.keys(x)) {
          if(['d','id','date4','changed4'].includes(k)) continue;
          if(old[k]==null&&!old.changed4?.[k]||(old.changed4?.[k]||0)<(x.changed4?.[k]||0)) {
            old[k]=x[k]; (old.changed4??={})[k]=x.changed4?.[k]||0;
          }
        }
      }
      l[key]=[...map.values()].filter(x=>{
        const day=Daily.read(l,Daily.entryDate(l,x));
        return !day['removed_'+key]&&!day['deleted_'+key+'_'+x.id];
      });
    }
    return l;
  }
  return {split,hydrate,merge};
})();
/* Daily views share the existing sheet, action, storage and history machinery. */
MEAS.push(...Daily.measures.slice(3));
const DayUI = (() => {
  IN.photoCompare=x=>x.previousElementSibling.style.setProperty('--at',x.value+'%');
  const N=Daily, now=()=>N.clock(S.profile), date=()=>S.day4||now().day;
  const rec=()=>N.read(S.profile,date()), settings=()=>N.cfg(S.profile);
  const stamp=(key,value,d=date())=>N.stamp(S.profile,d,key,value);
  const save=(msg,close=true)=>{ if(close) S.sheets.pop(); saveProfile(); const pid=S.pid, stored=flush(); render(); if(msg) stored?.then(ok=>{if(ok&&S.pid===pid) toast(msg);}); };
  const button=(act,label,v='',cls='btn')=>`<button type="button" class="${cls}" data-act="${act}" ${act==='later4'?'aria-label="Изменить задание"':act==='date4'?'aria-label="Сменить дату"':''} data-v="${esc(v)}">${label}</button>`;
  const field=(k,l,v='',type='text',attrs='')=>`<label class="lbl">${l}<input class="field" id="d4-${esc(k)}" data-in="dailyDraft" data-f="${esc(k)}" type="${type}" value="${esc(v)}" ${attrs}></label>`;
  const dec=(k,l,v='',attrs='')=>field(k,l,v??'','text','inputmode="decimal" maxlength="10" '+attrs);
  const select=(k,l,opts,v)=>`<label class="lbl">${l}<select class="field" id="d4-${k}" data-in="dailyDraft" data-f="${k}">${Object.entries(opts).map(([id,t])=>`<option value="${esc(id)}" ${String(v)===id?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const check=(k,l,on)=>`<label class="d4check"><input type="checkbox" id="d4-${k}" data-in="dailyDraft" data-f="${k}" ${on?'checked':''}>${l}</label>`;
  const el=k=>document.getElementById('d4-'+k), val=k=>el(k)?.value.trim()||'';
  const number=k=>!val(k)?null:/^\d+([.,]\d+)?$/.test(val(k))?Number(val(k).replace(',','.')):NaN;
  const grid=s=>'<div class="d4grid">'+s+'</div>';
  const sheet=(title,body,act,label='Сохранить',extra='')=>sheetHead(title)+`<div class="sheet-body d4form">${body}</div>${act?`<footer class="sheet-foot">${extra}${button(act,label,'','btn btn-primary')}</footer>`:''}`;
  function open(type,data={},opts={}){
    openSheet({type,d:clone(data),date:date(),...opts});
    if(type==='check4'||type==='quick4'||type==='measure4'){
      const input=$('#sheet-root .d4form input');
      if(input){input.focus({preventScroll:true});input.select();}
    }
  }
  IN.dailyDraft=x=>{if(top()?.d) top().d[x.dataset.f]=x.type==='checkbox'?x.checked:x.value;};
  const names={kcal:'Ккал',protein:'Белки',fat:'Жиры',carbs:'Углеводы',sleep:'Сон, ч',steps:'Шаги',energy:'Энергия',mood:'Настроение',feel:'Самочувствие',appetite:'Аппетит',fatigue:'Усталость мышц',w:'Вес, кг',volume:'Объём, кг',waist:'Талия, см',habits:'Привычки'};
  const tasks={weigh:'Вес',sleep:'Сон',feel:'Самочувствие',food:'Питание',closed:'Закрытие дневника',steps:'Шаги',train:'Зал',measure:'Замеры',photo:'Фото',review:'Обзор',energy:'Итоги дня',goal:'Цели',catch:'Вчерашняя запись'};
  const setDay=d=>{S.period4=null;S.day4=d===now().day?null:d; render();};
  const picker=()=>`<div class="d4date">${button('date4',icon('back'),'-1','icon-btn')}<label>${date()===now().day?'Сегодня':date().split('-').reverse().join('.')}<input type="date" data-ch="date4" value="${date()}" max="${now().day}" aria-label="Дата дневника"></label>${date()<now().day?button('date4',icon('chevron'),'1','icon-btn'):''}${button('open4',esc(N.modes[rec().mode||'normal']||'Режим')+' '+icon('chevron'),'mode','chip')}</div>`;
  CHG.date4=x=>{if(N.validDate(x.value)&&x.value<=now().day)setDay(x.value);};
  const list=()=>N.plan(S.profile,date(),S.workouts,date()===now().day?now().time:'23:59');
  const progress=(a,b)=>`<span class="d4bar"><i style="width:${b&&a?Math.min(100,a/b*100):0}%"></i></span>`;
  function summary() {
    const r=rec(), rows=N.foods(r), t=N.total(rows), c=settings(), n=t.kcal;
    const sub=n==null?'Пока нет записей':!c.kcal?'Записано':n<=c.kcal?'Осталось '+N.num(c.kcal-n):'Сверх цели '+N.num(n-c.kcal);
    return `<div class="d4summary"><div><strong>${rows.some(x=>x.approx)?'≈ ':''}${N.num(n)}</strong> ${c.kcal?'/ '+N.num(c.kcal):''} ккал<small>${sub}${r.closed?' · закрыто':''}</small></div>
      ${button('open4',icon('plus')+' Еда','food','btn btn-sm')}
      <div class="d4mac">${N.macros.slice(1).map(k=>`<div>${names[k]}${progress(t[k],c[k])}<b>${N.num(t[k])}</b>${c[k]?' / '+N.num(c[k]):''} г</div>`).join('')}</div></div>`;
  }
  function today() {
    const p=S.profile, c=settings(), r=rec(), d=date(), a=list(), done=a.filter(x=>x.done).length, next=a.find(x=>!x.done);
    const weights=p.body.filter(x=>N.entryDate(p,x)<=d).sort((a,b)=>b.d-a.d), last=weights[0];
    const rep=N.report(p,d,S.workouts), day=c.start?N.diff(d,c.start)+1:0;
    const title=day>0?'День '+day:'Сегодня', dateLabel=WD_FULL[N.dow(d)]+', '+dayMonth(new Date(d+'T12:00'));
    const nextTitle=next?esc(next.label):'На сегодня всё';
    const row=x=>`<div class="d4row ${x.done?'complete':''}" data-key="task${esc(x.id)}">
      ${button('task4',`<i>${x.done?icon('check'):''}</i><span>${esc(x.label)}</span><small>${esc(x.at)}</small>`,x.id,'d4task')}
      ${!x.done?button('later4','•••',x.id,'d4more'):''}</div>`;
    const groups=['Утро','День','Вечер'].map((l,i)=>{
      const rows=a.filter(x=>!x.done&&(x.at<'12:00'?0:x.at<'18:00'?1:2)===i);
      return rows.length?`<h3>${l}</h3>${rows.map(row).join('')}`:'';
    }).join('');
    return `<div class="daily4">${headHTML(title,LOGO+dateLabel)}${picker()}
      <section class="d4hero"><div><small>${esc(c.aim||'План на день')}</small><h2>${nextTitle}</h2>
      ${next?button('task4',(next.ready?'Начать':'В '+esc(next.at))+' '+icon('chevron'),next.id,'btn btn-primary'):button('nav','Посмотреть итоги','insights')}</div>
      <div class="d4ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${a.length?100*done/a.length:0} 100"/></svg><b>${done}<small> / ${a.length}</small></b></div></section>
      <div class="d4links">${button('nav','Питание','nutrition','chip')}${button('nav','Динамика','insights','chip')}${button('open4','Мой план','settings','chip')}${button('open4','+ Запись','quick','chip')}</div>
      ${!p.settings4?button('open4','Настроить цель и расписание '+icon('chevron'),'settings','btn btn-block'):''}
      ${summary()}<div class="d4weight">${button('task4',`Вес <b>${last?N.num(last.w)+' кг':'—'}</b>`,'weigh','chip')}
      ${button('nav',rep.delta==null?'История веса':N.num(rep.delta)+' кг / нед.','body','chip')}</div>
      <p class="d4hint">${esc(N.recovery(r))}${!navigator.onLine?' Нет сети. Записи останутся на устройстве.':''}</p>
      ${N.template(p,d)&&!N.protectedDay(r)&&!r.skip_train&&!c.disabled?.includes('train')?`<div class="d4work">${icon('log')} ${esc(N.template(p,d).name)} · ${a.some(x=>x.id==='train'&&x.done)?'записано':'по плану'}</div>`:''}
      ${groups}${done?`<details><summary>Готово · ${done}</summary>${a.filter(x=>x.done).map(row).join('')}</details>`:''}
      ${Object.keys(r).some(k=>k.startsWith('skip_')&&r[k]&&r[k]!=='Перенос')?button('restore4','Вернуть пропуски','','chip'):''}
      ${button('open4','Помощник по дневнику','ask','btn btn-block')}</div>`;
  }
  function task(id) {
    const p=S.profile, r=rec(), d=date(), t=N.template(p,d);
    if(id==='train') {
      if(N.protectedDay(r)) return toast(N.recovery(r));
      if(d!==now().day||list().find(x=>x.id===id)?.done) return go('log');
      return t?startWorkout(t):A.startEmpty();
    }
    if(id==='food') return go('nutrition');
    if(id==='closed'){ const was=r.closed;stamp('closed',!was);return save(was?'Дневник открыт':'Дневник завершён',false); }
    if(id==='catch'){setDay(N.shift(d,-1));return go('nutrition');}
    if(id==='review'){S.period4=null;stamp('review',true);save('',false);return go('insights');}
    if(id==='goal') return open('settings4',settings());
    if(id==='photo'){S.bodyTab='p';return go('body');}
    if(id==='measure') return open('measure4',N.onDay(p,'meas',d)||{},{i:0});
    if(id.startsWith('h')) {
      const h=p.habits.find(h=>'h'+h.id===id);
      if(h) return open('habit4',{level:r['level_'+h.id]||((r.mode==='sick'||r.mode==='min'||r.energy<=2||N.habit(p,h,d).tip.startsWith('Вернитесь'))?'minimum':'standard')},{h});
    }
    return open('check4',{...r,w:N.onDay(p,'body',d)?.w},{id});
  }
  SHEETS.mode4=sh=>sheet('Режим дня',select('mode','На выбранную дату',N.modes,sh.d.mode||'normal')+field('until','По дату включительно',sh.d.until||sh.date,'date')+'<p class="fine">Режим меняет задания и напоминания. Цели питания остаются прежними.</p>','modeSave4');
  SHEETS.check4=sh=>{
    const d=sh.d, keys=sh.id==='weigh'?['w']:sh.id==='steps'?['steps']:sh.id==='energy'?['energy','mood','appetite','fatigue','feel']:['sleep','feel','energy','mood','appetite','fatigue'];
    const scale={'':'Не отмечено',1:'1 · Очень низко',2:'2 · Низко',3:'3 · Средне',4:'4 · Высоко',5:'5 · Очень высоко'};
    return sheet(tasks[sh.id]||'Отметка',keys.map(k=>['w','steps','sleep'].includes(k)?dec(k,names[k],d[k]):select(k,names[k],scale,d[k]??'')).join('')+(keys.includes('feel')?check('pain','Есть боль или дискомфорт',d.pain):''),'checkSave4');
  };
  SHEETS.later4=sh=>sheet('Изменить задание',
    field('later','Напомнить после',sh.d.later||'18:00','time')+button('delay4','Отложить','later')+
    (['measure','weigh','photo','train','review','goal'].includes(sh.id)?field('to','Перенести на',sh.d.to||N.shift(sh.date,1),'date')+button('delay4','Перенести','move'):'')+
    field('note','Причина пропуска, если хотите',sh.d.note||'','text','maxlength="80"')+button('delay4','Пропустить сегодня','skip')+
    button('delay4','Пауза на неделю','pause')+button('delay4','Отключить','off'));
  const configFields={age:'Возраст',height:'Рост, см',reference:'Ориентир веса, кг',years:'Силовые, лет',basket:'Баскетбол, лет',kcal:'Ккал',protein:'Белки, г',fat:'Жиры, г',carbs:'Углеводы, г',steps:'Шагов в день',budget:'Бюджет блюда, ₽',weigh:'Вес, раз в N дней',measure:'Замеры, дней',photo:'Фото, дней',review:'Обзор, дней',limit:'Сообщений, 0–3'};
  const times={am:'Утро',pm:'Вечер',quiet:'Тишина с',wake:'Тишина до'};
  SHEETS.settings4=sh=>{
    const c=sh.d;
    return sheet('Мой план',
      '<label class="lbl">Заполнить пустые поля из личного JSON<input type="file" accept=".json,application/json" data-ch="prefill4"></label>'+
      field('aim','Цель',c.aim,'text','maxlength="80"')+grid(field('start','Начало',c.start,'date')+field('end','Контроль',c.end,'date'))+
      field('zone','Часовой пояс',c.zone)+grid(Object.entries(configFields).map(([k,l])=>dec(k,l,c[k])).join(''))+
      '<p class="fine">Ноль отключает периодическое задание. Обзор раз в 7 дней проходит по воскресеньям. Ориентир веса не попадает в историю.</p>'+
      field('weekdays','Взвешивания по дням (1–7 через пробел)',c.weekdays?.map?.(x=>x||7).join(' ')||c.weekdays||'')+
      field('avoid','Исключить из блюд, через запятую',c.avoid)+
      (!Object.keys(S.profile.plan||{}).length?check('ul','Добавить Верх / Низ A и Б · пн, вт, чт, пт',c.ul):button('planOpen','Изменить неделю'))+
      '<h3>Сводки Telegram</h3>'+grid(Object.entries(times).map(([k,l])=>field(k,l,c[k],'time')).join(''))+
      check('notify','Получать после подключения бота',c.notify)+check('evening','Вечерняя сводка',c.evening)+check('weekly','Обзор недели',c.weekly)+
      '<details><summary>Задания и уведомления</summary>'+Object.entries(tasks).map(([k,l])=>check('on'+k,l,!c.disabled?.includes(k))+check('msg'+k,'Упоминать в сводке',!c.muted?.includes(k))).join('')+'</details>'+
      (Object.keys(c.paused||{}).length||c.disabled?.some(id=>id.startsWith('h'))?check('reset','Снять паузы и вернуть отключённые привычки',false):''),
      'configSave4','Сохранить');
  };
  CHG.prefill4=async x=>{
    const f=x.files?.[0], sh=top(); if(!f||f.size>8192) return toast('Проверьте файл');
    try {
      const j=JSON.parse(await f.text()); if(top()!==sh||j.format!=='podhod-settings-v1') throw Error();
      for(const k of [...Object.keys(configFields),'zone','aim','start','end','ul']) {
        if(j[k]!=null && S.profile.settings4?.[k]==null && (typeof j[k]==='string'||typeof j[k]==='number'||k==='ul')) sh.d[k]=j[k];
      }
      sh.key=uid(); render(); toast('Проверьте и сохраните настройки');
    } catch {toast('Нужен файл настроек Подхода');}
  };
  function configSave() {
    const p=S.profile,c=settings(), old=c.kcal;
    for(const k of Object.keys(configFields)){
      const n=number(k);
      if(n!=null&&(!Number.isFinite(n)||n<0||n>({limit:3,steps:200000,budget:100000,age:120,height:260,reference:400,kcal:20000}[k]||1500)||!['reference','height','years','basket'].includes(k)&&!Number.isInteger(n))) return toast('Проверьте поле «'+configFields[k]+'»');
      c[k]=n;
    }
    for(const k of ['aim','zone','start','end','avoid',...Object.keys(times)]) c[k]=val(k);
    if(Object.keys(times).some(k=>!c[k])||c.start&&c.end&&c.start>c.end) return toast('Проверьте даты и время');
    try {new Intl.DateTimeFormat('ru',{timeZone:c.zone});} catch {return toast('Укажите пояс, например Europe/Moscow');}
    c.weekdays=val('weekdays')?val('weekdays').split(/[ ,]+/).map(Number):[];
    if(c.weekdays.some(x=>!Number.isInteger(x)||x<1||x>7)) return toast('Дни недели от 1 до 7');
    c.weekdays=c.weekdays.map(x=>x%7);
    if(el('reset')?.checked) c.paused={};
    c.disabled=Object.keys(tasks).filter(k=>!el('on'+k).checked).concat(el('reset')?.checked?[]:(c.disabled||[]).filter(k=>k.startsWith('h')));
    c.muted=Object.keys(tasks).filter(k=>!el('msg'+k).checked);
    for(const k of ['notify','evening','weekly']) c[k]=el(k).checked;
    if((c.kcal||null)!==(old||null)&&!confirm('Подтвердить цель '+(c.kcal?c.kcal+' ккал':'без калорий')+'?')) return;
    if(el('ul')?.checked&&!Object.keys(p.plan).length) {
      PRESETS.find(x=>x.id==='ul').days.forEach(([name,items],i)=>{
        let tpl=p.templates.find(x=>x.name===name);
        if(!tpl){tpl={id:uid(),name,items:items.map(([ex,sets,reps])=>({ex,sets,reps}))};p.templates.push(tpl);}
        p.plan[[1,2,4,5][i]]=tpl.id;
      });
      p.goal=4;
    }
    p.settings4={...c,at:Date.now()}; stamp('goal',true);save('План обновлён');
  }
  Object.assign(A,{
    date4:x=>setDay(N.shift(date(),+x.dataset.v)),
    task4:x=>task(x.dataset.v),
    open4:x=>{
      const k=x.dataset.v;
      if(k==='food') return foodOpen();
      open(k+'4',k==='settings'?settings():k==='mode'?{mode:rec().mode}:{});
    },
    later4:x=>open('later4',{},{id:x.dataset.v}),
    restore4:()=>{for(const [k,v] of Object.entries(rec())) if(k.startsWith('skip_')&&v!=='Перенос') stamp(k,null);save('Пропуски возвращены',false);},
    delay4:x=>{
      const id=top().id,k=x.dataset.v,c=settings();
      if(k==='later'){if(!val('later')||val('later')<=now().time) return toast('Выберите более позднее время');stamp('later_'+id,val('later'));}
      if(k==='skip') stamp('skip_'+id,val('note')||'Без причины');
      if(k==='move') {try {N.move(S.profile,date(),id,val('to'));}catch(e){return toast(e.message);}}
      if(k==='off'||k==='pause'){
        if(k==='off') c.disabled=[...(c.disabled||[]),id]; else (c.paused??={})[id]=N.shift(date(),6);
        S.profile.settings4={...c,at:Date.now()};
      }
      save('План изменён');
    },
    modeSave4:()=>{
      const n=N.diff(val('until'),date());
      if(!Number.isInteger(n)||n<0||n>90) return toast('Период от 1 до 91 дня');
      for(let i=0;i<=n;i++) stamp('mode',val('mode'),N.shift(date(),i));
      save('Режим сохранён');
    },
    pain4:()=>{const d=now().day;stamp('pain',!N.read(S.profile,d).pain,d);save(N.recovery(N.read(S.profile,d)),false);},
    configSave4:configSave,
    checkSave4:()=>{
      const d=top().date, data={};
      for(const k of ['w','steps','sleep','feel','energy','mood','appetite','fatigue']){
        if(!el(k)||!val(k)) continue;
        const v=number(k);
        if(['w','steps','sleep'].includes(k)?!N.validate(k,v):!(v>=1&&v<=5)) return toast('Проверьте '+names[k]);
        data[k]=v;
      }
      if(!Object.keys(data).length&&!el('pain')?.checked&&!rec().pain) return toast('Заполните хотя бы одно поле');
      if(el('pain')) data.pain=el('pain').checked;
      for(const [k,v] of Object.entries(data)) {
        if(k==='w') {N.measure(S.profile,d,k,v);stamp('removed_body',false,d);}
        else stamp(k,v,d);
      }
      save('Записано');
    }
  });

  const products=()=>Object.values(S.profile.products4||{}).filter(x=>!x.deleted).sort((a,b)=>Number(!!b.star)-Number(!!a.star)||b.at-a.at);
  const recent=()=>[...new Map(Object.entries(S.profile.days4||{}).sort(([a],[b])=>a.localeCompare(b)).flatMap(([,r])=>N.foods(r)).map(x=>[x.name,x])).values()].sort((a,b)=>b.at-a.at).slice(0,10);
  const foodOpen=(item={},editing=false)=>{
    const away=['trip','holiday','scales'].includes(rec().mode);
    open('food4',{grams:100,meal:'Перекус',source:'Вручную',...item,approx:!!item.approx||away},{editing});
  };
  const foodLine=x=>`${esc(x.name)}${x.grams?' · '+N.num(x.grams)+' г':''} · ${x.approx?'≈':''}${N.num(x.kcal)} ккал`;
  function suggest() {
    const c=settings(),t=N.total(N.foods(rec()));
    if(!c.kcal||!t.kcal) return 'Укажите цель и добавьте съеденное, чтобы оценить остаток.';
    const left=c.kcal-t.kcal;
    if(left<=0) return 'Цель достигнута. Ориентируйтесь на голод и самочувствие, без компенсаций завтра.';
    const skip=(c.avoid||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
    const stock=products().filter(x=>x.stock&&x.grams&&x.kcal&&!skip.some(s=>(x.name+' '+(x.recipe||'')).toLowerCase().includes(s))&&(!c.budget||x.cost!=null));
    const options=[];
    for(const x of stock.slice(0,30)) for(const g of [50,100,150,200,250,300,350,400,x.grams]) {
      const item=N.portion(x,g),price=x.cost==null?null:x.cost*g/x.grams;
      if(item.kcal>left||c.budget&&price>c.budget) continue;
      const score=N.macros.reduce((s,k)=>s+(!c[k]||t[k]==null?0:item[k]==null?1:Math.abs(c[k]-t[k]-item[k])/c[k]),0);
      options.push({score,label:foodLine(item)+(price!=null?' · '+N.num(price)+' ₽':'')+(x.parts?' · '+x.parts.map(z=>esc(z.name)+' '+N.num(z.grams*g/x.grams)+' г').join(', '):x.recipe?' · '+esc(x.recipe):''),name:x.name});
    }
    const seen=new Set();
    return options.sort((a,b)=>a.score-b.score).filter(x=>!seen.has(x.name)&&seen.add(x.name)).slice(0,3).map(x=>x.label).join('<br>')||'Отметьте продукты или рецепты «Есть дома», укажите массу и при необходимости цену. Подходящей порции пока нет.';
  }
  function nutrition(){
    const a=N.foods(rec()), prev=N.foods(N.read(S.profile,N.shift(date(),-1))), rep=N.report(S.profile,date(),S.workouts);
    return `<div class="daily4">${headHTML('Питание','Дневник')}${picker()}${summary()}
      <div class="d4links">${button('open4','Ввести текстом','quick','chip')}${button('recipe4','Рецепт','','chip')}${button('open4','Цели','settings','chip')}${button('nav','Сегодня','today','chip')}</div>
      ${a.length?['Завтрак','Обед','Ужин','Перекус'].map(m=>{
        const items=a.filter(x=>(x.meal||'Перекус')===m);
        return items.length?`<h3>${m}</h3>${items.map(x=>button('editFood4',foodLine(x)+'<small>'+esc(x.source)+' · '+esc(x.state||'порция')+'</small>',x.id,'d4item')).join('')}`:'';
      }).join('')+button('task4',rec().closed?'Снова открыть дневник':'Завершить дневник','closed','btn btn-block'):'<p class="fine">Нет записей. Этот день не входит в среднее.</p>'}
      <p class="fine">${esc(rep.lines[2].split(' Сон')[0])} Прочерк означает, что данных нет или состав указан частично.</p>
      <details><summary>Что можно съесть?</summary><p>${suggest()}</p><small>Порции подбираются по известным остаткам КБЖУ. Для рецепта показаны исходные ингредиенты порции.</small></details>
      ${prev.length?button('copyFood4','Повторить вчерашний день','all','btn btn-block')+button('copyFood4','Повторить последний приём','meal','btn btn-block'):''}
      <h3>Недавно</h3><div class="d4links">${recent().map((x,i)=>button('recent4',esc(x.name)+' +',i,'chip')).join('')||'Добавьте первый продукт'}</div>
      <h3>Мои продукты и блюда</h3>${products().map(x=>`<div class="d4row">${button('product4',(x.star?'★ ':'')+foodLine(x),x.id,'d4item')}${button('star4',x.star?'★':'☆',x.id,'d4more')}</div>`).join('')||'<p class="fine">При записи отметьте «Сохранить продукт».</p>'}</div>`;
  }
  SHEETS.food4=sh=>{
    const d=sh.d;
    return sheet(sh.editing?'Изменить порцию':'Записать еду',
      field('name','Название',d.name,'text','maxlength="70" placeholder="Можно указать только ккал"')+
      grid(select('meal','Приём',Object.fromEntries(['Завтрак','Обед','Ужин','Перекус'].map(m=>[m,m])),d.meal)+select('state','Вес',{'порция':'Порция','сырой':'Сырой','готовый':'Готовый'},d.state))+
      grid(dec('grams','Съедено, г',d.grams)+dec('basis','КБЖУ на, г',d.basis??d.grams))+
      grid(N.macros.map(k=>dec(k,names[k],d[k])).join(''))+
      '<p class="fine">Для этикетки укажите 100 г во втором поле. Для общей калорийности оставьте обе массы одинаковыми.</p>'+
      field('source','Источник',d.source,'text','maxlength="100"')+check('approx','Примерная оценка / без весов',d.approx)+
      check('product','Сохранить продукт',d.product)+check('stock','Есть дома',d.stock)+dec('cost','Цена за базовую массу, ₽',d.cost)+
      (d.recipe?'<p>'+esc(d.recipe)+'</p>':'')+button('storeOnly4','Сохранить без записи в дневник')+(d.productId?button('forget4','Убрать из продуктов'):''),'foodSave4',sh.editing?'Сохранить':'Добавить',sh.editing?button('removeFood4','Удалить'):'');
  };
  SHEETS.recipe4=sh=>sheet('Своё блюдо',field('name','Название',sh.d.name,'text','maxlength="70"')+
    '<p class="fine">Введите граммы каждого ингредиента в исходном виде, включая масло и соусы. Пустое поле пропускается.</p>'+
    products().map(x=>dec('ing'+x.id,esc(x.name)+' · '+esc(x.state||'порция'),sh.d['ing'+x.id])).join('')+
    dec('yield','Готовое блюдо, г',sh.d.yield)+dec('cost','Стоимость всего блюда, ₽',sh.d.cost),'recipeSave4','Сохранить рецепт');
  SHEETS.quick4=sh=>sheet('Быстрая запись',field('text','Что добавить?',sh.d.text,'text','maxlength="150" placeholder="205 ккал или 150 г творога"')+
    '<p class="fine">Ещё варианты — «вес 80,7», «спал 7 ч 30 мин», «талия 81 см», «8500 шагов». Подходит диктовка с клавиатуры.</p>'+
    grid(['weigh','sleep','steps','energy','measure','photo'].map(k=>button('shortcut4',tasks[k],k)).join('')),'quickSave4','Записать');
  const put=x=>N.putFood(S.profile,date(),uid(),['trip','holiday','scales'].includes(rec().mode)?{...x,approx:true}:x);
  Object.assign(A,{
    recipe4:()=>products().length?open('recipe4'):toast('Сначала сохраните продукты с массой и КБЖУ'),
    recipeSave4:()=>{
      const a=[],cost=number('cost');
      for(const x of products()){
        const g=number('ing'+x.id); if(g==null) continue;
        if(!(g>0&&g<=50000)) return toast('Проверьте массу ингредиентов');
        a.push(N.portion(x,g));
      }
      const grams=number('yield'), name=val('name'), id=uid(), t=N.total(a);
      if(!name||!N.validate('food',t)||!(grams>0&&grams<=50000)||!(cost==null||cost>=0)) return toast('Проверьте ингредиенты, название, цену и выход');
      (S.profile.products4??={})[id]={id,name,grams,cost,...t,source:'Расчёт рецепта',state:'готовый',stock:true,approx:a.some(x=>x.approx),parts:a.map(x=>({name:x.name,grams:x.grams})),recipe:a.map(x=>x.name+' '+x.grams+' г').join(', '),at:Date.now()};
      save('Рецепт добавлен');
    },
    shortcut4:x=>{S.sheets.pop();task(x.dataset.v);},
    quickSave4:()=>{
      const a=N.parse(val('text'),S.profile,date()), k=a.key;
      if(a.error) return toast(a.error);
      if(k==='food'&&N.validate(k,a.item)) put(a.item);
      else if(k==='move') {try{N.move(S.profile,date(),'train',N.shift(date(),1));}catch(e){return toast(e.message);}}
      else if(k==='mode'||k==='skip_train'||k==='closed'&&N.foods(rec()).length) stamp(k,a.value);
      else if(N.validate(k,a.value)) {
        if(['w','waist'].includes(k)) {N.measure(S.profile,date(),k,a.value);stamp(k==='w'?'removed_body':'removed_meas',false);}
        else stamp(k,a.value);
      } else return toast('Проверьте запись и единицы');
      save('Записано');
    },
    recent4:x=>{const f=recent()[+x.dataset.v];if(f){put(f);save('Добавлено',false);}},
    product4:x=>{const f=S.profile.products4[x.dataset.v];foodOpen({...f,productId:f.id,product:false});},
    forget4:()=>{const id=top().d.productId;if(!id||!confirm('Убрать из продуктов? Дневник сохранится.'))return;
      S.profile.products4[id]={deleted:true,at:Date.now()};save('Продукт убран');},
    storeOnly4:()=>A.foodSave4(true),
    star4:x=>{const f=S.profile.products4[x.dataset.v];f.star=!f.star;f.at=Date.now();save('',false);},
    editFood4:x=>foodOpen(rec().food[x.dataset.v],true),
    removeFood4:()=>{N.putFood(S.profile,date(),top().d.id,{deleted:true});save('Запись удалена');},
    copyFood4:x=>{
      const a=N.foods(N.read(S.profile,N.shift(date(),-1)));
      if(!confirm('Добавить записи к выбранному дню?')) return;
      a.filter(f=>x.dataset.v==='all'||f.meal===a.at(-1)?.meal).forEach(put);save('Скопировано',false);
    },
    foodSave4:(only=false)=>{
      const sh=top(),grams=number('grams'),base=number('basis'),cost=number('cost');
      const x={name:val('name')||'Быстрая запись',grams:base,source:val('source')||'Вручную',state:val('state'),meal:val('meal'),approx:el('approx').checked,stock:el('stock').checked,cost,recipe:sh.d.recipe,parts:sh.d.parts};
      for(const k of N.macros)x[k]=number(k);
      if(!N.validate('food',x)||!(grams>0&&grams<=50000&&base>0&&base<=50000)||!(cost==null||cost>=0))return toast('Проверьте массу, ккал и состав');
      const item=N.portion(x,grams); if(!N.validate('food',item)) return toast('Проверьте размер порции');
      if(only===true||el('product').checked||x.stock&&!sh.d.id){
        const id=sh.d.productId||uid();
        (S.profile.products4??={})[id]={...x,star:!!sh.d.star,id,productId:id,at:Date.now()};
        item.productId=id; if(only===true)return save('Продукт сохранён');
      }
      N.putFood(S.profile,date(),sh.editing?sh.d.id:uid(),item);
      save('Записано · '+N.num(item.kcal)+' ккал');
    }
  });

  const guide={neck:'У основания шеи, без натяжения.',chest:'По линии груди, руки опущены.',waist:'Между нижним ребром и тазовой костью после спокойного выдоха.',belly:'На уровне пупка.',hips:'По самым выступающим точкам ягодиц.',arm:'Середина плеча, рука расслаблена.',fore:'В самом широком месте предплечья.',thigh:'Середина бедра, нога расслаблена.',calf:'В самом широком месте икры.'};
  SHEETS.measure4=sh=>{
    const [k,l]=N.measures[sh.i],last=S.profile.meas.filter(x=>x[k]&&N.entryDate(S.profile,x)<sh.date).sort((a,b)=>b.d-a.d)[0];
    return sheet('Замеры · '+(sh.i+1)+' / '+N.measures.length,dec(k,l+', см',sh.d[k])+'<p>'+guide[k.replace(/[LR]$/,'')]+'</p><p class="fine">Лента горизонтальна, не сдавливайте кожу. Прошлый замер '+N.num(last?.[k])+' см.</p>'+
      (sh.i?button('measureStep','Назад','-1'):'')+(sh.i+1<N.measures.length?button('measureStep','Далее / пропустить','1'):''),'measureDone4','Записать');
  };
  A.measureStep=x=>{const s=top();s.i+=+x.dataset.v;s.key=uid();render();};
  A.measureDone4=()=>{
    const sh=top(), vals=N.measures.map(([k])=>[k,String(sh.d[k]??'').trim()]).filter(([,v])=>v).map(([k,v])=>[k,Number(v.replace(',','.'))]);
    if(!vals.length||vals.some(([k,v])=>!N.validate(k,v))) return toast('Заполните хотя бы один замер от 10 до 300 см');
    for(const [k,v] of vals) N.measure(S.profile,sh.date,k,v);
    stamp('removed_meas',false,sh.date);save('Замеры сохранены');
  };
  function habits(h){
    const p=S.profile, d=now().day, a=N.habit(p,h,d);
    return `<details class="d4habit"><summary>${esc(h.name)} · ${a.rates.map(N.num).join(' / ')} %</summary>
      <p>За 7, 30 и 90 дней по текущему расписанию. Предыдущая неделя ${N.num(a.prev)}%. Серия ${a.run}, лучшая за 90 дней ${a.best}.</p>
      <div class="d4calendar">${N.range(d,30).map(k=>`<i title="${k}" class="${p.hlog[k]?.[h.id]!=null?'hit':a.history.includes(k)?'due':''}">${+k.slice(-2)}</i>`).join('')}</div>
      <p>${esc(a.tip)} ${a.usual?'Обычно около '+esc(a.usual):''} ${a.reason?'Чаще всего мешает '+esc(a.reason[0])+' ('+a.reason[1]+')':''}</p>
      ${button('habDetails4','Изменить',h.id)}</details>`;
  }
  const habitFields=d=>`<div class="d4form">${[['why','Зачем'],['target','Цель'],['anchor','После чего'],['minimum','Минимум'],['standard','Обычно'],['stretch','Расширенный вариант'],['time','Удобное время']].map(([k,l])=>field(k,l,d[k],k==='time'?'time':'text','maxlength="80"')).join('')}${check('silent','Без напоминаний',d.silent)}</div>`;
  SHEETS.habit4=sh=>{
    const h=sh.h;
    return sheet(esc(h.name),'<p>'+esc([h.why,h.anchor&&'После '+h.anchor,h.target].filter(Boolean).join(' · '))+'</p>'+
      select('level','Сегодня', {minimum:h.minimum||'Минимум',standard:h.standard||'Обычно',stretch:h.stretch||'Расширенный вариант'},sh.d.level),
      'tick4',S.profile.hlog[date()]?.[h.id]!=null?'Снять отметку':'Готово');
  };
  A.tick4=()=>{const h=top().h;stamp('level_'+h.id,val('level'));stamp('skip_h'+h.id,null);habToggle(h.id,new Date(date()+'T12:00').getTime());closeSheet();};
  A.habDetails4=x=>A.habEdit({dataset:{id:x.dataset.v}});
  function insights(){
    const p=S.profile,d=date(), rep=N.report(p,d,S.workouts), all=N.series(p,S.workouts);
    const f=S.period4||{from:N.shift(d,-29),to:d}, rows=all.filter(x=>x.day>=f.from&&x.day<=f.to);
    const metric=S.metric4||'w', pts=rows.filter(x=>Number.isFinite(x[metric])).map(x=>({x:new Date(x.day+'T12:00').getTime(),y:x[metric]}));
    const vals=pts.map(x=>x.y), trend=metric==='w'?pts.map((x,i)=>({x:x.x,y:N.mean(pts.slice(Math.max(0,i-6),i+1).filter(t=>x.x-t.x<7*DAY).map(t=>t.y))})):null;
    const plot=(id,points,label)=>chart('line',id,points,{h:176,endLabel:true,key:metric,fy:v=>N.num(v),fa:v=>N.num(v),aria:label,empty:'Нет записей за этот период'});
    return `<div class="daily4">${headHTML('Динамика','Прогресс')}
      <div class="d4links">${[7,14,30,90,0].map(n=>button('period4',n?n+' дн.':'Всё',n,'chip')).join('')}</div>
      ${grid(field('from','С',f.from,'date')+field('to','По',f.to,'date'))}${button('period4','Применить даты','custom','btn btn-block')}
      ${select('metric','Показатель',names,metric).replace('data-in="dailyDraft"','data-ch="metric4"')}
      <h3>${names[metric]} · среднее ${N.num(N.mean(vals))}</h3>${plot('diary4',pts,names[metric])}
      ${trend?.length?'<h3>Вес · скользящее среднее за 7 дней</h3>'+plot('trend4',trend,'Тренд'):''}
      <p class="fine">Среднее по имеющимся записям. На графике питания есть и открытые дни. В обзор входят только завершённые.</p>
      <h3>Обзор за неделю до ${d}</h3>${rep.lines.map(l=>'<p>'+esc(l)+'</p>').join('')}
      <div class="d4links">${button('nav','Замеры и фото','body','chip')}${button('nav','Силовые','progress','chip')}${button('csv4','CSV','','chip')}${button('nav','Сегодня','today','chip')}</div></div>`;
  }
  CHG.metric4=x=>{S.metric4=x.value;render();};
  A.period4=x=>{
    const k=x.dataset.v,d=date(), a=N.series(S.profile,S.workouts);
    const f=k==='custom'?{from:val('from'),to:val('to')}:{from:+k?N.shift(d,1-k):a[0]?.day||d,to:d};
    if(!N.validDate(f.from)||!N.validDate(f.to)||f.from>f.to) return toast('Проверьте даты');
    S.period4=f;render();
  };
  A.csv4=()=>{
    const rows=N.series(S.profile,S.workouts), keys=['day',...Object.keys(names)];
    const csv=[['Дата',...Object.values(names)],...rows.map(r=>keys.map(k=>k==='day'?r.day:Number.isFinite(r[k])?r[k]:''))].map(l=>l.join(';')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='podhod-diary.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  SHEETS.ask4=sh=>sheet('По моим данным',field('ask','Спросить без внешнего ИИ',sh.d.ask,'text','placeholder="Как прошла неделя?"')+
    grid(['Что сейчас?','Что съесть?','Мой вес','Тренироваться?','Сколько съел?','Привычки','Как прошла неделя?','Сравнить фото'].map(q=>button('ask4',q,q)).join(''))+
    (sh.answer?'<p class="d4hint">'+sh.answer+'</p>':''),'ask4','Ответить');
  A.ask4=x=>{
    const q=(x.dataset.v||val('ask')).toLowerCase(), p=S.profile,d=date();
    const text=/съесть|приготов|блюд/.test(q)?suggest():/съел|остат|питани/.test(q)?summary():
      /тренир|устал/.test(q)?N.recovery(rec()):/сейчас|делать|план/.test(q)?esc(list().find(x=>!x.done)?.label||'План выполнен'):
      /привы/.test(q)?p.habits.filter(h=>!h.ar&&!h.off).map(h=>({h,rate:N.habit(p,h,d).rates[0]})).sort((a,b)=>(a.rate??101)-(b.rate??101)).map(({h,rate})=>esc(h.name)+' · '+N.num(rate)+'%').join('<br>')||'Пока нет привычек':
      /фото|форм/.test(q)?button('shortcut4','Сравнить на устройстве','photo'):N.report(p,d,S.workouts).lines.map(esc).join('<br>');
    top().answer=text;render();
  };
  let last='';
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.closest?.('.d4form')&&['check4','quick4','measure4'].includes(top()?.type)){
      e.preventDefault(); if(top().type==='measure4'&&top().i<N.measures.length-1) A.measureStep({dataset:{v:'1'}});
      else $('#sheet-root .sheet-foot .btn-primary')?.click();
    }
  });
  function refresh(){
    if(!ready()||document.hidden||S.sheets.length||S.active||document.activeElement?.matches('input,select,textarea'))return;
    const k=now().day+now().time;
    if(last!==k&&['today','nutrition','insights'].includes(S.view)){last=k;render();}
  }
  setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);
  return {today,insights,nutrition,date,habits,habitFields};
})();
/* ================= events ================= */
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const fn = A[el.dataset.act]; if (fn) { e.preventDefault(); SFXN.n = 0; fn(el, e); if (!SFXN.n) sfx(el.dataset.act === 'nav' ? 'tab' : el.dataset.act === 'closeSheet' ? 'close' : el.getAttribute('role') === 'switch' ? 'toggle' : 'tap'); } });
// buttons without data-act, checkboxes and selects get the same soft sound (the data-act handler above already plays its own)
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('button,[role="button"],summary,input[type="checkbox"],input[type="radio"]');
  if (!el || el.disabled || el.closest('[data-act]') || performance.now() - SFXN.t < 80) return;
  sfx(el.getAttribute('role') === 'switch' || /^(checkbox|radio)$/.test(el.type || '') ? 'toggle' : 'tap');
});
document.addEventListener('change', e => { const el = e.target; if (el && el.tagName === 'SELECT' && performance.now() - SFXN.t > 80) sfx('tap'); });
document.addEventListener('input', e => { const el = e.target; if (el.dataset && el.dataset.in && IN[el.dataset.in]) IN[el.dataset.in](el, e); });
document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.ch && CHG[el.dataset.ch]) CHG[el.dataset.ch](el, e); });
document.addEventListener('focusin', e => {
  const el = e.target; if (!el.dataset || el.dataset.in !== 'set' || el.dataset.f !== 'w') return;
  const c = ctx(el); if (!c || c.ex.equip !== 'barbell') return;
  const pl = document.getElementById('pl-' + c.x.k); if (pl) pl.innerHTML = platesHTML(num(c.s.w) ?? ghost(c.w, c.x, c.si, c.ex.kind).w ?? 0, S.profile.bar);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('.gym-big')) { document.querySelector('.gym-big [data-gctrl="expand"]')?.click(); return; }
  if (e.key === 'Escape' && S.sheets.length) { closeSheet(); return; }
  const el = e.target;
  if (e.key === 'Enter' && el.dataset && el.dataset.in === 'set') {
    e.preventDefault();
    const c = ctx(el); if (!c) return; const fs = KINDS[c.ex.kind].f.map(f => f[0]);
    if (el.dataset.f === fs[0]) { const nx = document.getElementById(`s-${c.x.k}-${c.si}-${fs[1]}`); if (nx) nx.focus(); }
    else { el.blur(); if (!c.s.done) { const btn = el.closest('.set-row').querySelector('.set-check'); A.setDone(btn || el); } }
  }
  if (e.key === 'Enter' && el.id === 'b-w') { e.preventDefault(); A.bodyAdd(); }
  if (e.key === 'Enter' && el.id && el.id.startsWith('m-') && el.id !== 'm-date') { e.preventDefault(); A.measAdd(); }
  if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute && el.getAttribute('for') === 'ph-file') { e.preventDefault(); const f = $('#ph-file'); if (f) f.click(); }
  if (e.key === 'Enter' && el.id === 'w-title') { e.preventDefault(); el.blur(); }
  if (e.key === 'Enter' && el.id === 'wl-name') { e.preventDefault(); A.welcomeSave(); }
  if (e.key === 'Enter' && el.id === 'np-name') { e.preventDefault(); A.profCreate(); }
  if (e.key === 'Enter' && el.id === 'cp-name') { e.preventDefault(); el.blur(); }
  if (e.key === 'Enter' && el.id && el.id.startsWith('sup-')) { e.preventDefault(); el.blur(); }
  if (e.key === 'Enter' && !e.shiftKey && el.id === 'chat-in') { e.preventDefault(); A.chatSend(); }
});
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS.includes(v) && v !== S.view) { S.editing = null; S.view = v; S.sheets = []; render(); window.scrollTo(0, 0); } });
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawCharts(true); moveInd(); }, 150); });
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme); } catch (e) { /* old browser */ }

const h0 = location.hash.slice(1); if (VIEWS.includes(h0)) S.view = h0;
/* the sound engine wakes up on the very first touch, so the first sound later does not stutter the screen */
document.addEventListener('pointerdown', () => { try { if (sndCfg().on) unlockAudio(); } catch (e) { /* audio unavailable */ } }, { once:true, passive:true, capture:true });
boot();
})();
