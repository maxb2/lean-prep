import {
  DEFAULT_REST, EXERCISES, MAX_WEEK, OMNI_LABELS,
  buildSteps, clampWeek, exerciseById, feedback, formatTime, levelOf, weekPlan,
} from './program.js';

/* ---------- storage ---------- */

const PREFIX = 'leanprep:';
let storageOk = true;

function load(key) {
  let raw = null;
  try {
    raw = localStorage.getItem(PREFIX + key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    // Keep unreadable data aside instead of overwriting it.
    if (raw !== null) {
      try { localStorage.setItem(`${PREFIX}${key}.corrupt`, raw); } catch { /* ignore */ }
    }
    return null;
  }
}

function save(key, value) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    storageOk = false;
  }
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const numOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const strOrEmpty = (v) => (typeof v === 'string' ? v.slice(0, 40) : '');
const REST_OPTIONS = [60, 90, 120, 150, 180, 240];

function cleanLevels(raw) {
  return Object.fromEntries(EXERCISES.map((e) => [e.id, levelOf(e.id, isObj(raw) ? raw[e.id] : null).id]));
}

function cleanSettings(raw) {
  const s = isObj(raw) ? raw : {};
  const known = EXERCISES.map((e) => e.id);
  return {
    week: clampWeek(s.week ?? 1),
    included: Array.isArray(s.included) ? known.filter((id) => s.included.includes(id)) : known,
    levels: cleanLevels(s.levels),
    rest: REST_OPTIONS.includes(s.rest) ? s.rest : DEFAULT_REST,
    sound: s.sound !== false,
    warmup: s.warmup === true,
    cooldown: s.cooldown === true,
  };
}

function cleanResults(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r) => isObj(r) && exerciseById(r.ex)).map((r) => ({
    ex: r.ex, set: numOrNull(r.set) ?? 1, level: levelOf(r.ex, r.level).id,
    value: numOrNull(r.value), effort: numOrNull(r.effort), band: strOrEmpty(r.band),
  }));
}

function cleanHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((h) => isObj(h) && numOrNull(h.endedAt) !== null)
    .map((h) => ({ endedAt: h.endedAt, week: clampWeek(h.week), complete: h.complete === true, results: cleanResults(h.results) }));
}

function cleanSession(raw) {
  if (!isObj(raw) || !Array.isArray(raw.steps) || !raw.steps.length) return null;
  const okStep = (s) => isObj(s) && (['warmup', 'cooldown'].includes(s.type)
    || (['set', 'rest'].includes(s.type) && exerciseById(s.ex) && Number.isInteger(s.set) && Number.isInteger(s.sets)));
  if (!raw.steps.every(okStep)) return null;
  if (!Number.isInteger(raw.idx) || raw.idx < 0 || raw.idx >= raw.steps.length) return null;
  const t = raw.timer;
  const h = raw.hold;
  return {
    week: clampWeek(raw.week),
    rest: REST_OPTIONS.includes(raw.rest) ? raw.rest : DEFAULT_REST,
    levels: cleanLevels(raw.levels),
    steps: raw.steps,
    idx: raw.idx,
    results: cleanResults(raw.results),
    notice: typeof raw.notice === 'string' ? raw.notice : null,
    timer: isObj(t) && numOrNull(t.total) !== null && (numOrNull(t.endAt) !== null || numOrNull(t.left) !== null)
      ? { total: t.total, endAt: numOrNull(t.endAt), left: numOrNull(t.left) } : null,
    hold: isObj(h) && numOrNull(h.acc) !== null ? { acc: h.acc, startAt: numOrNull(h.startAt) } : null,
  };
}

const settings = cleanSettings(load('settings'));
let history = cleanHistory(load('history'));
let session = cleanSession(load('session'));
if (session && ['rest', 'warmup', 'cooldown'].includes(session.steps[session.idx].type) && !session.timer) enterStep();

const saveSettings = () => save('settings', settings);
const saveSession = () => save('session', session);

/* ---------- DOM helpers ---------- */

