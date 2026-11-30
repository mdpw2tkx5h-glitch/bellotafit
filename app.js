/* =========================================================
   BellotaFit · app de entrenamiento (primera versión funcional)
   Todo se guarda en este dispositivo (localStorage). Sin cuenta, sin servidor.
   ========================================================= */
'use strict';

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const wd = d => (d.getDay() + 6) % 7; // lunes = 0
const todayKey = () => dkey(new Date());
const fmtDate = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parseKey(k).toLocaleDateString('es-ES', o);
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmt = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const weekStart = k => dkey(addDays(parseKey(k), -wd(parseKey(k))));

const ICON = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  chart: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  food: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-2 2-2 6 0 8v10"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 21h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  moon: '<path d="M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  ul: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;

/* ---------- almacenamiento ---------- */
const KEY = 'bellotafit.v1';
let S = load();
let saveTimer = null;
function blank() {
  return {
    v: 1,
    profile: { name: '', adult: true, onboarded: false, unit: 'kg', showMeals: true, notify: false, effort: true, suggest: true, theme: 'dark' },
    routine: DAYS.map(() => ({ title: '', rest: false, exercises: [] })),
    overrides: {}, sessions: [], active: null, meals: [], supps: [], suppLog: {}, notified: {},
  };
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return Object.assign(blank(), d, { profile: Object.assign(blank().profile, d.profile) });
  } catch (e) { console.warn('No se pudieron leer los datos guardados', e); return null; }
}
function save() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('No se ha podido guardar. Revisa el espacio del navegador.'); }
}
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };

/* estado de la interfaz (no se guarda) */
const ui = { routineDay: wd(new Date()), mealDate: todayKey(), progEx: null, lastRoute: null };

/* ---------- datos de ejemplo ---------- */
const ex = (name, sets, reps, target = null) => ({ id: uid(), name, sets, reps, target });
function sampleRoutine() {
  return [
    { title: 'Pecho, tríceps y hombro', rest: false, exercises: [ex('Press de banca', 4, 8, 60), ex('Press militar', 3, 10, 30), ex('Aperturas con mancuernas', 3, 12, 12), ex('Fondos en paralelas', 3, 10), ex('Extensión de tríceps en polea', 3, 12, 20)] },
    { title: 'Espalda y bíceps', rest: false, exercises: [ex('Dominadas', 4, 6), ex('Remo con barra', 4, 10, 50), ex('Jalón al pecho', 3, 12, 45), ex('Curl con barra', 3, 10, 25)] },
    { title: 'Descanso', rest: true, exercises: [] },
    { title: 'Pierna', rest: false, exercises: [ex('Sentadilla', 4, 8, 70), ex('Peso muerto rumano', 3, 10, 60), ex('Prensa de piernas', 3, 12, 120), ex('Elevación de gemelos', 4, 15, 40)] },
    { title: 'Cuerpo completo', rest: false, exercises: [ex('Press inclinado con mancuernas', 3, 10, 22), ex('Remo con mancuerna', 3, 10, 24), ex('Zancadas', 3, 12, 14), ex('Elevaciones laterales', 3, 15, 8)] },
    { title: 'Descanso', rest: true, exercises: [] },
    { title: 'Descanso', rest: true, exercises: [] },
  ];
}
function seed(adult) {
  S.routine = sampleRoutine();
  const today = new Date();
  const monday = addDays(today, -wd(today));
  const skip = new Set(['4-4', '2-1']); // algunas sesiones saltadas: es normal
  for (let w = 6; w >= 0; w--) {
    [0, 1, 3, 4].forEach(di => {
      if (skip.has(`${w}-${di}`)) return;
      const date = addDays(monday, -7 * w + di);
      if (dkey(date) >= todayKey()) return;
      const day = S.routine[di];
      const exercises = day.exercises.map(e => {
        const step = e.target >= 40 ? 2.5 : 1;
        const special = e.name === 'Press de banca';
        let wgt = e.target == null ? '' : Math.max(0, e.target - step * Math.floor(Math.max(0, w - 1) / 2));
        if (special && w <= 3 && e.target) wgt = e.target;
        const sets = Array.from({ length: e.sets }, (_, i) => {
          let r = e.reps;
          if (!special && i === e.sets - 1 && (w + di) % 2 === 0) r = e.reps - 1;
          if (e.target == null) r = Math.max(3, e.reps - (i > 1 ? 1 : 0) - (w > 3 ? 1 : 0));
          const eff = special && w <= 3 ? 5 + (i % 2) : 6 + ((i + w) % 3);
          return { w: wgt === '' ? '' : String(wgt), r: String(r), e: eff, done: true };
        });
        return { name: e.name, cfg: { sets: e.sets, reps: e.reps, target: e.target }, sets };
      });
      const start = new Date(date); start.setHours(18, 30, 0, 0);
      S.sessions.push({ id: uid(), date: dkey(date), title: day.title, src: di, start: +start, end: +start + 55 * 60000, exercises, sample: true });
    });
  }
  const y = dkey(addDays(today, -1)), t = todayKey();
  [[t, '08:30', 'Avena con leche y plátano', '1 bol'], [t, '11:00', 'Café con leche', '1 taza'],
   [y, '08:15', 'Tostadas con aceite y tomate', '2 tostadas'], [y, '14:30', 'Lentejas', '1 plato'],
   [y, '17:45', 'Yogur con nueces', '1 yogur y un puñado'], [y, '21:15', 'Tortilla de patatas y ensalada', '1 ración']]
    .forEach(([date, time, text, qty]) => { const est = estimate(text, qty); S.meals.push({ id: uid(), date, time, text, qty, kcal: est ? est.kcal : null, manual: false, sample: true }); });
  if (adult) {
    S.supps.push({ id: uid(), name: 'Vitamina D (ejemplo)', time: '09:00', days: [0, 1, 2, 3, 4, 5, 6], note: 'Ejemplo: edítalo o bórralo', on: true, sample: true });
    S.supps.push({ id: uid(), name: 'Magnesio (ejemplo)', time: '22:00', days: [0, 1, 2, 3, 4], note: '', on: false, sample: true });
  }
}

/* ---------- estimación orientativa de calorías ----------
   kcal por 100 g y ración típica en g. Valores aproximados de referencia general. */
const FOODS = [
  [['tortilla de patatas', 'tortilla de patata', 'tortilla espanola'], 190, 150],
  [['cafe con leche', 'cortado', 'capuchino'], 40, 200],
  [['arroz con leche'], 120, 150], [['pan con tomate'], 220, 100],
  [['patatas fritas', 'patata frita'], 312, 120],
  [['batido de proteina', 'batido de proteinas', 'proteina en polvo'], 380, 30],
  [['aceite de oliva', 'aceite'], 884, 10], [['copos de avena', 'avena'], 389, 50],
  [['frutos secos', 'nueces', 'almendras', 'cacahuetes', 'anacardos', 'pistachos'], 600, 30],
  [['crema de verduras', 'sopa', 'caldo'], 45, 300], [['gazpacho', 'salmorejo'], 60, 250],
  [['cafe', 'te', 'infusion'], 2, 200],
  [['huevo', 'huevos', 'huevo frito', 'huevos revueltos'], 155, 60],
  [['arroz', 'paella', 'risotto'], 140, 220],
  [['pasta', 'macarrones', 'espaguetis', 'fideos', 'tallarines', 'lasana'], 158, 220],
  [['pan', 'tostada', 'tostadas', 'panecillo'], 265, 35],
  [['bocadillo', 'sandwich', 'bocata', 'mollete'], 250, 180],
  [['pollo', 'pechuga'], 165, 150], [['pavo'], 135, 120], [['ternera', 'filete', 'carne'], 230, 150], [['cerdo', 'lomo'], 242, 150],
  [['salmon'], 208, 150], [['atun'], 130, 80], [['merluza', 'pescado', 'bacalao', 'dorada', 'lubina'], 95, 150],
  [['gambas', 'langostinos', 'marisco'], 99, 120],
  [['lentejas'], 116, 250], [['garbanzos'], 164, 250], [['alubias', 'judias', 'frijoles'], 127, 250],
  [['patata', 'patatas', 'pure', 'boniato'], 80, 200],
  [['ensalada'], 25, 200], [['tomate'], 18, 120], [['lechuga'], 15, 80], [['brocoli'], 34, 150], [['zanahoria'], 41, 80],
  [['verdura', 'verduras', 'menestra', 'pisto'], 40, 200],
  [['platano', 'banana'], 89, 120], [['manzana', 'pera'], 52, 180], [['naranja', 'mandarina'], 47, 150], [['fresas', 'fresa'], 32, 150],
  [['uvas'], 69, 120], [['fruta'], 50, 150], [['aguacate'], 160, 100],
  [['yogur', 'yogurt', 'kefir'], 61, 125], [['leche', 'bebida vegetal'], 50, 250], [['queso'], 350, 40], [['cereales', 'granola', 'muesli'], 390, 40],
  [['mantequilla', 'margarina'], 717, 10], [['chocolate', 'bombon'], 545, 20], [['galletas', 'galleta'], 480, 30],
  [['bolleria', 'croissant', 'cruasan', 'magdalena', 'magdalenas', 'donut', 'bizcocho'], 420, 60],
  [['pizza'], 266, 300], [['hamburguesa'], 250, 220], [['kebab', 'burrito', 'wrap', 'fajita', 'fajitas'], 215, 280],
  [['zumo'], 45, 250], [['refresco', 'cola'], 42, 330], [['cerveza'], 43, 330], [['vino'], 83, 150], [['batido'], 70, 300],
  [['hummus'], 166, 50], [['jamon', 'embutido', 'chorizo', 'salchichon', 'fiambre'], 280, 40], [['miel', 'mermelada'], 290, 20],
  [['tortilla'], 155, 120], [['cocido', 'estofado', 'guiso'], 130, 350], [['croquetas', 'croqueta'], 230, 30],
  [['empanada', 'empanadilla'], 300, 120], [['helado'], 207, 100], [['tofu'], 76, 120], [['quinoa', 'cuscus'], 120, 180],
];
const FOOD_LIST = FOODS.flatMap(([keys, k, p]) => keys.map(key => ({ key: norm(key).replace(/ /g, '_'), label: key, k, p })))
  .sort((a, b) => b.key.length - a.key.length);
FOOD_LIST.forEach(f => { f.re = new RegExp('(^|[^a-z_])' + f.key + '(s|es)?(?![a-z_])'); });
const MULTI = FOOD_LIST.filter(f => f.key.includes('_'));
const NUMW = { un: 1, una: 1, uno: 1, medio: 0.5, media: 0.5, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };

