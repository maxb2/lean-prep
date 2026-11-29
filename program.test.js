import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { EXERCISES, buildSteps, clampWeek, feedback, formatTime, nextLevel, weekPlan } from './program.js';

const all = EXERCISES.map((e) => e.id);
const ofType = (steps, t) => steps.filter((s) => s.type === t);

test('week rules match the protocol', () => {
  const expected = { 1: [1, [3, 5]], 2: [1, [8, 10]], 4: [1, [8, 10]], 5: [2, [8, 10]], 9: [2, [8, 10]], 10: [3, [8, 10]], 26: [3, [8, 10]] };
  for (const [week, [sets, effort]] of Object.entries(expected)) {
    assert.deepEqual(weekPlan(week), { week: Number(week), sets, effort });
  }
});

test('week is clamped', () => {
  assert.equal(clampWeek('x'), 1);
  assert.equal(clampWeek(-2), 1);
  assert.equal(clampWeek(99), 26);
});

test('exercise order matches the protocol', () => {
  assert.deepEqual(all, ['squat', 'press-up', 'calf-raise', 'low-row', 'lunge', 'lateral-raise', 'plank']);
  assert.deepEqual(buildSteps({ week: 1, exerciseIds: [...all].reverse() }).map((s) => s.ex), all);
});

test('weeks 1-4 have no automatic rest; later weeks rest only between sets', () => {
  assert.equal(ofType(buildSteps({ week: 4, exerciseIds: all }), 'rest').length, 0);
  assert.equal(ofType(buildSteps({ week: 5, exerciseIds: all }), 'rest').length, 7);
  const ten = buildSteps({ week: 10, exerciseIds: all });
  assert.equal(ofType(ten, 'rest').length, 14);
  ten.forEach((s, i) => {
    if (s.type !== 'rest') return;
    assert.equal(ten[i - 1].ex, ten[i + 1].ex);
    assert.equal(ten[i + 1].set, s.set);
  });
});

test('exclusions, single exercise, none selected', () => {
  const some = buildSteps({ week: 5, exerciseIds: all.filter((i) => i !== 'lunge') });
  assert.ok(!some.some((s) => s.ex === 'lunge'));
  assert.deepEqual(buildSteps({ week: 5, exerciseIds: ['plank'] }).map((s) => s.type), ['set', 'rest', 'set']);
  assert.deepEqual(buildSteps({ week: 5, exerciseIds: [], warmup: true, cooldown: true }), []);
});

test('warm-up and cool-down wrap the session', () => {
  const t = buildSteps({ week: 1, exerciseIds: ['squat'], warmup: true, cooldown: true }).map((s) => s.type);
  assert.deepEqual(t, ['warmup', 'set', 'cooldown']);
});

test('feedback', () => {
  const f = (o) => feedback({ week: 2, ex: 'squat', level: 'sit-to-stand', value: 12, effort: 8, ...o });
  assert.equal(f({}), null);
  assert.match(f({ value: 20 }), /try squat/);
  assert.match(f({ level: 'band', value: 20 }), /stronger band/);
  assert.match(f({ effort: 7 }), /below the 8-10/);
  assert.match(f({ week: 1, effort: 6 }), /above the 3-5/);
  assert.match(f({ week: 1, effort: 6, value: 25 }), /above the 3-5/);
  assert.equal(f({ week: 1, effort: 4 }), null);
  assert.match(f({ ex: 'plank', level: 'knees', value: 30, effort: 5 }), /Hold longer/);
  assert.equal(f({ ex: 'plank', level: 'knees', value: 60, effort: 9 }), null);
  assert.equal(f({ value: null, effort: null }), null);
});

test('levels and time', () => {
  assert.equal(nextLevel('press-up', 'full'), null);
  assert.equal(nextLevel('press-up', 'counter').id, 'knees');
  assert.equal(formatTime(120), '2:00');
  assert.equal(formatTime(0.2), '0:01');
  assert.equal(formatTime(-5), '0:00');
});

test('service worker version matches the cached files', () => {
  const sw = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  const assets = [...sw.match(/ASSETS = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const hash = createHash('sha256');
  assets.forEach((a) => hash.update(readFileSync(new URL(a, import.meta.url))));
  assert.equal(sw.match(/VERSION = '([^']+)'/)[1], hash.digest('hex').slice(0, 10), 'update VERSION in sw.js');
});