const app = document.getElementById('app');
const live = document.getElementById('live');

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el && k !== 'list' && typeof v !== 'object') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const btn = (label, onclick, cls = '', extra = {}) => h('button', { type: 'button', class: cls, onclick, ...extra }, label);
const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const say = (text) => { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 50); };

let shownKey = null;
function show(...nodes) {
  // Re-rendering the same step keeps the scroll position, focus and chosen effort.
  const key = view() === 'session' ? `session:${session.idx}:${session.steps.length}` : view();
  const same = key === shownKey;
  shownKey = key;
  const focusId = document.activeElement?.id;
  const effort = app.querySelector('input[name=effort]:checked')?.value;
  const scroll = window.scrollY;
  app.replaceChildren(...nodes.flat().filter(Boolean));
  if (same) {
    if (effort !== undefined) {
      const radio = app.querySelector(`input[name=effort][value="${effort}"]`);
      if (radio) radio.checked = true;
    }
    window.scrollTo(0, scroll);
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
}

/* ---------- sound, vibration, wake lock ---------- */

let audio = null;
function unlockAudio() {
  if (!settings.sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume();
  } catch { /* no audio support */ }
}
document.addEventListener('pointerdown', unlockAudio);
document.addEventListener('keydown', unlockAudio);

function alertDone() {
  if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.([200, 100, 200]);
  if (!settings.sound || !audio) return;
  [0, 0.25, 0.5].forEach((at, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const t = audio.currentTime + at;
    osc.frequency.value = i === 2 ? 988 : 740;
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  });
}

let wakeLock = null;
let wakePending = false;
const wantsWake = () => view() === 'session' && session !== null && document.visibilityState === 'visible';
async function syncWakeLock() {
  if (!wantsWake()) {
    const lock = wakeLock;
    wakeLock = null;
    await lock?.release().catch(() => {});
    return;
  }
  if (wakeLock || wakePending || !navigator.wakeLock) return;
  wakePending = true;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!wantsWake()) { lock.release().catch(() => {}); return; }
    wakeLock = lock;
    lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
  } catch { /* denied, for example on low battery */ } finally {
    wakePending = false;
  }
}

/* ---------- session engine ---------- */

const current = () => session.steps[session.idx];
const timeLeft = () => (session.timer.endAt !== null ? (session.timer.endAt - Date.now()) / 1000 : session.timer.left);
const holdTime = () => (session.hold ? session.hold.acc + (session.hold.startAt ? (Date.now() - session.hold.startAt) / 1000 : 0) : 0);

function enterStep() {
  const step = session.steps[session.idx];
  const total = { rest: session.rest, warmup: 300, cooldown: 300 }[step.type];
  session.timer = total ? { total, endAt: Date.now() + total * 1000, left: null } : null;
  session.hold = null;
}

function goTo(idx) {
  if (idx >= session.steps.length) { finish(true); return; }
  session.idx = idx;
  enterStep();
  saveSession();
  render();
}

function startSession() {
  const steps = buildSteps({ week: settings.week, exerciseIds: settings.included, warmup: settings.warmup, cooldown: settings.cooldown });
  if (!steps.length) return;
  if (session && !confirm('Discard the unfinished session and start a new one?')) return;
  session = { week: settings.week, rest: settings.rest, levels: { ...settings.levels }, steps, idx: 0, results: [], notice: null, timer: null, hold: null };
  enterStep();
  saveSession();
  navigator.storage?.persist?.().catch(() => {});
  location.hash = 'session';
}

function finish(complete) {
  const { week, results } = session;
  const keep = results.length > 0;
  if (keep) {
    const order = EXERCISES.map((e) => e.id);
    results.sort((a, b) => order.indexOf(a.ex) - order.indexOf(b.ex) || a.set - b.set);
    history = [{ endedAt: Date.now(), week, complete, results }, ...history];
    save('history', history);
  }
  session = null;
  saveSession();
  location.replace(keep ? '#summary' : '#home');
}