function parseQty(str) {
  const s = norm(str);
  if (!s) return null;
  let m = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilos?|g|gr|grs|gramos?|ml|cl|l|litros?)(?![a-z])/);
  if (m) {
    let n = parseFloat(m[1].replace(',', '.')); const u = m[2];
    if (u.startsWith('k') || u === 'l' || u.startsWith('litro')) n *= 1000; else if (u === 'cl') n *= 10;
    return { grams: n };
  }
  let mult = null;
  m = s.match(/(\d+(?:[.,]\d+)?)/);
  if (m) mult = parseFloat(m[1].replace(',', '.'));
  else for (const w in NUMW) if (new RegExp('(^|[^a-z])' + w + '(?![a-z])').test(s)) { mult = NUMW[w]; break; }
  if (/cucharad/.test(s)) return { spoons: mult || 1 };
  if (/punad/.test(s)) return { grams: (mult || 1) * 30 };
  if (/grande|abundante|doble/.test(s)) mult = (mult || 1) * 1.4;
  if (/pequen|poco|poca/.test(s)) mult = (mult || 1) * 0.7;
  return mult != null ? { mult } : null;
}
function estimate(text, qty) {
  let s = norm(text);
  if (!s) return null;
  for (const f of MULTI) s = s.split(f.key.replace(/_/g, ' ')).join(f.key);
  const segs = s.split(/,|;|\+|(?:^|\s)y(?=\s|$)|(?:^|\s)con(?=\s|$)|(?:^|\s)mas(?=\s|$)/).map(x => (x || '').trim()).filter(Boolean);
  const items = [];
  segs.forEach(seg => {
    let rest = ' ' + seg + ' ';
    for (const f of FOOD_LIST) {
      if (f.re.test(rest)) { items.push({ f, q: parseQty(seg.replace(/_/g, ' ')) }); rest = rest.replace(f.re, '$1 '); }
    }
  });
  if (!items.length) return null;
  const gq = parseQty(qty);
  if (gq) {
    const free = items.filter(i => !i.q);
    if (free.length === 1) free[0].q = gq;
    else if (gq.mult) free.forEach(i => { i.q = { mult: gq.mult }; });
    else if (gq.grams) free.forEach(i => { i.q = { grams: gq.grams / free.length }; });
  }
  let total = 0;
  items.forEach(({ f, q }) => {
    if (q && q.grams) total += f.k * q.grams / 100;
    else if (q && q.spoons) total += f.k * 12 * q.spoons / 100;
    else total += f.k * f.p / 100 * (q && q.mult ? q.mult : 1);
  });
  return { kcal: Math.max(5, Math.round(total / 10) * 10), foods: [...new Set(items.map(i => i.f.label))] };
}

/* ---------- lógica de entrenamiento ---------- */
function dayPlan(d) {
  if (!d || d.rest || !d.exercises.length) return { rest: true, title: d && d.rest ? 'Descanso' : 'Día libre', exercises: [] };
  return { rest: false, title: d.title || 'Entrenamiento', exercises: d.exercises };
}
function planFor(k) {
  const o = S.overrides[k];
  const w = wd(parseKey(k));
  if (o && o.rest) return { rest: true, title: 'Descanso', exercises: [], src: w, override: o };
  if (o && o.from != null) return Object.assign(dayPlan(S.routine[o.from]), { src: o.from, override: o });
  return Object.assign(dayPlan(S.routine[w]), { src: w });
}
const sessionsOn = k => S.sessions.filter(s => s.date === k);
function exHistory(name) {
  const n = norm(name);
  return S.sessions
    .filter(s => s.exercises.some(e => norm(e.name) === n))
    .sort((a, b) => a.date.localeCompare(b.date) || a.end - b.end)
    .map(s => { const e = s.exercises.find(e => norm(e.name) === n); return { date: s.date, id: s.id, sets: e.sets.filter(x => x.done), cfg: e.cfg }; })
    .filter(h => h.sets.length);
}
const topW = sets => Math.max(0, ...sets.map(s => num(s.w) || 0));
const totReps = sets => sets.reduce((a, s) => a + (num(s.r) || 0), 0);
const avgE = sets => { const v = sets.map(s => s.e).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const stepFor = w => (w >= 40 ? 2.5 : w >= 10 ? 1 : 0.5);

/* Sugerencia: últimas 3 sesiones con el mismo peso, objetivo cumplido y esfuerzo medio ≤ 6. Nunca se aplica sola. */
function suggestion(name, cfg) {
  if (!S.profile.suggest || !cfg || !cfg.reps) return null;
  const h = exHistory(name).slice(-3);
  if (h.length < 3) return null;
  const w = topW(h[2].sets);
  if (!w) return null;
  const sets = cfg.sets || 1;
  const ok = h.every(x => x.sets.length >= sets && x.sets.every(s => (num(s.r) || 0) >= cfg.reps) &&
    Math.abs(topW(x.sets) - w) < 0.01 && avgE(x.sets) != null && avgE(x.sets) <= 6);
  if (!ok) return null;
  const st = stepFor(w);
  return { from: w, up: w + st, down: Math.max(0, w - st) };
}
function lastFor(name) { const h = exHistory(name); return h.length ? h[h.length - 1] : null; }
const setsSummary = sets => sets.map(s => (num(s.w) ? `${fmt(num(s.w))}×${s.r || '–'}` : `${s.r || '–'} reps`)).join(' · ');

function startSession(src, free = false) {
  if (S.active) { location.hash = 'entreno'; return; }
  const d = free ? null : S.routine[src];
  S.active = {
    id: uid(), date: todayKey(), title: free ? 'Sesión libre' : (d.title || DAYS[src]), src: free ? null : src, start: Date.now(),
    exercises: free ? [] : d.exercises.map(e => ({ name: e.name, cfg: { sets: e.sets, reps: e.reps, target: e.target }, sets: Array.from({ length: e.sets || 3 }, () => ({ w: '', r: '', e: null, done: false })) })),
  };
  save();
  location.hash = 'entreno';
  render();
  toast('¡A por ello! Ve marcando cada serie al terminarla.');
}
function phW(e, si) {
  const last = lastFor(e.name);
  if (last) { const s = last.sets[si] || last.sets[last.sets.length - 1]; if (s && s.w !== '') return s.w; }
  return e.cfg.target != null ? String(e.cfg.target) : '';
}
const phR = e => (e.cfg.reps ? String(e.cfg.reps) : '');

/* ---------- gráficos SVG ---------- */
function lineChart(pts, { unit = '', color = '#C8FF3D', label = '' } = {}) {
  if (pts.length < 2) return `<div class="empty-chart">Con dos sesiones o más verás aquí la evolución.</div>`;
  const W = 340, H = 170, P = { l: 34, r: 12, t: 16, b: 26 };
  const ys = pts.map(p => p.y);
  let min = Math.min(...ys), max = Math.max(...ys);
  if (min === max) { min -= 1; max += 1; }
  const pd = (max - min) * 0.18; min = Math.max(0, min - pd); max += pd;
  const x = i => P.l + (W - P.l - P.r) * (i / (pts.length - 1));
  const y = v => P.t + (H - P.t - P.b) * (1 - (v - min) / (max - min));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
  const area = `${line}L${x(pts.length - 1).toFixed(1)},${H - P.b}L${P.l},${H - P.b}Z`;
  const gid = 'g' + uid();
  const ticks = [min, (min + max) / 2, max];
  const xl = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map(t => `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text x="${P.l - 6}" y="${(y(t) + 3).toFixed(1)}" text-anchor="end">${fmt(max - min >= 6 ? Math.round(t) : t)}</text>`).join('')}
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="${i === pts.length - 1 ? 5.5 : 3.5}" fill="${i === pts.length - 1 ? color : 'var(--surface)'}" stroke="${color}" stroke-width="2"><title>${esc(fmtDate(p.x, { day: 'numeric', month: 'short' }))}: ${fmt(p.y)} ${unit}</title></circle>`).join('')}
    ${xl.map(i => `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}">${esc(fmtDate(pts[i].x, { day: 'numeric', month: 'short' }))}</text>`).join('')}
  </svg>`;
}
function barChart(bars, { color = '#8B7CFF', label = '' } = {}) {
  const W = 340, H = 150, P = { l: 10, r: 10, t: 18, b: 24 };
  const max = Math.max(1, ...bars.map(b => b.y));
  const bw = (W - P.l - P.r) / bars.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    ${bars.map((b, i) => {
      const h = (H - P.t - P.b) * (b.y / max), x = P.l + i * bw + 5, y = H - P.b - h;
      return `<rect x="${x.toFixed(1)}" y="${(b.y ? y : H - P.b - 3).toFixed(1)}" width="${(bw - 10).toFixed(1)}" height="${(b.y ? h : 3).toFixed(1)}" rx="7" fill="${i === bars.length - 1 ? color : 'color-mix(in srgb, ' + color + ' 45%, transparent)'}"><title>${esc(b.label)}: ${b.y}</title></rect>
      ${b.y ? `<text x="${(x + (bw - 10) / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" style="fill:var(--text);font-weight:700">${b.y}</text>` : ''}
      <text x="${(x + (bw - 10) / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle">${esc(b.short)}</text>`;
    }).join('')}
  </svg>`;
}
const EFFORT_COLORS = ['#3DDC97', '#5BE08A', '#8BE46F', '#B8E85A', '#DDE84A', '#FFD23D', '#FFB23D', '#FF8F45', '#FF6A4D', '#FF4D6A'];

/* ---------- navegación ---------- */
const NAV = [
  { id: 'inicio', label: 'Inicio', icon: 'home' },
  { id: 'rutinas', label: 'Rutinas', icon: 'cal' },
  { id: 'entreno', label: 'Entreno', icon: 'bolt' },
  { id: 'progreso', label: 'Progreso', icon: 'chart' },
  { id: 'comidas', label: 'Comidas', icon: 'food', meals: true },
  { id: 'recordatorios', label: 'Recordatorios', icon: 'bell' },
  { id: 'perfil', label: 'Perfil y ajustes', icon: 'user' },
];
const route = () => (location.hash.slice(1) || 'inicio').split('?')[0];
function renderNav(r) {
  const cur = id => (id === r ? ' aria-current="page"' : '');
  const items = NAV.filter(n => !n.meals || S.profile.showMeals);
  $('#sideNav').innerHTML = items.map(n => `<a href="#${n.id}"${cur(n.id)}>${ic(n.icon)}${n.label}${n.id === 'entreno' && S.active ? '<span class="badge">en curso</span>' : ''}</a>`).join('');
  const bottomIds = ['inicio', 'rutinas', 'entreno', 'progreso', S.profile.showMeals ? 'comidas' : 'recordatorios'];
  $('#bottomNav').innerHTML = bottomIds.map(id => {
    const n = NAV.find(x => x.id === id);
    if (id === 'entreno') return `<a href="#entreno" class="center ${S.active ? 'live' : ''}"${cur(id)}><span class="bubble">${ic(S.active ? 'play' : 'bolt')}</span><span>${S.active ? 'En curso' : 'Entreno'}</span></a>`;
    return `<a href="#${id}"${cur(id)}>${ic(n.icon)}<span>${id === 'recordatorios' ? 'Avisos' : n.label}</span></a>`;
  }).join('');
  const due = dueToday().filter(x => !x.taken).length;
  $('#topActions').innerHTML = `<a class="round" href="#recordatorios" aria-label="Recordatorios"${cur('recordatorios')}>${ic('bell', 's')}${due ? '<span class="pip"></span>' : ''}</a><a class="round" href="#perfil" aria-label="Perfil y ajustes"${cur('perfil')}>${ic('user', 's')}</a>`;
}

const ROUTES = { inicio: renderHome, rutinas: renderRoutines, entreno: renderWorkout, progreso: renderProgress, comidas: renderMeals, recordatorios: renderReminders, perfil: renderProfile };
function render() {
  document.documentElement.dataset.theme = S && S.profile.theme === 'light' ? 'light' : 'dark';
  if (!S || !S.profile.onboarded) { document.body.classList.add('onb'); $('#view').innerHTML = renderOnboarding(); return; }
  document.body.classList.remove('onb');
  let r = route();
  if (!ROUTES[r]) r = 'inicio';
  $('#view').innerHTML = ROUTES[r]();
  renderNav(r);
  if (ui.lastRoute !== r) { window.scrollTo(0, 0); ui.lastRoute = r; }
  const t = NAV.find(n => n.id === r);
  document.title = `${t ? t.label + ' · ' : ''}BellotaFit`;
}
window.addEventListener('hashchange', render);

/* ---------- onboarding ---------- */
function renderOnboarding() {
  return `<section class="onb">
    <div class="onb-hero">
      <div class="logo"><svg class="logo-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 11c0 5 2.9 8.9 6.4 9.6 3.5-.7 6.4-4.6 6.4-9.6z" fill="#C8FF3D"/><path d="M3.8 11.2C3.8 7 7.4 4.6 12 4.6s8.2 2.4 8.2 6.6z" fill="currentColor"/><path d="M12 4.8l1.6-2.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>bellotafit</div>
      <h1>Entrena a tu ritmo.</h1>
      <p>Organiza tu semana, apunta tus series y mira cómo avanzas. Gratis, sin anuncios y sin crear cuenta.</p>
    </div>
    <form data-form="onb" class="card stack">
      <label class="field"><span>¿Cómo quieres que te saludemos? (opcional)</span><input name="name" maxlength="30" autocomplete="given-name" placeholder="Tu nombre o apodo"></label>
      <fieldset>
        <legend>Tu edad</legend>
        <div class="choice">
          <label><input type="radio" name="adult" value="1" required><span>Tengo 18 o más</span></label>
          <label><input type="radio" name="adult" value="0" required><span>Tengo menos de 18</span></label>
        </div>
      </fieldset>
      <p class="disc">${ic('info')}<span>Solo lo usamos para adaptar los avisos de comidas y suplementos. No pedimos fecha de nacimiento, peso ni datos de salud.</span></p>
      <div class="set-row"><div class="txt"><b>Registro de comidas</b><small>Opcional. Puedes ocultarlo cuando quieras.</small></div><label class="switch"><input type="checkbox" name="meals" checked><span></span></label></div>
      <div class="set-row"><div class="txt"><b>Cargar ejemplos</b><small>Una rutina y un historial de muestra para ver cómo funciona. Se borran con un toque.</small></div><label class="switch"><input type="checkbox" name="samples" checked><span></span></label></div>
      <div class="note">${ic('shield')}<span><b>Tus datos son tuyos.</b> Se guardan solo en este dispositivo, no se envían a ningún servidor y puedes exportarlos o borrarlos desde Perfil.</span></div>
      <button class="btn primary big block" type="submit">Empezar ${ic('right')}</button>
    </form>
  </section>`;
}

/* ---------- INICIO ---------- */
function greeting() { const h = new Date().getHours(); return h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; }
function weekStrip(selectAct) {
  const today = new Date(), monday = addDays(today, -wd(today));
  return `<div class="week">${DAYS.map((_, i) => {
    const d = addDays(monday, i), k = dkey(d), p = planFor(k), done = sessionsOn(k).length;
    const cls = done ? 'done' : p.rest ? 'rest' : 'plan';
    const sel = selectAct && ui.routineDay === i ? ' sel' : '';
    const title = `${DAYS[i]}: ${done ? 'entreno hecho' : p.rest ? 'descanso' : esc(p.title)}`;
    return selectAct
      ? `<button class="wday ${cls}${k === todayKey() ? ' today' : ''}${sel}" data-act="r-day" data-i="${i}" title="${title}" aria-label="${title}">${DS[i]}<b>${d.getDate()}</b><i></i></button>`
      : `<a class="wday ${cls}${k === todayKey() ? ' today' : ''}" href="#rutinas" data-act="r-day-go" data-i="${i}" title="${title}" aria-label="${title}">${DS[i]}<b>${d.getDate()}</b><i></i></a>`;
  }).join('')}</div>
  <div class="legend"><span><i style="background:var(--lime)"></i>Hecho</span><span><i style="border:2px solid var(--violet)"></i>Planificado</span><span><i style="border:2px dashed var(--muted)"></i>Descanso</span></div>`;
}
function renderHome() {
  const k = todayKey(), p = planFor(k), done = sessionsOn(k);
  const name = S.profile.name ? `, ${esc(S.profile.name)}` : '';
  let hero;
  if (S.active) {
    const a = S.active, tot = a.exercises.reduce((n, e) => n + e.sets.length, 0), dn = a.exercises.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
    hero = `<div class="hero"><span class="tag">Sesión en curso</span><h1>${esc(a.title)}</h1><p class="meta">${dn} de ${tot} series hechas</p>
      <div class="ex-pills">${a.exercises.slice(0, 6).map(e => `<span>${esc(e.name)}</span>`).join('')}</div>
      <div class="actions"><a class="btn white big" href="#entreno">${ic('play')}Continuar</a></div></div>`;
  } else if (done.length) {
    const sets = done.reduce((n, s) => n + s.exercises.reduce((m, e) => m + e.sets.length, 0), 0);
    hero = `<div class="hero done"><span class="tag">Hoy</span><h1>¡Sesión completada!</h1><p class="meta">${esc(done[0].title)} · ${sets} series registradas</p>
      <div class="ex-pills">${done[0].exercises.slice(0, 6).map(e => `<span>${esc(e.name)}</span>`).join('')}</div>
      <div class="actions"><a class="btn white" href="#progreso">${ic('chart')}Ver progreso</a><button class="btn dark" data-act="start-pick">Otra sesión</button></div></div>`;
  } else if (p.rest) {
    hero = `<div class="hero rest"><span class="tag">Hoy · ${esc(DAYS[wd(new Date())])}</span><h1>Hoy toca descansar</h1>
      <p class="meta">Recuperar también es parte del entrenamiento. Si te apetece moverte, puedes hacer una sesión igualmente.</p>
      <div class="actions" style="margin-top:18px"><button class="btn white" data-act="start-pick">${ic('bolt')}Entrenar igualmente</button><button class="btn dark" data-act="change-day" data-k="${k}">${ic('swap')}Cambiar día</button></div></div>`;
  } else {
    const n = p.exercises.length, sets = p.exercises.reduce((a, e) => a + (+e.sets || 0), 0);
    hero = `<div class="hero"><span class="tag">Hoy · ${esc(DAYS[wd(new Date())])}${p.override ? ' · cambiado' : ''}</span><h1>${esc(p.title)}</h1>
      <p class="meta">${n} ejercicios · ${sets} series · ≈ ${Math.max(20, Math.round(sets * 2.6 / 5) * 5)} min</p>
      <div class="ex-pills">${p.exercises.map(e => `<span>${esc(e.name)} · ${e.sets}×${e.reps}</span>`).join('')}</div>
      <div class="actions"><button class="btn white big" data-act="start" data-src="${p.src}">${ic('play')}Empezar sesión</button><button class="btn dark big" data-act="change-day" data-k="${k}">${ic('swap')}Cambiar</button></div></div>`;
  }
  // sugerencias para hoy
  const sug = !p.rest && !S.active && !done.length ? p.exercises.map(e => ({ e, s: suggestion(e.name, e) })).filter(x => x.s) : [];
  const monday = dkey(addDays(new Date(), -wd(new Date())));
  const weekSessions = S.sessions.filter(s => s.date >= monday).length;
  const planned = DAYS.filter((_, i) => !planFor(dkey(addDays(parseKey(monday), i))).rest).length;
  const monthStart = k.slice(0, 8) + '01';
  const monthSets = S.sessions.filter(s => s.date >= monthStart).reduce((n, s) => n + s.exercises.reduce((m, e) => m + e.sets.length, 0), 0);
  const kcal = S.meals.filter(m => m.date === k && m.kcal).reduce((a, m) => a + m.kcal, 0);
  const mealsToday = S.meals.filter(m => m.date === k).length;
  const next = nextReminder();
  return `
  <div class="hello"><h1>${greeting()}${name}</h1><p>${esc(fmtDate(k))}</p></div>
  ${hero}
  ${sug.length ? `<div class="section"><div class="sugg">${ic('chart')}<div><p><b>Idea opcional:</b> en <b>${esc(sug[0].e.name)}</b> has completado el objetivo en tus últimas 3 sesiones con poco esfuerzo. Si te apetece, podrías probar <b>${fmt(sug[0].s.up)} ${S.profile.unit}</b>. Tú decides: también puedes mantener o bajar el peso.</p></div></div></div>` : ''}
  <div class="section"><h2>Tu semana</h2>${weekStrip(false)}</div>
  <div class="section"><h2>Resumen</h2>
    <div class="grid2 grid4">
      <a class="tile c-lime" href="#progreso"><span class="k">Esta semana</span><span class="v">${weekSessions}<small> / ${planned}</small></span><span class="s">sesiones hechas / planificadas</span></a>
      <a class="tile c-violet" href="#progreso"><span class="k">Este mes</span><span class="v">${monthSets}</span><span class="s">series registradas</span></a>
      ${S.profile.showMeals ? `<a class="tile c-coral" href="#comidas"><span class="k">Comidas de hoy</span><span class="v">${mealsToday}</span><span class="s">${kcal ? `≈ ${kcal.toLocaleString('es-ES')} kcal (orientativo)` : 'sin registros aún'}</span></a>` : ''}
      <a class="tile c-cyan" href="#recordatorios"><span class="k">Próximo recordatorio</span><span class="v" style="font-size:24px">${next ? esc(next.time) : '—'}</span><span class="s">${next ? esc(next.name) + (next.day ? ' · ' + next.day : '') : 'Nada programado'}</span></a>
    </div>
  </div>
  <p class="disc section">${ic('heart')}<span>Descansar, cambiar de plan o saltarte un día es normal. BellotaFit está para ayudarte, no para juzgarte.</span></p>`;
}