function putResult(result) {
  session.results = session.results.filter((r) => !(r.ex === result.ex && r.set === result.set));
  session.results.push(result);
}

function skipExercise() {
  const { ex } = current();
  let i = session.idx;
  while (i < session.steps.length && session.steps[i].ex === ex) i += 1;
  session.notice = null;
  goTo(i);
}

function previousIndex() {
  for (let i = session.idx - 1; i >= 0; i -= 1) if (session.steps[i].type === 'set') return i;
  return -1;
}

function lastResult(exId) {
  for (const entry of history) {
    const r = entry.results.filter((x) => x.ex === exId && x.value !== null).at(-1);
    if (r) return r;
  }
  return null;
}

function describe(r) {
  const ex = exerciseById(r.ex);
  const lvl = levelOf(r.ex, r.level);
  const amount = r.value === null ? 'not logged' : ex.unit === 'seconds' ? `${r.value} s` : `${r.value} reps${lvl.perSide ? ' per side' : ''}`;
  return [amount, r.band && `band: ${r.band}`, r.effort !== null && `effort ${r.effort}`].filter(Boolean).join(', ');
}

function tick() {
  if (!session) return;
  if (session.timer) {
    if (session.timer.endAt !== null && timeLeft() <= 0) {
      alertDone();
      const { type } = current();
      say(type === 'rest' ? 'Rest is over.' : 'Time is up.');
      goTo(session.idx + 1);
      return;
    }
    const el = document.getElementById('clock');
    if (el) {
      el.textContent = formatTime(timeLeft());
      document.getElementById('clock-bar').value = Math.max(0, timeLeft());
    }
  }
  const hold = document.getElementById('hold');
  if (hold && session.hold) hold.textContent = formatTime(Math.floor(holdTime()));
}
setInterval(tick, 250);

/* ---------- install and updates ---------- */

let installEvent = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  updateInstall();
});
window.addEventListener('appinstalled', () => { installEvent = null; updateInstall(); });

function updateInstall() {
  const box = document.getElementById('install');
  if (!box) return;
  box.replaceChildren();
  if (standalone()) return;
  if (installEvent) {
    box.append(btn('Install app', async () => {
      const e = installEvent;
      installEvent = null;
      await e.prompt();
      updateInstall();
    }, 'secondary'));
  } else if (isIOS) {
    box.append(h('p', { class: 'muted' }, 'To install: tap Share, then Add to Home Screen.'));
  }
}