/* ---------- RUTINAS ---------- */
function renderRoutines() {
  const i = ui.routineDay, d = S.routine[i];
  const today = new Date(), monday = addDays(today, -wd(today));
  const ovs = Object.keys(S.overrides).filter(k => k >= todayKey()).sort();
  return `
  <div class="page-head"><div><div class="eyebrow">Rutinas</div><h1>Tu semana tipo</h1></div>
    <button class="btn small" data-act="change-day" data-k="${todayKey()}">${ic('swap', 's')}Cambiar hoy</button></div>
  <div class="days" role="tablist" aria-label="Días de la semana">${S.routine.map((r, j) => {
    const dt = addDays(monday, j);
    return `<button class="day ${r.rest ? 'is-rest' : ''} ${j === i ? 'sel' : ''} ${j === wd(today) ? 'today' : ''}" role="tab" aria-selected="${j === i}" data-act="r-day" data-i="${j}">
      <span class="dn">${DAYS[j].slice(0, 3)} ${dt.getDate()}${j === wd(today) ? ' · hoy' : ''}</span>
      <span class="dt">${r.rest ? '😴 Descanso' : esc(r.title || 'Sin título')}</span>
      <span class="dc">${r.rest ? 'Recuperación' : r.exercises.length ? `${r.exercises.length} ejercicios` : 'Vacío'}</span></button>`;
  }).join('')}</div>

  <div class="section card stack">
    <div class="row wrap">
      <h2 style="flex:1">${DAYS[i]}</h2>
      <div class="row"><span class="muted" style="font-size:14px;font-weight:600">Descanso</span><label class="switch"><input type="checkbox" data-rrest="${i}" ${d.rest ? 'checked' : ''} aria-label="Marcar ${DAYS[i]} como descanso"><span></span></label></div>
    </div>
    ${d.rest ? `<div class="empty">${ic('moon')}<h3>Día de descanso</h3><p>Desactiva el interruptor si quieres programar ejercicios este día.</p></div>` : `
    <label class="field"><span>Nombre del entreno</span><input data-rtitle="${i}" value="${esc(d.title)}" maxlength="40" placeholder="Ej.: Pecho, tríceps y hombro"></label>
    ${d.exercises.length ? `<div class="ex-list">${d.exercises.map((e, j) => `
      <div class="ex-item"><span class="num">${j + 1}</span>
        <div class="txt"><b>${esc(e.name)}</b><small class="muted">${e.sets} series × ${e.reps} reps${e.target != null ? ` · objetivo ${fmt(e.target)} ${S.profile.unit}` : ''}</small></div>
        <div class="tools">
          <button class="icon-btn" data-act="r-ex-move" data-i="${i}" data-j="${j}" data-dir="-1" ${j === 0 ? 'disabled' : ''} aria-label="Subir ${esc(e.name)}">${ic('up', 's')}</button>
          <button class="icon-btn" data-act="r-ex-move" data-i="${i}" data-j="${j}" data-dir="1" ${j === d.exercises.length - 1 ? 'disabled' : ''} aria-label="Bajar ${esc(e.name)}">${ic('down', 's')}</button>
          <button class="icon-btn" data-act="r-ex-edit" data-i="${i}" data-j="${j}" aria-label="Editar ${esc(e.name)}">${ic('edit', 's')}</button>
          <button class="icon-btn" data-act="r-ex-del" data-i="${i}" data-j="${j}" aria-label="Eliminar ${esc(e.name)}">${ic('trash', 's')}</button>
        </div></div>`).join('')}</div>` : `<div class="empty">${ic('flag')}<h3>Sin ejercicios todavía</h3><p>Añade el primero para este día.</p></div>`}
    <div class="row wrap">
      <button class="btn primary" data-act="r-ex-edit" data-i="${i}" data-j="-1">${ic('plus', 's')}Añadir ejercicio</button>
      ${d.exercises.length ? `<button class="btn" data-act="r-copy" data-i="${i}">Copiar a otro día</button>` : ''}
    </div>`}
  </div>

  <div class="section"><h2>Cambios de esta semana y próximas</h2>
    <div class="card tight">${ovs.length ? ovs.map(k => {
      const o = S.overrides[k];
      return `<div class="ovr">${ic('swap', 's')}<span style="flex:1"><b class="cap" style="display:inline-block">${esc(fmtDate(k, { weekday: 'long', day: 'numeric', month: 'short' }))}</b>: ${o.rest ? 'descanso' : 'entreno de ' + esc(DAYS[o.from].toLowerCase()) + ' (' + esc(S.routine[o.from].title || '') + ')'}</span><button class="btn small ghost" data-act="ov-reset" data-k="${k}">Deshacer</button></div>`;
    }).join('') : '<p class="muted" style="font-size:14px">No hay cambios puntuales. Usa «Cambiar» en Inicio para mover una sesión o marcar un día como descanso.</p>'}</div>
  </div>`;
}
const COMMON_EX = ['Press de banca', 'Press inclinado con mancuernas', 'Press militar', 'Elevaciones laterales', 'Aperturas con mancuernas', 'Fondos en paralelas', 'Extensión de tríceps en polea', 'Press francés', 'Dominadas', 'Remo con barra', 'Remo con mancuerna', 'Jalón al pecho', 'Curl con barra', 'Curl martillo', 'Sentadilla', 'Peso muerto', 'Peso muerto rumano', 'Prensa de piernas', 'Zancadas', 'Hip thrust', 'Curl femoral', 'Extensión de cuádriceps', 'Elevación de gemelos', 'Plancha', 'Crunch abdominal'];
function exForm(form, e = {}, hidden = '') {
  return `<form data-form="${form}" class="stack">${hidden}
    <label class="field"><span>Ejercicio</span><input name="name" required maxlength="50" list="exlist" value="${esc(e.name || '')}" placeholder="Ej.: Press de banca" autocomplete="off"></label>
    <datalist id="exlist">${COMMON_EX.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="form-grid">
      <label class="field"><span>Series</span><input name="sets" type="number" inputmode="numeric" min="1" max="20" required value="${e.sets || 3}"></label>
      <label class="field"><span>Reps</span><input name="reps" type="number" inputmode="numeric" min="1" max="100" required value="${e.reps || 10}"></label>
      <label class="field"><span>Peso (${S.profile.unit})</span><input name="target" inputmode="decimal" placeholder="Opcional" value="${e.target != null ? esc(String(e.target).replace('.', ',')) : ''}"></label>
    </div>
    <small>El peso objetivo es opcional. Déjalo vacío para ejercicios con tu propio peso.</small>
    <button class="btn primary big block" type="submit">Guardar</button>
  </form>`;
}

/* ---------- ENTRENAMIENTO ---------- */
function renderWorkout() {
  const a = S.active;
  if (!a) {
    const k = todayKey(), p = planFor(k);
    return `<div class="page-head"><div><div class="eyebrow">Entrenamiento</div><h1>¿Qué entrenas hoy?</h1></div></div>
      ${!p.rest ? `<div class="hero"><span class="tag">Plan de hoy</span><h1>${esc(p.title)}</h1><p class="meta">${p.exercises.length} ejercicios</p>
        <div class="ex-pills">${p.exercises.map(e => `<span>${esc(e.name)}</span>`).join('')}</div>
        <div class="actions"><button class="btn white big" data-act="start" data-src="${p.src}">${ic('play')}Empezar</button></div></div>`
        : `<div class="hero rest"><span class="tag">Hoy</span><h1>Día de descanso</h1><p class="meta">Si te apetece entrenar igualmente, elige una rutina abajo.</p></div>`}
      <div class="section"><h2>O elige otra sesión</h2><div class="stack">
        ${S.routine.map((r, i) => (r.rest || !r.exercises.length) ? '' : `<button class="opt card tight row" style="text-align:left;cursor:pointer;width:100%" data-act="start" data-src="${i}">
          <span class="pill">${DAYS[i].slice(0, 3)}</span><span style="flex:1"><b>${esc(r.title || DAYS[i])}</b><br><small class="muted">${r.exercises.map(e => esc(e.name)).join(', ')}</small></span>${ic('play', 's')}</button>`).join('')}
        <button class="btn block" data-act="start-free">${ic('plus', 's')}Sesión libre (añades los ejercicios sobre la marcha)</button>
      </div></div>`;
  }
  const tot = a.exercises.reduce((n, e) => n + e.sets.length, 0), dn = a.exercises.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
  const st = new Date(a.start);
  return `
  <div class="live-head">
    <div class="row"><div style="flex:1;min-width:0"><div class="eyebrow" style="margin:0">En curso · desde las ${pad(st.getHours())}:${pad(st.getMinutes())}</div><h2>${esc(a.title)}</h2></div>
    <button class="btn primary" data-act="finish">${ic('check', 's')}Terminar</button></div>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${dn}" aria-label="Series completadas"><i style="width:${tot ? (dn / tot) * 100 : 0}%"></i></div>
    <small class="muted hint">${dn} de ${tot} series · anota peso y repeticiones y marca ✓</small>
  </div>
  ${a.exercises.length ? a.exercises.map((e, ei) => exCard(e, ei)).join('') : `<div class="empty">${ic('flag')}<h3>Sesión libre</h3><p>Añade tu primer ejercicio.</p></div>`}
  <div class="row wrap section">
    <button class="btn" data-act="sx-add">${ic('plus', 's')}Añadir ejercicio</button>
    <span class="spacer"></span>
    <button class="btn danger" data-act="discard">${ic('trash', 's')}Descartar sesión</button>
  </div>`;
}
function exCard(e, ei) {
  const last = lastFor(e.name);
  const sug = !e.sug ? suggestion(e.name, e.cfg) : null;
  const unit = S.profile.unit;
  return `<article class="excard" aria-label="${esc(e.name)}">
    <header><div class="txt"><h3>${esc(e.name)}</h3>
      <small class="muted">${e.cfg.sets ? `${e.cfg.sets} × ${e.cfg.reps} reps` : 'Libre'}${e.cfg.target != null ? ` · objetivo ${fmt(e.cfg.target)} ${unit}` : ''}</small>
      ${last ? `<p class="last">Última vez (${esc(fmtDate(last.date, { day: 'numeric', month: 'short' }))}): ${esc(setsSummary(last.sets))}</p>` : '<p class="last">Primera vez con este ejercicio. ¡Bienvenido el registro!</p>'}</div>
      <button class="icon-btn" data-act="sx-del" data-ei="${ei}" aria-label="Quitar ${esc(e.name)} de esta sesión">${ic('x', 's')}</button></header>
    ${sug ? `<div class="sugg" style="margin-top:12px">${ic('chart')}<div><p>Has cumplido el objetivo con ${fmt(sug.from)} ${unit} en tus últimas 3 sesiones y lo marcaste como fácil. <b>¿Quieres probar ${fmt(sug.up)} ${unit}?</b> Solo si te apetece.</p>
      <div class="row wrap"><button class="btn small primary" data-act="sug" data-ei="${ei}" data-w="${sug.up}">Probar ${fmt(sug.up)}</button><button class="btn small" data-act="sug" data-ei="${ei}" data-w="${sug.from}">Mantener ${fmt(sug.from)}</button><button class="btn small ghost" data-act="sug" data-ei="${ei}" data-w="${sug.down}">Bajar a ${fmt(sug.down)}</button></div></div></div>` : ''}
    <div class="sets">${e.sets.map((s, si) => `
      <div class="set ${s.done ? 'done' : ''}">
        <span class="sn">${si + 1}</span>
        <label class="fld"><span class="sr">Peso serie ${si + 1}</span><input inputmode="decimal" data-in="w" data-ei="${ei}" data-si="${si}" value="${esc(s.w)}" placeholder="${esc(phW(e, si))}" aria-label="Peso serie ${si + 1} en ${unit}"><span>${unit}</span></label>
        <label class="fld"><input inputmode="numeric" data-in="r" data-ei="${ei}" data-si="${si}" value="${esc(s.r)}" placeholder="${esc(phR(e))}" aria-label="Repeticiones serie ${si + 1}"><span>reps</span></label>
        <button class="tick" data-act="set-done" data-ei="${ei}" data-si="${si}" aria-pressed="${s.done}" aria-label="${s.done ? 'Desmarcar' : 'Marcar como hecha'} serie ${si + 1}">${ic('check')}</button>
        <button class="icon-btn" data-act="set-del" data-ei="${ei}" data-si="${si}" aria-label="Eliminar serie ${si + 1}">${ic('x', 's')}</button>
      </div>
      ${s.done && S.profile.effort ? `<div class="effort"><div class="lbl"><span>¿Cuánto esfuerzo? ${s.e ? `<b style="color:var(--text)">${s.e}/10</b>` : ''}</span><span>1 muy fácil · 10 máximo</span></div>
        <div class="scale">${EFFORT_COLORS.map((c, v) => `<button data-act="set-rpe" data-ei="${ei}" data-si="${si}" data-v="${v + 1}" aria-pressed="${s.e === v + 1}" aria-label="Esfuerzo ${v + 1} de 10" ${s.e === v + 1 ? `style="background:${c}"` : ''}>${v + 1}</button>`).join('')}</div></div>` : ''}`).join('')}
    </div>
    <div class="foot"><button class="btn small" data-act="set-add" data-ei="${ei}">${ic('plus', 's')}Serie</button></div>
  </article>`;
}

/* ---------- PROGRESO ---------- */
function renderProgress() {
  const names = [...new Set(S.sessions.flatMap(s => s.exercises.map(e => e.name)))];
  if (!S.sessions.length) {
    return `<div class="page-head"><div><div class="eyebrow">Progreso</div><h1>Tu evolución</h1></div></div>
      <div class="empty">${ic('chart')}<h3>Aún no hay sesiones</h3><p>Cuando termines tu primer entrenamiento verás aquí tu historial y gráficos.</p><br><a class="btn primary" href="#entreno">Ir a entrenar</a></div>`;
  }
  const counts = {}; S.sessions.forEach(s => s.exercises.forEach(e => { counts[e.name] = (counts[e.name] || 0) + 1; }));
  names.sort((a, b) => counts[b] - counts[a]);
  if (!ui.progEx || !names.includes(ui.progEx)) ui.progEx = names[0];
  const h = exHistory(ui.progEx);
  const hasW = h.some(x => topW(x.sets) > 0);
  const k30 = dkey(addDays(new Date(), -29));
  const last30 = S.sessions.filter(s => s.date >= k30);
  const sets30 = last30.reduce((n, s) => n + s.exercises.reduce((m, e) => m + e.sets.length, 0), 0);
  const thisWeek = weekStart(todayKey());
  const weeks = Array.from({ length: 8 }, (_, i) => dkey(addDays(parseKey(thisWeek), -7 * (7 - i))));
  const bars = weeks.map((w, i) => ({ label: 'Semana del ' + fmtDate(w, { day: 'numeric', month: 'short' }), short: i === 7 ? 'Esta' : fmtDate(w, { day: 'numeric' }) + '/' + (parseKey(w).getMonth() + 1), y: S.sessions.filter(s => weekStart(s.date) === w).length }));
  const activeWeeks = bars.filter(b => b.y > 0).length;
  const best = hasW ? Math.max(...h.map(x => topW(x.sets))) : Math.max(...h.map(x => Math.max(...x.sets.map(s => num(s.r) || 0))));
  const recent = [...S.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.end - a.end).slice(0, 12);
  return `
  <div class="page-head"><div><div class="eyebrow">Progreso</div><h1>Tu evolución</h1></div></div>
  <div class="grid2 grid4">
    <div class="tile c-lime"><span class="k">Últimos 30 días</span><span class="v">${last30.length}</span><span class="s">sesiones</span></div>
    <div class="tile c-violet"><span class="k">Últimos 30 días</span><span class="v">${sets30}</span><span class="s">series hechas</span></div>
    <div class="tile c-cyan"><span class="k">Constancia</span><span class="v">${activeWeeks}<small> / 8</small></span><span class="s">semanas con al menos una sesión</span></div>
    <div class="tile c-coral"><span class="k">Total</span><span class="v">${S.sessions.length}</span><span class="s">sesiones registradas</span></div>
  </div>

  <div class="section card"><h2>Constancia semanal</h2><p class="muted" style="font-size:14px;margin:4px 0 10px">Sesiones por semana. Cada semana cuenta, sea cual sea el número.</p>
    ${barChart(bars, { label: 'Sesiones por semana en las últimas 8 semanas' })}</div>

  <div class="section"><h2>Por ejercicio</h2>
    <div class="chips" role="group" aria-label="Elegir ejercicio">${names.map(n => `<button class="chip" data-act="prog-ex" data-n="${esc(n)}" aria-pressed="${n === ui.progEx}">${esc(n)}</button>`).join('')}</div>
    <div class="two-col" style="margin-top:14px">
      <div class="stack">
        <div class="card"><div class="row"><h3 style="flex:1">${hasW ? 'Peso máximo por sesión' : 'Mejor serie (reps)'}</h3><span class="pill">Mejor: ${fmt(best)} ${hasW ? S.profile.unit : 'reps'}</span></div>
          ${lineChart(h.map(x => ({ x: x.date, y: hasW ? topW(x.sets) : Math.max(...x.sets.map(s => num(s.r) || 0)) })), { unit: hasW ? S.profile.unit : 'reps', color: '#C8FF3D', label: 'Evolución del peso' })}</div>
        <div class="card"><h3>Repeticiones totales por sesión</h3>
          ${lineChart(h.map(x => ({ x: x.date, y: totReps(x.sets) })), { unit: 'reps', color: '#3DDCFF', label: 'Repeticiones totales' })}</div>
      </div>
      <div class="card"><h3>Historial de ${esc(ui.progEx)}</h3>
        <div class="hist">${[...h].reverse().slice(0, 15).map(x => {
          const d = parseKey(x.date), e = avgE(x.sets);
          return `<div class="h"><span class="date"><b>${d.getDate()}</b>${esc(d.toLocaleDateString('es-ES', { month: 'short' }))}</span>
            <span class="txt">${esc(setsSummary(x.sets))}${e ? `<br><small class="muted">Esfuerzo medio ${fmt(e)}/10</small>` : ''}</span></div>`;
        }).join('')}</div></div>
    </div>
  </div>

  <div class="section"><h2>Sesiones recientes</h2>
    <div class="card tight"><div class="hist">${recent.map(s => {
      const d = parseKey(s.date), sets = s.exercises.reduce((m, e) => m + e.sets.length, 0);
      return `<div class="h"><span class="date"><b>${d.getDate()}</b>${esc(d.toLocaleDateString('es-ES', { month: 'short' }))}</span>
        <span class="txt"><b>${esc(s.title)}</b><br><small class="muted">${s.exercises.length} ejercicios · ${sets} series</small></span>
        <button class="btn small" data-act="sess-view" data-id="${s.id}">Ver</button></div>`;
    }).join('')}</div></div></div>`;
}

/* ---------- COMIDAS ---------- */
const MEAL_DISC = 'Las calorías son una estimación orientativa: pueden ser inexactas y dependen de las cantidades e ingredientes. No es una valoración de tu salud ni de tu alimentación.';
function renderMeals() {
  if (!S.profile.showMeals) {
    return `<div class="page-head"><div><div class="eyebrow">Comidas</div><h1>Registro de comidas</h1></div></div>
      <div class="empty">${ic('food')}<h3>Esta sección está oculta</h3><p>Puedes volver a mostrarla cuando quieras.</p><br><button class="btn primary" data-act="meals-show">Mostrar registro de comidas</button></div>`;
  }
  const k = ui.mealDate, list = S.meals.filter(m => m.date === k).sort((a, b) => a.time.localeCompare(b.time));
  const total = list.filter(m => m.kcal).reduce((a, m) => a + m.kcal, 0);
  const isToday = k === todayKey();
  return `
  <div class="page-head"><div><div class="eyebrow">Comidas</div><h1>Lo que has comido</h1></div>
    <button class="btn primary" data-act="meal-new">${ic('plus', 's')}Añadir</button></div>
  ${!S.profile.adult ? `<div class="note warm" style="margin-bottom:14px">${ic('heart')}<span>Este registro es solo para anotar. Para cualquier decisión sobre tu alimentación, habla con un adulto de confianza y con un profesional sanitario.</span></div>` : ''}
  <div class="row" style="justify-content:space-between;margin-bottom:14px">
    <div class="daynav"><button class="icon-btn" data-act="meal-day" data-d="-1" aria-label="Día anterior">${ic('left')}</button>
      <b>${isToday ? 'Hoy' : esc(fmtDate(k, { weekday: 'long', day: 'numeric', month: 'short' }))}</b>
      <button class="icon-btn" data-act="meal-day" data-d="1" ${isToday ? 'disabled' : ''} aria-label="Día siguiente">${ic('right')}</button></div>
    ${!isToday ? `<button class="btn small ghost" data-act="meal-today">Ir a hoy</button>` : ''}
  </div>
  <div class="total"><div style="flex:1"><div class="muted" style="font-size:13px;font-weight:650">Estimación del día</div><div class="v">≈ ${total.toLocaleString('es-ES')} <small style="font-size:16px">kcal</small></div></div>
    <div class="muted" style="font-size:13px;text-align:right">${list.length} ${list.length === 1 ? 'registro' : 'registros'}<br>valor orientativo</div></div>
  <p class="disc" style="margin:10px 2px 16px">${ic('info')}<span>${MEAL_DISC}</span></p>
  ${list.length ? `<div class="stack">${list.map(m => `
    <div class="meal"><span class="time">${esc(m.time)}</span>
      <div class="txt"><b>${esc(m.text)}</b>${m.qty ? `<small class="muted">${esc(m.qty)}</small>` : ''}</div>
      <div class="kcal">${m.kcal ? `≈ ${m.kcal.toLocaleString('es-ES')}` : '—'}<small class="muted">${m.kcal ? (m.manual ? 'kcal · tu cifra' : 'kcal aprox.') : 'sin estimar'}</small></div>
      <button class="icon-btn" data-act="meal-edit" data-id="${m.id}" aria-label="Editar ${esc(m.text)}">${ic('edit', 's')}</button>
      <button class="icon-btn" data-act="meal-del" data-id="${m.id}" aria-label="Eliminar ${esc(m.text)}">${ic('trash', 's')}</button>
    </div>`).join('')}</div>`
    : `<div class="empty">${ic('food')}<h3>Nada anotado ${isToday ? 'hoy' : 'este día'}</h3><p>Escribe lo que has comido con palabras normales, por ejemplo «2 huevos y una tostada».</p></div>`}
  <p class="disc section">${ic('heart')}<span>Este registro es solo informativo: no hay objetivos ni límites. Puedes ocultarlo en Perfil y ajustes.</span></p>`;
}
function mealForm(m = {}) {
  const est = m.text ? estimate(m.text, m.qty) : null;
  return `<h2 id="sheetTitle">${m.id ? 'Editar comida' : 'Añadir comida'}</h2><p class="sub">Escríbelo como lo dirías. La cifra es aproximada.</p>
  <form data-form="meal" class="stack">
    <input type="hidden" name="id" value="${esc(m.id || '')}">
    <label class="field"><span>¿Qué has comido?</span><input name="text" data-live="meal" required maxlength="120" value="${esc(m.text || '')}" placeholder="Ej.: arroz con pollo y ensalada" autocomplete="off"></label>
    <div class="form-grid" style="grid-template-columns:2fr 1fr">
      <label class="field"><span>Cantidad aproximada</span><input name="qty" data-live="meal" maxlength="40" value="${esc(m.qty || '')}" placeholder="1 plato, 150 g, 2 piezas…"></label>
      <label class="field"><span>Hora</span><input name="time" type="time" required value="${esc(m.time || nowHM())}"></label>
    </div>
    <div class="est-box" id="mealEst">${estText(est)}</div>
    <label class="field"><span>¿Prefieres poner tu propia cifra? (opcional)</span><input name="kcal" inputmode="numeric" maxlength="5" value="${m.manual && m.kcal ? m.kcal : ''}" placeholder="kcal aproximadas"></label>
    <p class="disc">${ic('info')}<span>${MEAL_DISC}</span></p>
    <button class="btn primary big block" type="submit">Guardar</button>
  </form>`;
}
const estText = est => est ? `Estimación orientativa: <b>≈ ${est.kcal.toLocaleString('es-ES')} kcal</b><br><small class="muted">Reconocido: ${esc(est.foods.join(', '))}</small>` : `<span class="muted">Escribe la comida para ver una estimación aproximada. Si no la reconocemos, puedes guardarla sin cifra o poner la tuya.</span>`;