let waiting = null;
let updating = false;
function updateBanner() {
  document.getElementById('update').hidden = !waiting || view() === 'session';
}
document.getElementById('update-btn').addEventListener('click', () => {
  updating = true;
  waiting?.postMessage('skip-waiting');
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const check = () => {
      if (reg.waiting && navigator.serviceWorker.controller) { waiting = reg.waiting; updateBanner(); }
    };
    check();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', check));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});
}

/* ---------- views ---------- */

const storageWarning = () => (storageOk ? null : h('p', { class: 'notice' }, 'This browser is not saving data. The session will work, but history will be lost when you close it.'));

function homeView() {
  const summary = h('div', { class: 'plan', id: 'plan' });
  const startBtn = btn('Start session', startSession, 'primary');
  const warn = h('p', { class: 'error', role: 'alert' });
  const refresh = () => {
    const p = weekPlan(settings.week);
    const done = history.filter((x) => x.week === settings.week).length;
    summary.replaceChildren(
      h('div', {}, h('strong', {}, String(p.sets)), h('span', {}, p.sets === 1 ? 'set each' : 'sets each')),
      h('div', {}, h('strong', {}, `${p.effort[0]}-${p.effort[1]}`), h('span', {}, 'effort of 10')),
      h('div', {}, h('strong', {}, String(done)), h('span', {}, 'logged; goal 3 a week')),
    );
    startBtn.disabled = settings.included.length === 0;
    warn.textContent = settings.included.length ? '' : 'Choose at least one exercise.';
  };
  const setWeek = (w) => { settings.week = clampWeek(w); weekSel.value = String(settings.week); saveSettings(); refresh(); };
  const weekSel = h('select', { id: 'week', onchange: (e) => setWeek(e.target.value) },
    Array.from({ length: MAX_WEEK }, (_, i) => h('option', { value: String(i + 1) }, `Week ${i + 1}`)));
  weekSel.value = String(settings.week);

  const rows = EXERCISES.map((ex) => {
    const box = h('input', {
      type: 'checkbox', id: `inc-${ex.id}`, checked: settings.included.includes(ex.id),
      onchange: (e) => {
        settings.included = EXERCISES.map((x) => x.id).filter((id) => (id === ex.id ? e.target.checked : settings.included.includes(id)));
        saveSettings(); refresh();
      },
    });
    let control = null;
    if (ex.levels.length > 1) {
      control = h('select', { 'aria-label': `${ex.name} level`, onchange: (e) => { settings.levels[ex.id] = e.target.value; saveSettings(); } },
        ex.levels.map((l) => h('option', { value: l.id }, l.name)));
      control.value = settings.levels[ex.id];
    }
    return h('li', {}, h('label', { htmlFor: box.id }, box, ex.name), control);
  });

  const toggle = (key, label) => h('label', { class: 'toggle' },
    h('input', { type: 'checkbox', checked: settings[key], onchange: (e) => { settings[key] = e.target.checked; saveSettings(); } }), label);
  const rest = h('select', { id: 'rest', onchange: (e) => { settings.rest = Number(e.target.value); saveSettings(); } },
    REST_OPTIONS.map((s) => h('option', { value: String(s) }, `${formatTime(s)}${s === DEFAULT_REST ? ' (protocol)' : ''}`)));
  rest.value = String(settings.rest);

  refresh();
  show(
    storageWarning(),
    session && h('section', { class: 'card resume' },
      h('h2', {}, 'Unfinished session'),
      h('p', {}, `Week ${session.week}, ${session.results.length} set${session.results.length === 1 ? '' : 's'} done.`),
      h('div', { class: 'row' },
        btn('Resume', () => { location.hash = 'session'; }, 'primary'),
        btn('End it', () => {
          if (confirm('End this session? Completed sets are kept in your history.')) { finish(false); if (view() === 'home') render(); }
        }, 'secondary'))),
    h('h1', {}, "Today's session"),
    h('section', { class: 'card' },
      h('label', { class: 'field-label', htmlFor: 'week' }, 'Program week'),
      h('div', { class: 'stepper' },
        btn('−', () => setWeek(settings.week - 1), 'step', { 'aria-label': 'Previous week' }),
        weekSel,
        btn('+', () => setWeek(settings.week + 1), 'step', { 'aria-label': 'Next week' })),
      summary),
    h('section', { class: 'card' },
      h('h2', {}, 'Exercises'),
      h('p', { class: 'muted' }, 'Uncheck any you want to leave out, and pick a level.'),
      h('ul', { class: 'exercises' }, rows),
      warn),
    h('section', { class: 'card' },
      h('h2', {}, 'Options'),
      h('label', { class: 'inline' }, 'Rest between sets', rest),
      toggle('sound', 'Sound when a timer ends'),
      toggle('warmup', '5-minute warm-up'),
      toggle('cooldown', '5-minute cool-down'),
      h('p', { class: 'muted' }, 'Warm-up and cool-down come from the original 2020 protocol: walk on the spot and stretch.')),
    h('div', { class: 'sticky' }, startBtn),
    h('div', { id: 'install' }),
    h('p', { class: 'muted' }, 'Stop for chest pain, fainting, unusual breathlessness or sharp joint pain. ', h('a', { href: '#about' }, 'Read before your first session.')),
  );
  updateInstall();
}

function progressBar() {
  const sets = session.steps.filter((s) => s.type === 'set');
  const passed = session.steps.slice(0, session.idx).filter((s) => s.type === 'set').length;
  return h('div', { class: 'progress' },
    h('progress', { max: sets.length, value: passed, 'aria-label': 'Session progress' }),
    h('span', {}, `${passed} of ${sets.length} sets`));
}

const noticeBox = () => (session.notice ? h('p', { class: 'notice' }, session.notice) : null);

function sessionFooter() {
  const prev = previousIndex();
  return h('div', { class: 'footer-actions' },
    prev >= 0 && btn('Previous set', () => { session.notice = null; goTo(prev); }, 'link'),
    current().ex && btn('Skip exercise', () => skipExercise(), 'link'),
    btn('End session', () => {
      if (confirm(session.results.length ? 'End now? Completed sets are kept in your history.' : 'End now? Nothing has been completed yet.')) finish(false);
    }, 'link'));
}

function timerView(step) {
  const title = { rest: 'Rest', warmup: 'Warm-up', cooldown: 'Cool-down' }[step.type];
  const paused = session.timer.endAt === null;
  const upNext = step.type === 'rest'
    ? [h('h2', {}, 'Up next'), h('p', { class: 'next' }, levelOf(step.ex, session.levels[step.ex]).name), h('p', { class: 'muted' }, `Set ${step.set} of ${step.sets}`)]
    : [h('p', {}, 'Walk on the spot and stretch at an easy pace.')];
  const skipLabel = { rest: 'Skip rest', warmup: 'Skip warm-up', cooldown: 'Finish session' }[step.type];
  show(
    storageWarning(), progressBar(), noticeBox(),
    h('section', { class: 'card timer' },
      h('h1', {}, title),
      h('div', { id: 'clock', class: 'clock', role: 'timer' }, formatTime(timeLeft())),
      h('progress', { id: 'clock-bar', max: session.timer.total, value: Math.max(0, timeLeft()), 'aria-hidden': 'true' }),
      h('div', { class: 'row' },
        btn(paused ? 'Resume' : 'Pause', () => {
          if (paused) { session.timer.endAt = Date.now() + session.timer.left * 1000; session.timer.left = null; } else { session.timer.left = Math.max(0, timeLeft()); session.timer.endAt = null; }
          saveSession(); render();
        }, 'secondary', { id: 'pause-btn' }),
        btn('+30 s', () => {
          if (session.timer.endAt === null) session.timer.left += 30; else session.timer.endAt += 30000;
          session.timer.total = Math.max(session.timer.total, timeLeft());
          saveSession(); render();
        }, 'secondary', { id: 'extend-btn' })),
      btn(skipLabel, () => goTo(session.idx + 1), 'primary')),
    h('section', { class: 'card' }, upNext),
    sessionFooter(),
  );
}

function setView(step) {
  const ex = exerciseById(step.ex);
  const lvl = levelOf(ex.id, session.levels[ex.id]);
  const [lo, hi] = weekPlan(session.week).effort;
  const saved = session.results.find((r) => r.ex === ex.id && r.set === step.set);
  const last = lastResult(ex.id);
  const earlier = session.results.filter((r) => r.ex === ex.id && r.set < step.set).at(-1);
  const prefillBand = saved?.band || earlier?.band || (last?.level === lvl.id ? last.band : '') || '';
  const seconds = ex.unit === 'seconds';

  const value = h('input', { type: 'number', id: 'value', inputMode: 'numeric', min: '0', max: '999', step: '1', value: saved?.value ?? '' });
  const bump = (d) => {
    const n = value.value === '' ? (last?.value ?? 10) : Number(value.value) + d;
    value.value = String(Math.min(999, Math.max(0, n)));
  };
  const band = lvl.band ? h('input', { type: 'text', id: 'band', maxLength: 40, placeholder: 'For example, green', value: prefillBand }) : null;
  const error = h('p', { class: 'error', role: 'alert' });
  const radios = Array.from({ length: 11 }, (_, n) => h('label', { class: n >= lo && n <= hi ? 'omni target' : 'omni' },
    h('input', { type: 'radio', name: 'effort', value: String(n), checked: saved?.effort === n, 'aria-label': OMNI_LABELS[n] ? `${n}, ${OMNI_LABELS[n]}` : String(n) }),
    h('span', {}, String(n))));
  const getEffort = () => {
    const picked = app.querySelector('input[name=effort]:checked');
    return picked ? Number(picked.value) : null;
  };

  const complete = (logged) => {
    const result = { ex: ex.id, set: step.set, level: lvl.id, value: null, effort: null, band: '' };
    if (logged) {
      const n = Number(value.value);
      if (value.value === '' || !Number.isInteger(n) || n < 0 || n > 999) {
        error.textContent = `Enter ${seconds ? 'seconds' : 'reps'} as a whole number, or continue without logging.`;
        value.focus();
        return;
      }
      Object.assign(result, { value: n, effort: getEffort(), band: band ? band.value.trim() : '' });
    }
    putResult(result);
    const tip = logged ? feedback({ week: session.week, ...result }) : null;
    session.notice = tip ? `${lvl.name}: ${tip}` : null;
    goTo(session.idx + 1);
  };

  const levelSelect = ex.levels.length > 1 ? h('select', {
    id: 'level',
    onchange: (e) => {
      session.levels[ex.id] = e.target.value;
      settings.levels[ex.id] = e.target.value;
      session.hold = null;
      saveSettings(); saveSession(); render();
    },
  }, ex.levels.map((l) => h('option', { value: l.id }, l.name))) : null;
  if (levelSelect) levelSelect.value = lvl.id;

  const running = session.hold?.startAt != null;
  const holdBox = seconds && h('div', { class: 'hold' },
    h('div', { id: 'hold', class: 'clock', role: 'timer' }, formatTime(Math.floor(holdTime()))),
    h('div', { class: 'row' },
      btn(running ? 'Stop' : session.hold ? 'Continue' : 'Start hold', () => {
        if (running) session.hold = { acc: holdTime(), startAt: null };
        else session.hold = { acc: session.hold?.acc ?? 0, startAt: Date.now() };
        saveSession();
        render();
        if (running) document.getElementById('value').value = String(Math.round(session.hold.acc));
      }, running ? 'primary' : 'secondary', { id: 'hold-btn' }),
      session.hold && !running && btn('Reset', () => { session.hold = null; saveSession(); render(); }, 'secondary')));
  if (seconds && session.hold && !running && value.value === '') value.value = String(Math.round(session.hold.acc));

  const prevStep = session.steps[session.idx - 1];
  const offerRest = step.set === 1 && prevStep?.type === 'set';

  show(
    storageWarning(), progressBar(), noticeBox(),
    h('p', { class: 'eyebrow' }, `${ex.name} · set ${step.set} of ${step.sets}`),
    h('h1', {}, lvl.name),
    h('p', { class: 'muted' }, `${ex.works}. Equipment: ${lvl.equipment}.`),
    h('p', { class: 'goal' }, h('strong', {}, `Effort target ${lo}-${hi}`),
      seconds ? ' Hold until your muscles reach this effort.' : ` Do reps until your muscles reach this effort${lvl.perSide ? ', on each side' : ''}.`),
    last && h('p', { class: 'muted' }, `Last time (${levelOf(ex.id, last.level).name}): ${describe(last)}.`),
    offerRest && btn('Rest first', () => {
      session.steps.splice(session.idx, 0, { type: 'rest', ex: ex.id, set: step.set, sets: step.sets });
      session.notice = null;
      goTo(session.idx);
    }, 'secondary'),
    h('section', { class: 'card' },
      h('h2', {}, 'How to do it'),
      h('ol', {}, lvl.steps.map((s) => h('li', {}, s))),
      h('h3', {}, 'Avoid'),
      h('ul', {}, lvl.avoid.map((s) => h('li', {}, s))),
      h('a', { class: 'video', href: lvl.video.url, target: '_blank', rel: 'noopener' }, `▶ ${lvl.video.title}`, h('small', {}, `${lvl.video.channel}, YouTube`)),
      levelSelect && h('label', { class: 'inline' }, 'Level', levelSelect),
      h('p', { class: 'muted' }, ex.levelSource)),
    h('section', { class: 'card' },
      h('h2', {}, 'Log this set'),
      holdBox,
      h('label', { class: 'field-label', htmlFor: 'value' }, seconds ? 'Seconds held' : lvl.perSide ? 'Reps per side' : 'Reps'),
      h('div', { class: 'stepper' },
        btn('−', () => bump(-1), 'step', { 'aria-label': 'Decrease' }), value, btn('+', () => bump(1), 'step', { 'aria-label': 'Increase' })),
      band && [h('label', { class: 'field-label', htmlFor: 'band' }, 'Band'), band],
      h('fieldset', {},
        h('legend', {}, 'How hard did the working muscles feel? (OMNI-RES)'),
        h('div', { class: 'omni-grid' }, radios),
        h('p', { class: 'anchors' }, '0 extremely easy · 2 easy · 4 somewhat easy · 6 somewhat hard · 8 hard · 10 extremely hard')),
      error,
      btn('Log set and continue', () => complete(true), 'primary'),
      btn('Continue without logging', () => complete(false), 'link')),
    sessionFooter(),
  );
}

function sessionView() {
  if (!session) { location.replace('#home'); return; }
  const step = current();
  if (step.type === 'set') setView(step); else timerView(step);
}

const dateText = (ms) => new Date(ms).toLocaleString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function resultList(entry, withTips) {
  return EXERCISES.filter((e) => entry.results.some((r) => r.ex === e.id)).map((e) => {
    const rs = entry.results.filter((r) => r.ex === e.id);
    const tip = withTips ? rs.map((r) => feedback({ week: entry.week, ...r })).filter(Boolean).at(-1) : null;
    return h('div', { class: 'result' }, h('h3', {}, e.name),
      h('ul', {}, rs.map((r) => h('li', {}, `${levelOf(e.id, r.level).name}: ${describe(r)}`))),
      tip && h('p', { class: 'notice' }, tip));
  });
}

function summaryView() {
  const entry = history[0];
  if (!entry) { location.replace('#home'); return; }
  show(
    storageWarning(),
    h('h1', {}, entry.complete ? 'Session complete' : 'Session ended early'),
    h('p', { class: 'muted' }, `${dateText(entry.endedAt)}, week ${entry.week}`),
    h('section', { class: 'card' }, resultList(entry, true)),
    h('a', { class: 'button primary', href: '#home' }, 'Done'),
  );
}

function exportHistory() {
  const blob = new Blob([JSON.stringify({ app: 'lean-prep', exportedAt: new Date().toISOString(), history }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: 'lean-prep-history.json' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function historyView() {
  show(
    storageWarning(),
    h('h1', {}, 'History'),
    h('p', { class: 'muted' }, 'Saved only in this browser on this device. Clearing browser data removes it, so export a copy now and then.'),
    history.length === 0 && h('p', {}, 'No sessions yet.'),
    history.length > 0 && h('div', { class: 'row' },
      btn('Export JSON', exportHistory, 'secondary'),
      btn('Clear all', () => {
        if (!confirm('Delete all saved sessions? This cannot be undone.')) return;
        history = [];
        save('history', null);
        render();
      }, 'secondary danger')),
    history.map((entry) => h('details', { class: 'card' },
      h('summary', {}, `${dateText(entry.endedAt)} · week ${entry.week}${entry.complete ? '' : ' · ended early'}`),
      resultList(entry, false))),
  );
}

function aboutView() {
  const li = (...c) => h('li', {}, ...c);
  show(
    h('h1', {}, 'About'),
    h('section', { class: 'card' },
      h('h2', {}, 'Before your first session'),
      h('ul', {},
        li('Get your blood pressure checked and talk to your doctor. The trial excludes people at 160/100 mm Hg or higher and people with conditions that make exercise unsafe.'),
        li('Stop and get medical help for chest pain, fainting or unusual breathlessness. Stop for sharp joint pain.'),
        li('Breathe throughout each rep.'),
        li('Check bands for tears, wear shoes, anchor bands securely and keep your face out of their path.'))),
    h('section', { class: 'card' },
      h('h2', {}, 'Where this comes from'),
      h('p', {}, 'This site follows the resistance exercise arm of the ', link('https://pmc.ncbi.nlm.nih.gov/articles/PMC13110620/', 'LEAN-PREP trial protocol'),
        ' (Alawadhi et al., BMJ Open 2026), adapted under ', link('https://creativecommons.org/licenses/by-nc/4.0/', 'CC BY-NC 4.0'),
        '. It is an independent, non-commercial tool and is not affiliated with or endorsed by the authors.'),
      h('ul', {},
        li('No LEAN-PREP results had been found as of November 2026. A closely related program was tested in ', link('https://doi.org/10.1002/dmrr.3677', 'Al Ozairi et al. 2023'), '.'),
        li('Trial participants were starting semaglutide or tirzepatide.'),
        li('The trial includes supervised sessions: the first three, week 4, and every 4 weeks. This site does not replace them.'))),
    h('section', { class: 'card' },
      h('h2', {}, 'From the paper'),
      h('ul', {},
        li('Seven exercises in this order, three times a week.'),
        li('Week 1: one set at effort 3-5. Weeks 2-4: one set at 8-10. Weeks 5-9: two sets. Week 10 on: three sets.'),
        li('2 minutes of rest between sets.'),
        li('Progress to the next level at 20 reps.'),
        li('Exercises can be split through the day, and alternatives are allowed.'))),
    h('section', { class: 'card' },
      h('h2', {}, 'Added by this site'),
      h('ul', {},
        li('Exercise levels, which the paper does not list. Sit-to-stand, squat and the press-up levels come from a ', link('https://pmc.ncbi.nlm.nih.gov/articles/PMC12647125/', 'related trial'), '; the rest are common progressions.'),
        li('Form notes. Squat notes draw on ', link('https://health.clevelandclinic.org/proper-squat-form', 'Cleveland Clinic'), ' and lateral raise notes on ', link('https://liftosaur.com/exercises/band-lateral-raise', 'Liftosaur'), '. The others are general guidance written for this site and have not been reviewed by a clinician.'),
        li('Video links, chosen by title, description and preview frames. The people in them are not part of the trial.'),
        li('Suggestions after each set, and optional rest between exercises, which the paper does not specify.'),
        li('Optional warm-up and cool-down, from the ', link('https://pmc.ncbi.nlm.nih.gov/articles/PMC7310149/', 'original 2020 protocol'), '.'))),
    h('section', { class: 'card' },
      h('h2', {}, 'The effort scale'),
      h('p', {}, 'The paper uses the OMNI Resistance Exercise Scale, citing ', link('https://doi.org/10.1519/R-17224.1', 'Lagally and Robertson 2006'), '. It runs from 0 (extremely easy) to 10 (extremely hard) and rates how hard the working muscles feel. The original has pictures, which are not shown here.')),
    h('section', { class: 'card' },
      h('h2', {}, 'Privacy and limits'),
      h('p', {}, 'Everything runs on your device. There are no accounts, analytics or cookies, and workout data is never uploaded. Opening a video takes you to YouTube.'),
      h('p', {}, 'The screen is kept on during a session where the browser allows it. If the phone is locked, a timer may not sound until you return.'),
      h('div', { id: 'install' })),
  );
  updateInstall();
}

/* ---------- routing ---------- */

const views = { home: homeView, session: sessionView, summary: summaryView, history: historyView, about: aboutView };
function view() {
  const name = location.hash.slice(1);
  return Object.hasOwn(views, name) ? name : 'home';
}
function render() {
  views[view()]();
  updateBanner();
  syncWakeLock();
}

window.addEventListener('hashchange', render);
document.addEventListener('visibilitychange', () => { tick(); syncWakeLock(); });
render();