/* ---------- RECORDATORIOS ---------- */
const daysText = days => days.length === 7 ? 'Todos los días' : days.join() === '0,1,2,3,4' ? 'De lunes a viernes' : days.join() === '5,6' ? 'Fines de semana' : days.map(d => DS[d]).join(' · ');
function dueToday() {
  const k = todayKey(), w = wd(new Date());
  return S ? S.supps.filter(s => s.on && s.days.includes(w)).map(s => ({ ...s, taken: !!(S.suppLog[k] || {})[s.id] })).sort((a, b) => a.time.localeCompare(b.time)) : [];
}
function nextReminder() {
  const now = new Date(), hm = nowHM();
  for (let d = 0; d < 7; d++) {
    const day = addDays(now, d), w = wd(day);
    const c = S.supps.filter(s => s.on && s.days.includes(w) && (d > 0 || s.time > hm)).sort((a, b) => a.time.localeCompare(b.time))[0];
    if (c) return { ...c, day: d === 0 ? 'hoy' : d === 1 ? 'mañana' : DAYS[w].toLowerCase() };
  }
  return null;
}
function notifState() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted' && S.profile.notify) return 'on';
  return 'off';
}
function renderReminders() {
  const ns = notifState(), due = dueToday();
  const nBox = {
    on: `<div class="note">${ic('bell')}<span style="flex:1"><b>Notificaciones activadas.</b> Te avisaremos a la hora indicada mientras la app esté abierta o instalada en este dispositivo.</span><button class="btn small" data-act="notif-test">Probar</button></div>`,
    off: `<div class="note violet">${ic('bell')}<span style="flex:1">Activa las notificaciones para recibir los avisos a su hora.</span><button class="btn small primary" data-act="notif-enable">Activar</button></div>`,
    denied: `<div class="note warm">${ic('info')}<span>El navegador tiene bloqueadas las notificaciones de esta página. Puedes permitirlas en los ajustes del navegador. Mientras tanto verás los avisos dentro de la app.</span></div>`,
    unsupported: `<div class="note warm">${ic('info')}<span>Este navegador no admite notificaciones. Verás los avisos dentro de la app mientras esté abierta.</span></div>`,
  }[ns];
  return `
  <div class="page-head"><div><div class="eyebrow">Recordatorios</div><h1>Tus suplementos</h1></div>
    <button class="btn primary" data-act="supp-new">${ic('plus', 's')}Añadir</button></div>
  <div class="note warm" style="margin-bottom:12px">${ic('info')}<span><b>BellotaFit solo registra lo que tú anotas.</b> No recomienda suplementos ni dosis y no sustituye el consejo de un profesional de la salud.</span></div>
  ${!S.profile.adult ? `<div class="note warm" style="margin-bottom:12px">${ic('heart')}<span>Si tienes menos de 18 años, cualquier decisión sobre suplementos conviene hablarla antes con un adulto de confianza y con un profesional sanitario.</span></div>` : ''}
  ${nBox}
  ${due.length ? `<div class="section"><h2>Hoy</h2><div class="stack">${due.map(s => `
    <div class="supp"><span class="clock">${esc(s.time)}</span><div class="txt"><b>${esc(s.name)}</b><small class="muted">${s.taken ? 'Anotado como hecho' : 'Pendiente'}</small></div>
      <button class="btn small taken" data-act="supp-taken" data-id="${s.id}" aria-pressed="${s.taken}">${ic('check', 's')}${s.taken ? 'Hecho' : 'Marcar'}</button></div>`).join('')}</div></div>` : ''}
  <div class="section"><h2>Todos los recordatorios</h2>
    ${S.supps.length ? `<div class="stack">${[...S.supps].sort((a, b) => a.time.localeCompare(b.time)).map(s => `
      <div class="supp ${s.on ? '' : 'off'}"><span class="clock">${esc(s.time)}</span>
        <div class="txt"><b>${esc(s.name)}</b><small class="muted">${esc(daysText(s.days))}${s.note ? ' · ' + esc(s.note) : ''}${s.on ? '' : ' · desactivado'}</small></div>
        <div class="tools multi"><label class="switch" title="${s.on ? 'Desactivar' : 'Activar'}"><input type="checkbox" data-supp="${s.id}" ${s.on ? 'checked' : ''} aria-label="Recordatorio ${esc(s.name)} activo"><span></span></label>
        <button class="icon-btn" data-act="supp-edit" data-id="${s.id}" aria-label="Editar ${esc(s.name)}">${ic('edit', 's')}</button>
        <button class="icon-btn" data-act="supp-del" data-id="${s.id}" aria-label="Eliminar ${esc(s.name)}">${ic('trash', 's')}</button></div>
      </div>`).join('')}</div>`
    : `<div class="empty">${ic('bell')}<h3>Sin recordatorios</h3><p>Añade los suplementos que ya tomas y la hora a la que quieres que te lo recordemos.</p></div>`}
  </div>`;
}
function suppForm(s = { days: [0, 1, 2, 3, 4, 5, 6] }) {
  return `<h2 id="sheetTitle">${s.id ? 'Editar recordatorio' : 'Nuevo recordatorio'}</h2><p class="sub">Anota algo que ya tomas. BellotaFit solo te lo recuerda.</p>
  <form data-form="supp" class="stack">
    <input type="hidden" name="id" value="${esc(s.id || '')}">
    <label class="field"><span>Nombre</span><input name="name" required maxlength="40" value="${esc(s.name || '')}" placeholder="Lo que tú tomas" autocomplete="off"></label>
    <label class="field"><span>Hora del aviso</span><input name="time" type="time" required value="${esc(s.time || '09:00')}"></label>
    <fieldset><legend>Días</legend>
      <div class="daypick">${DS.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" ${s.days.includes(i) ? 'checked' : ''} aria-label="${DAYS[i]}"><span>${d}</span></label>`).join('')}</div>
      <div class="chips wrap" style="margin-top:8px"><button type="button" class="chip" data-act="days-preset" data-v="0,1,2,3,4,5,6">Todos</button><button type="button" class="chip" data-act="days-preset" data-v="0,1,2,3,4">Lun–Vie</button><button type="button" class="chip" data-act="days-preset" data-v="5,6">Fin de semana</button></div>
    </fieldset>
    <label class="field"><span>Nota personal (opcional)</span><input name="note" maxlength="80" value="${esc(s.note || '')}" placeholder="Ej.: con el desayuno"></label>
    <p class="disc">${ic('info')}<span>BellotaFit no recomienda suplementos ni dosis y no sustituye el consejo de un profesional de la salud.</span></p>
    <button class="btn primary big block" type="submit">Guardar</button>
  </form>`;
}

/* ---------- PERFIL ---------- */
function renderProfile() {
  const p = S.profile;
  const sw = (key, label, sub) => `<div class="set-row"><div class="txt"><b>${label}</b><small class="muted">${sub}</small></div><label class="switch"><input type="checkbox" data-set="${key}" ${p[key] ? 'checked' : ''} aria-label="${label}"><span></span></label></div>`;
  const size = new Blob([localStorage.getItem(KEY) || '']).size;
  return `
  <div class="page-head"><div><div class="eyebrow">Perfil y ajustes</div><h1>${p.name ? esc(p.name) : 'Tu perfil'}</h1></div></div>
  <div class="two-col">
    <div class="stack">
      <div class="card stack"><h2>Sobre ti</h2>
        <label class="field"><span>Nombre o apodo (opcional)</span><input data-pname value="${esc(p.name)}" maxlength="30" placeholder="Para saludarte en Inicio"></label>
        <fieldset><legend>Edad</legend><div class="choice">
          <label><input type="radio" name="padult" data-padult value="1" ${p.adult ? 'checked' : ''}><span>18 o más</span></label>
          <label><input type="radio" name="padult" data-padult value="0" ${!p.adult ? 'checked' : ''}><span>Menos de 18</span></label></div></fieldset>
        <p class="disc">${ic('info')}<span>Solo sirve para mostrar avisos adaptados en comidas y suplementos.</span></p>
      </div>
      <div class="card"><h2>Preferencias</h2>
        ${sw('showMeals', 'Registro de comidas', 'Muestra u oculta la sección Comidas.')}
        ${sw('effort', 'Escala de esfuerzo', 'Pregunta del 1 al 10 tras cada serie.')}
        ${sw('suggest', 'Sugerencias de peso', 'Ideas opcionales cuando el objetivo te resulte fácil. Nunca cambian nada solas.')}
        <div class="set-row"><div class="txt"><b>Notificaciones</b><small class="muted">${{ on: 'Activadas', off: 'Desactivadas', denied: 'Bloqueadas en el navegador', unsupported: 'No disponibles en este navegador' }[notifState()]}</small></div>
          ${notifState() === 'on' ? '<button class="btn small" data-act="notif-off">Desactivar</button>' : notifState() === 'off' ? '<button class="btn small primary" data-act="notif-enable">Activar</button>' : ''}</div>
        <div class="set-row"><div class="txt"><b>Unidad de peso</b><small class="muted">Solo cambia la etiqueta; no convierte los datos.</small></div>
          <div class="chips"><button class="chip" data-act="unit" data-v="kg" aria-pressed="${p.unit === 'kg'}">kg</button><button class="chip" data-act="unit" data-v="lb" aria-pressed="${p.unit === 'lb'}">lb</button></div></div>
        <div class="set-row"><div class="txt"><b>Tema</b><small class="muted">Oscuro o claro.</small></div>
          <div class="chips"><button class="chip" data-act="theme" data-v="dark" aria-pressed="${p.theme !== 'light'}">Oscuro</button><button class="chip" data-act="theme" data-v="light" aria-pressed="${p.theme === 'light'}">Claro</button></div></div>
      </div>
    </div>
    <div class="stack">
      <div class="card stack"><h2>${ic('shield')} Privacidad</h2>
        <p style="font-size:14.5px">BellotaFit no tiene cuentas ni servidor: todo se guarda <b>solo en este navegador</b> (${(size / 1024).toFixed(1)} KB). Nadie más puede verlo y no se comparte con terceros. Si borras los datos del navegador, también se borran aquí, así que te recomendamos exportar una copia de vez en cuando.</p>
        <p style="font-size:14.5px">Guardamos únicamente lo que introduces: tu nombre opcional, tu franja de edad, rutinas, sesiones, comidas y recordatorios.</p>
        <div class="row wrap"><button class="btn" data-act="export">${ic('dl', 's')}Exportar copia</button><button class="btn" data-act="import">${ic('ul', 's')}Importar copia</button></div>
      </div>
      <div class="card"><h2>Borrar datos</h2>
        <div class="set-row"><div class="txt"><b>Datos de ejemplo</b><small class="muted">Sesiones, comidas y recordatorios de muestra.</small></div><button class="btn small danger" data-act="del" data-what="samples">Borrar</button></div>
        <div class="set-row"><div class="txt"><b>Historial de entrenamientos</b><small class="muted">${S.sessions.length} sesiones</small></div><button class="btn small danger" data-act="del" data-what="sessions">Borrar</button></div>
        <div class="set-row"><div class="txt"><b>Rutina semanal</b><small class="muted">Deja todos los días vacíos.</small></div><button class="btn small danger" data-act="del" data-what="routine">Vaciar</button></div>
        <div class="set-row"><div class="txt"><b>Registro de comidas</b><small class="muted">${S.meals.length} registros</small></div><button class="btn small danger" data-act="del" data-what="meals">Borrar</button></div>
        <div class="set-row"><div class="txt"><b>Recordatorios</b><small class="muted">${S.supps.length} recordatorios</small></div><button class="btn small danger" data-act="del" data-what="supps">Borrar</button></div>
        <button class="btn danger block" style="margin-top:12px" data-act="del" data-what="all">${ic('trash', 's')}Borrar todo y empezar de cero</button>
      </div>
      <p class="disc">${ic('heart')}<span>BellotaFit es gratuito y todas sus funciones están disponibles sin pagos ni suscripciones. No da diagnósticos ni valora si una rutina, comida o suplemento es adecuado para ti.</span></p>
    </div>
  </div>`;
}

/* ---------- hoja modal y avisos ---------- */
let lastFocus = null;
function openSheet(html) {
  lastFocus = document.activeElement;
  $('#sheetBody').innerHTML = html;
  $('#sheet').hidden = false;
  document.body.style.overflow = 'hidden';
  const f = $('#sheetBody input:not([type=hidden]), #sheetBody button');
  if (f) setTimeout(() => f.focus(), 50);
}
function closeSheet() {
  $('#sheet').hidden = true;
  document.body.style.overflow = '';
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
}

function sheetChangeDay(k) {
  const p = planFor(k), base = parseKey(k);
  const next = Array.from({ length: 6 }, (_, i) => addDays(base, i + 1));
  openSheet(`<h2 id="sheetTitle">Cambiar ${k === todayKey() ? 'hoy' : esc(fmtDate(k))}</h2><p class="sub">Los cambios solo afectan a esta fecha; tu rutina semanal no se modifica.</p>
    ${!p.rest ? `<h3 style="margin:6px 0 8px">Mover «${esc(p.title)}» a otro día</h3><div class="chips wrap">${next.map(d => `<button class="chip" data-act="ov-move" data-k="${k}" data-to="${dkey(d)}" data-src="${p.src}">${esc(d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }))}</button>`).join('')}</div>
      <button class="opt" style="margin-top:16px" data-act="ov-rest" data-k="${k}">${ic('moon')}<span>Marcar como descanso<small class="muted">Sin problema: descansar también cuenta.</small></span></button>` : ''}
    <h3 style="margin:18px 0 8px">Hacer otro entreno este día</h3>
    ${S.routine.map((r, i) => (r.rest || !r.exercises.length || i === p.src && !p.rest) ? '' : `<button class="opt" data-act="ov-from" data-k="${k}" data-from="${i}"><span class="pill">${DAYS[i].slice(0, 3)}</span><span>${esc(r.title || DAYS[i])}<small class="muted">${r.exercises.length} ejercicios</small></span></button>`).join('')}
    ${p.override ? `<button class="btn block" style="margin-top:16px" data-act="ov-reset" data-k="${k}">Volver a la rutina original</button>` : ''}`);
}

/* ---------- acciones ---------- */
const A = () => S.active;
const ACT = {
  'sheet-close': closeSheet,
  'r-day': d => { ui.routineDay = +d.i; render(); },
  'r-day-go': d => { ui.routineDay = +d.i; location.hash = 'rutinas'; render(); },
  start: d => startSession(+d.src),
  'start-free': () => startSession(null, true),
  'start-pick': () => { location.hash = 'entreno'; },
  'change-day': d => sheetChangeDay(d.k),
  'ov-from': d => { S.overrides[d.k] = { from: +d.from }; save(); closeSheet(); render(); toast('Hecho. Hoy toca ' + (S.routine[+d.from].title || DAYS[+d.from]) + '.'); },
  'ov-rest': d => { S.overrides[d.k] = { rest: true }; save(); closeSheet(); render(); toast('Día marcado como descanso. ¡Disfrútalo!'); },
  'ov-move': d => {
    S.overrides[d.k] = { rest: true }; S.overrides[d.to] = { from: +d.src }; save(); closeSheet(); render();
    toast('Sesión movida al ' + fmtDate(d.to, { weekday: 'long', day: 'numeric' }) + '.');
  },
  'ov-reset': d => { delete S.overrides[d.k]; save(); closeSheet(); render(); toast('Vuelve a la rutina original.'); },

  'r-ex-move': d => { const list = S.routine[+d.i].exercises, j = +d.j, t = j + +d.dir; if (t < 0 || t >= list.length) return; [list[j], list[t]] = [list[t], list[j]]; save(); render(); },
  'r-ex-del': d => { const list = S.routine[+d.i].exercises; const e = list[+d.j]; if (!confirm(`¿Eliminar «${e.name}» del ${DAYS[+d.i].toLowerCase()}? Tu historial se conserva.`)) return; list.splice(+d.j, 1); save(); render(); toast('Ejercicio eliminado.'); },
  'r-ex-edit': d => {
    const j = +d.j, e = j >= 0 ? S.routine[+d.i].exercises[j] : {};
    openSheet(`<h2 id="sheetTitle">${j >= 0 ? 'Editar ejercicio' : 'Añadir ejercicio'}</h2><p class="sub">${DAYS[+d.i]}</p>` + exForm('rex', e, `<input type="hidden" name="i" value="${+d.i}"><input type="hidden" name="j" value="${j}">`));
  },
  'r-copy': d => {
    const i = +d.i;
    openSheet(`<h2 id="sheetTitle">Copiar ${DAYS[i].toLowerCase()}</h2><p class="sub">Se reemplazarán los ejercicios del día que elijas.</p>
      ${DAYS.map((n, j) => j === i ? '' : `<button class="opt" data-act="r-copy-to" data-i="${i}" data-j="${j}">${esc(n)}<small class="muted" style="margin-left:auto">${S.routine[j].rest ? 'Descanso' : esc(S.routine[j].title || 'Vacío')}</small></button>`).join('')}`);
  },
  'r-copy-to': d => {
    const src = S.routine[+d.i];
    S.routine[+d.j] = { title: src.title, rest: false, exercises: src.exercises.map(e => ({ ...e, id: uid() })) };
    ui.routineDay = +d.j; save(); closeSheet(); render(); toast('Copiado a ' + DAYS[+d.j].toLowerCase() + '.');
  },

  'set-done': d => {
    const e = A().exercises[+d.ei], s = e.sets[+d.si];
    if (!s.done) {
      if (s.w === '') s.w = phW(e, +d.si);
      if (s.r === '') s.r = phR(e);
      if (s.r === '') { toast('Anota las repeticiones primero.'); return; }
    }
    s.done = !s.done; save(); render();
  },
  'set-rpe': d => { A().exercises[+d.ei].sets[+d.si].e = +d.v; save(); render(); },
  'set-add': d => { const e = A().exercises[+d.ei], l = e.sets[e.sets.length - 1]; e.sets.push({ w: l ? l.w : '', r: '', e: null, done: false }); save(); render(); },
  'set-del': d => { const e = A().exercises[+d.ei]; e.sets.splice(+d.si, 1); save(); render(); },
  'sx-del': d => { const e = A().exercises[+d.ei]; if (e.sets.some(s => s.done) && !confirm(`¿Quitar «${e.name}» de esta sesión? Se perderán sus series.`)) return; A().exercises.splice(+d.ei, 1); save(); render(); },
  'sx-add': () => openSheet(`<h2 id="sheetTitle">Añadir a esta sesión</h2><p class="sub">Solo se añade a la sesión de hoy, no a tu rutina.</p>` + exForm('sx', {})),
  sug: d => {
    const e = A().exercises[+d.ei], w = String(+d.w);
    e.sets.forEach(s => { if (!s.done) s.w = w; });
    e.sug = true; save(); render();
    toast(`Usarás ${fmt(+d.w)} ${S.profile.unit}. Puedes cambiarlo en cualquier serie.`);
  },
  finish: () => {
    const a = A();
    const exercises = a.exercises.map(e => ({ name: e.name, cfg: e.cfg, sets: e.sets.filter(s => s.done).map(s => ({ w: s.w, r: s.r, e: s.e, done: true })) })).filter(e => e.sets.length);
    if (!exercises.length) {
      if (confirm('No has marcado ninguna serie como hecha. ¿Quieres descartar esta sesión?')) { S.active = null; save(); location.hash = 'inicio'; render(); }
      return;
    }
    const pending = a.exercises.reduce((n, e) => n + e.sets.filter(s => !s.done).length, 0);
    if (pending && !confirm(`Quedan ${pending} series sin marcar. Se guardará solo lo que has hecho. ¿Terminar?`)) return;
    S.sessions.push({ id: a.id, date: a.date, title: a.title, src: a.src, start: a.start, end: Date.now(), exercises });
    S.active = null; save(); location.hash = 'inicio'; render();
    toast('¡Sesión guardada! Buen trabajo 💪');
  },
  discard: () => { if (!confirm('¿Descartar esta sesión? No se guardará nada de ella.')) return; S.active = null; save(); location.hash = 'inicio'; render(); toast('Sesión descartada. Otro día será.'); },

  'prog-ex': d => { ui.progEx = d.n; render(); },
  'sess-view': d => {
    const s = S.sessions.find(x => x.id === d.id); if (!s) return;
    openSheet(`<h2 id="sheetTitle">${esc(s.title)}</h2><p class="sub cap">${esc(fmtDate(s.date))}</p>
      <div class="stack">${s.exercises.map(e => `<div class="card tight"><b>${esc(e.name)}</b><br><small class="muted">${esc(setsSummary(e.sets))}${avgE(e.sets) ? ' · esfuerzo medio ' + fmt(avgE(e.sets)) + '/10' : ''}</small></div>`).join('')}</div>
      <button class="btn danger block" style="margin-top:16px" data-act="sess-del" data-id="${s.id}">${ic('trash', 's')}Eliminar esta sesión</button>`);
  },
  'sess-del': d => { if (!confirm('¿Eliminar esta sesión del historial? No se puede deshacer.')) return; S.sessions = S.sessions.filter(s => s.id !== d.id); save(); closeSheet(); render(); toast('Sesión eliminada.'); },

  'meal-day': d => { const n = addDays(parseKey(ui.mealDate), +d.d); if (dkey(n) > todayKey()) return; ui.mealDate = dkey(n); render(); },
  'meal-today': () => { ui.mealDate = todayKey(); render(); },
  'meal-new': () => openSheet(mealForm()),
  'meal-edit': d => { const m = S.meals.find(x => x.id === d.id); if (m) openSheet(mealForm(m)); },
  'meal-del': d => { const m = S.meals.find(x => x.id === d.id); if (!m || !confirm(`¿Eliminar «${m.text}»?`)) return; S.meals = S.meals.filter(x => x.id !== d.id); save(); render(); toast('Comida eliminada.'); },
  'meals-show': () => { S.profile.showMeals = true; save(); render(); },

  'supp-new': () => openSheet(suppForm()),
  'supp-edit': d => { const s = S.supps.find(x => x.id === d.id); if (s) openSheet(suppForm(s)); },
  'supp-del': d => { const s = S.supps.find(x => x.id === d.id); if (!s || !confirm(`¿Eliminar el recordatorio «${s.name}»?`)) return; S.supps = S.supps.filter(x => x.id !== d.id); save(); render(); toast('Recordatorio eliminado.'); },
  'supp-taken': d => { const k = todayKey(); S.suppLog[k] = S.suppLog[k] || {}; S.suppLog[k][d.id] = !S.suppLog[k][d.id]; save(); render(); },
  'days-preset': (d, el) => { const v = d.v.split(','); el.closest('form').querySelectorAll('input[name=days]').forEach(c => { c.checked = v.includes(c.value); }); },
  'notif-enable': async () => {
    if (!('Notification' in window)) { toast('Este navegador no admite notificaciones.'); return; }
    const p = await Notification.requestPermission();
    S.profile.notify = p === 'granted'; save(); render();
    toast(p === 'granted' ? 'Notificaciones activadas.' : 'No se han activado las notificaciones.');
  },
  'notif-off': () => { S.profile.notify = false; save(); render(); toast('Notificaciones desactivadas.'); },
  'notif-test': () => notify('BellotaFit · prueba', 'Así se verán tus recordatorios.'),

  unit: d => { S.profile.unit = d.v; save(); render(); },
  theme: d => { S.profile.theme = d.v; save(); render(); },
  export: () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bellotafit-copia-${todayKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Copia exportada.');
  },
  import: () => $('#importFile').click(),
  del: d => {
    const msgs = { samples: '¿Borrar los datos de ejemplo (sesiones, comidas y recordatorios de muestra)? Tu rutina se mantiene para que la edites.', sessions: '¿Borrar todo el historial de entrenamientos? No se puede deshacer.', routine: '¿Vaciar la rutina semanal?', meals: '¿Borrar todo el registro de comidas? No se puede deshacer.', supps: '¿Borrar todos los recordatorios?', all: '¿Borrar TODOS tus datos de este dispositivo y empezar de cero? No se puede deshacer.' };
    if (!confirm(msgs[d.what])) return;
    if (d.what === 'all') { localStorage.removeItem(KEY); S = null; location.hash = 'inicio'; render(); toast('Datos borrados.'); return; }
    if (d.what === 'samples') { S.sessions = S.sessions.filter(x => !x.sample); S.meals = S.meals.filter(x => !x.sample); S.supps = S.supps.filter(x => !x.sample); }
    if (d.what === 'sessions') { S.sessions = []; S.active = null; }
    if (d.what === 'routine') { S.routine = blank().routine; S.overrides = {}; }
    if (d.what === 'meals') S.meals = [];
    if (d.what === 'supps') { S.supps = []; S.suppLog = {}; }
    save(); render(); toast('Datos borrados.');
  },
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const fn = ACT[t.dataset.act];
  if (fn) { if (t.tagName !== 'A' || t.dataset.act !== 'r-day-go') e.preventDefault(); fn(t.dataset, t, e); }
});

/* ---------- formularios ---------- */
const FORM = {
  onb: fd => {
    S = blank();
    S.profile.name = (fd.get('name') || '').trim().slice(0, 30);
    S.profile.adult = fd.get('adult') === '1';
    S.profile.showMeals = fd.get('meals') === 'on';
    if (fd.get('samples') === 'on') seed(S.profile.adult);
    S.profile.onboarded = true;
    save(); location.hash = 'inicio'; render();
    toast(S.profile.name ? `¡Hola, ${S.profile.name}! Todo listo.` : '¡Todo listo!');
  },
  rex: fd => {
    const i = +fd.get('i'), j = +fd.get('j');
    const e = { name: fd.get('name').trim(), sets: Math.max(1, Math.min(20, +fd.get('sets') || 3)), reps: Math.max(1, Math.min(100, +fd.get('reps') || 10)), target: num(fd.get('target')) };
    if (!e.name) return;
    const list = S.routine[i].exercises;
    if (j >= 0) Object.assign(list[j], e); else list.push({ id: uid(), ...e });
    S.routine[i].rest = false;
    save(); closeSheet(); render(); toast(j >= 0 ? 'Ejercicio actualizado.' : 'Ejercicio añadido.');
  },
  sx: fd => {
    const name = fd.get('name').trim(); if (!name) return;
    const sets = Math.max(1, Math.min(20, +fd.get('sets') || 3));
    A().exercises.push({ name, cfg: { sets, reps: +fd.get('reps') || 10, target: num(fd.get('target')) }, sets: Array.from({ length: sets }, () => ({ w: '', r: '', e: null, done: false })) });
    save(); closeSheet(); render();
  },
  meal: fd => {
    const id = fd.get('id'), text = fd.get('text').trim(), qty = fd.get('qty').trim(), manual = num(fd.get('kcal'));
    if (!text) return;
    const est = estimate(text, qty);
    const m = { text, qty, time: fd.get('time'), kcal: manual != null && manual > 0 ? Math.round(manual) : est ? est.kcal : null, manual: manual != null && manual > 0 };
    if (id) Object.assign(S.meals.find(x => x.id === id), m); else S.meals.push({ id: uid(), date: ui.mealDate, ...m });
    save(); closeSheet(); render(); toast(id ? 'Comida actualizada.' : 'Comida anotada.');
  },
  supp: fd => {
    const id = fd.get('id'), days = fd.getAll('days').map(Number).sort();
    if (!days.length) { toast('Elige al menos un día.'); return; }
    const s = { name: fd.get('name').trim(), time: fd.get('time'), days, note: fd.get('note').trim() };
    if (!s.name) return;
    if (id) Object.assign(S.supps.find(x => x.id === id), s); else S.supps.push({ id: uid(), on: true, ...s });
    save(); closeSheet(); render();
    toast(notifState() === 'on' ? 'Recordatorio guardado.' : 'Guardado. Activa las notificaciones para recibir el aviso.');
  },
};
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); FORM[f.dataset.form] && FORM[f.dataset.form](new FormData(f), f);
});

/* entradas que se guardan sin redibujar (para no perder el foco) */
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.in && S.active) { const s = S.active.exercises[+d.ei].sets[+d.si]; s[d.in] = t.value.replace(/[^\d.,]/g, '').slice(0, 6); saveSoon(); }
  else if (d.live === 'meal') { const f = t.form; $('#mealEst').innerHTML = estText(estimate(f.text.value, f.qty.value)); }
  else if (d.rtitle != null) { S.routine[+d.rtitle].title = t.value; saveSoon(); }
  else if (d.pname != null) { S.profile.name = t.value.trim(); saveSoon(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.set) { S.profile[d.set] = t.checked; save(); render(); }
  else if (d.rrest != null) { const r = S.routine[+d.rrest]; r.rest = t.checked; if (t.checked && !r.title) r.title = 'Descanso'; else if (!t.checked && r.title === 'Descanso') r.title = ''; save(); render(); }
  else if (d.rtitle != null) { save(); render(); }
  else if (d.padult != null) { S.profile.adult = t.value === '1'; save(); render(); }
  else if (d.supp) { const s = S.supps.find(x => x.id === d.supp); s.on = t.checked; save(); render(); toast(s.on ? 'Recordatorio activado.' : 'Recordatorio desactivado.'); }
  else if (t.id === 'importFile' && t.files[0]) {
    const file = t.files[0]; t.value = '';
    if (file.size > 5e6) { toast('El archivo es demasiado grande.'); return; }
    file.text().then(txt => {
      const d2 = JSON.parse(txt);
      if (!d2 || !d2.profile || !Array.isArray(d2.routine) || d2.routine.length !== 7 || !Array.isArray(d2.sessions)) throw new Error('formato');
      if (!confirm('Esto reemplazará los datos actuales de este dispositivo por los de la copia. ¿Continuar?')) return;
      S = Object.assign(blank(), d2, { profile: Object.assign(blank().profile, d2.profile, { onboarded: true }) });
      save(); render(); toast('Copia importada.');
    }).catch(() => toast('No es una copia válida de BellotaFit.'));
  }
});

/* ---------- recordatorios: comprobación periódica ---------- */
async function notify(title, body) {
  toast(`${title}: ${body}`);
  if (notifState() !== 'on') return;
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'bellotafit-' + title });
    else new Notification(title, { body, icon: 'icon-192.png' });
  } catch (e) { /* el aviso dentro de la app ya se ha mostrado */ }
}
function checkReminders() {
  if (!S || !S.profile.onboarded) return;
  const now = new Date(), k = dkey(now), w = wd(now), hm = now.getHours() * 60 + now.getMinutes();
  let changed = false;
  S.supps.forEach(s => {
    if (!s.on || !s.days.includes(w)) return;
    const [h, m] = s.time.split(':').map(Number), t = h * 60 + m, nk = k + '|' + s.id;
    if (hm >= t && hm - t <= 30 && !S.notified[nk] && !(S.suppLog[k] || {})[s.id]) {
      S.notified[nk] = 1; changed = true;
      notify('Recordatorio · ' + s.name, s.note ? s.note : 'Es la hora que anotaste.');
    }
  });
  Object.keys(S.notified).forEach(x => { if (x.slice(0, 10) < dkey(addDays(now, -3))) { delete S.notified[x]; changed = true; } });
  if (changed) { save(); if (route() === 'recordatorios' || route() === 'inicio') renderNav(route()); }
}
setInterval(checkReminders, 30000);

/* ---------- arranque ---------- */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
render();
checkReminders();
