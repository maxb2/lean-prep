// Program data and pure rules. No DOM access, so it can be tested with Node.

export const MAX_WEEK = 26;
export const DEFAULT_REST = 120;
export const PROGRESSION_REPS = 20;

export const OMNI_LABELS = {
  0: 'Extremely easy',
  2: 'Easy',
  4: 'Somewhat easy',
  6: 'Somewhat hard',
  8: 'Hard',
  10: 'Extremely hard',
};

const yt = (id, title, channel) => ({ url: `https://www.youtube.com/watch?v=${id}`, title, channel });

// Order is the LEAN-PREP order. Levels are additions: the paper does not list them.
export const EXERCISES = [
  {
    id: 'squat', name: 'Squat', unit: 'reps', works: 'Thighs and glutes',
    levelSource: 'Sit-to-stand and squat come from a related trial (hybrid workers). The band version is an addition.',
    levels: [
      {
        id: 'sit-to-stand', name: 'Sit-to-stand', equipment: 'Sturdy chair against a wall',
        steps: ['Sit near the front edge of the chair, feet about shoulder-width apart.', 'Lean forward slightly from the hips and push through your feet to stand tall.', 'Reach your hips back and lower with control until you are seated.'],
        avoid: ['Dropping onto the chair', 'Knees collapsing inward'],
        video: yt('ITv-_BkcrD0', 'Sit to Stand', 'Baptist Health'),
      },
      {
        id: 'bodyweight', name: 'Squat', equipment: 'None',
        steps: ['Stand with feet shoulder-width apart, toes pointed slightly out.', 'Push your hips back as if sitting into a chair, chest up, back straight.', 'Lower until your thighs are about parallel to the floor, or as far as is comfortable, with knees in line with your toes.', 'Push back up to standing. Breathe in going down and out coming up.'],
        avoid: ['Knees collapsing inward', 'Heels lifting', 'Bouncing out of the bottom'],
        video: yt('P-yaD24bUE8', 'Bodyweight Squat Tutorial', 'Runna'),
      },
      {
        id: 'band', name: 'Band squat', equipment: 'Long band with handles', band: true,
        steps: ['Stand on the middle of the band with feet shoulder-width apart.', 'Hold the handles next to your shoulders, with the band behind your arms.', 'Squat as usual and keep the handles still.', 'Stand up against the band.'],
        avoid: ['Band slipping out from under your shoes', 'Rounding your back', 'Knees collapsing inward'],
        video: yt('duP-UZsfOaQ', 'How To Do Resistance Band Squat', 'Get Healthy U'),
      },
    ],
  },
  {
    id: 'press-up', name: 'Press-up', unit: 'reps', works: 'Chest, shoulders and triceps',
    levelSource: 'These three levels come from a related trial (hybrid workers).',
    levels: [
      {
        id: 'counter', name: 'Counter press-up', equipment: 'Kitchen counter or fixed, sturdy surface',
        steps: ['Put your hands on the edge, slightly wider than your shoulders.', 'Walk your feet back until your body is a straight line from head to heels.', 'Bend your elbows to bring your chest toward the edge.', 'Push away until your arms are straight.'],
        avoid: ['Using furniture that can slide or tip', 'Hips sagging', 'Elbows flaring straight out'],
        video: yt('GDTFPZFz960', 'Counter Push Up Exercise', 'Husky Orthopaedics'),
      },
      {
        id: 'knees', name: 'Knee press-up', equipment: 'Mat or soft floor',
        steps: ['Start on hands and knees, hands slightly wider than your shoulders.', 'Move your knees back until you are straight from head to knees.', 'Lower your chest toward the floor with your core tight.', 'Push back up.'],
        avoid: ['Bending at the hips', 'Letting your lower back sag', 'Dropping your head'],
        video: yt('WcHtt6zT3Go', 'Give yourself 10 knee push-ups', 'Mayo Clinic'),
      },
      {
        id: 'full', name: 'Full press-up', equipment: 'Mat or floor',
        steps: ['Start with straight arms, hands slightly wider than your shoulders, toes on the floor.', 'Keep a straight line from head to heels.', 'Lower your chest toward the floor.', 'Push back up without losing the straight line.'],
        avoid: ['Hips sagging or lifting', 'Elbows flaring straight out', 'Half-depth reps'],
        video: yt('lsRAK6cr5kY', 'How to Do a Push Up', 'wikiHow'),
      },
    ],
  },
  {
    id: 'calf-raise', name: 'Calf raise', unit: 'reps', works: 'Calves',
    levelSource: 'Levels are common progressions, not from the paper.',
    levels: [
      {
        id: 'two-leg', name: 'Two-leg calf raise', equipment: 'Wall or counter for balance',
        steps: ['Stand tall with feet hip-width apart and fingertips on the wall.', 'Rise onto the balls of your feet as high as you can.', 'Pause briefly at the top.', 'Lower slowly until your heels touch down.'],
        avoid: ['Bouncing', 'Rolling onto the outside of your feet', 'Leaning into the wall'],
        video: yt('k8ipHzKeAkQ', 'Standing Calf Raises', "Children's Hospital Colorado"),
      },
      {
        id: 'single-leg', name: 'Single-leg calf raise', equipment: 'Wall or counter for balance', perSide: true,
        steps: ['Stand on one foot with fingertips on the wall.', 'Rise onto the ball of that foot as high as you can.', 'Pause, then lower slowly.', 'Finish one side, then switch. Log reps per side.'],
        avoid: ['Pushing up with your hands', 'Bouncing', 'Ankle rolling outward'],
        video: yt('qPd73snQfUs', 'Single-Leg Calf Raise', 'Hospital for Special Surgery'),
      },
    ],
  },
  {
    id: 'low-row', name: 'Band seated low row', unit: 'reps', works: 'Upper back and arms',
    levelSource: 'Progress by using a stronger band.',
    levels: [
      {
        id: 'band', name: 'Band seated low row', equipment: 'Long band, ideally with handles; shoes on', band: true,
        steps: ['Sit on the floor with legs out in front and knees slightly bent.', 'Loop the middle of the band securely around both feet and hold the ends, arms straight.', 'Sit tall and pull your hands toward your lower ribs, elbows close to your body.', 'Squeeze your shoulder blades together, then return slowly.'],
        avoid: ['Band slipping off your feet toward your face', 'Rocking back and forth', 'Shrugging your shoulders'],
        video: yt('LSkyinhmA8k', 'How To Do A Resistance Band Row', 'Get Healthy U'),
      },
    ],
  },
  {
    id: 'lunge', name: 'Lunge', unit: 'reps', works: 'Thighs and glutes',
    levelSource: 'Levels are common progressions, not from the paper.',
    levels: [
      {
        id: 'split-squat', name: 'Split squat', equipment: 'Chair or counter for balance', perSide: true,
        steps: ['Stand with one foot well in front of the other, feet hip-width apart for balance.', 'Bend both knees and lower straight down as far as is comfortable.', 'Push through the front foot to rise. Your feet stay where they are.', 'Finish one side, then switch. Log reps per side.'],
        avoid: ['Standing as if on a tightrope', 'Front knee collapsing inward', 'Front heel lifting'],
        video: yt('SGHnCftrZkA', "Beginner's Guide: Split Squat", 'SilverSneakers'),
      },
      {
        id: 'reverse', name: 'Reverse lunge', equipment: 'None', perSide: true,
        steps: ['Stand tall, then step one foot back.', 'Bend both knees and lower with control.', 'Push through the front foot to return to standing.', 'Log reps per side.'],
        avoid: ['Pushing mainly off the back foot', 'Front knee collapsing inward', 'Back knee hitting the floor'],
        video: yt('Ry-wqegeKlE', 'How To Perform The Reverse Lunge', 'Dr. Carl Baird'),
      },
      {
        id: 'forward', name: 'Forward lunge', equipment: 'None', perSide: true,
        steps: ['Stand tall, then step one foot forward.', 'Bend both knees and lower with control.', 'Push off the front foot to return to standing.', 'Log reps per side.'],
        avoid: ['Landing heavily', 'Front knee collapsing inward', 'Tipping your body forward'],
        video: yt('MxfTNXSFiYI', 'Forward Lunges Exercise Demonstration', 'MedStar Health'),
      },
    ],
  },
  {
    id: 'lateral-raise', name: 'Band lateral raise', unit: 'reps', works: 'Shoulders',
    levelSource: 'Progress by using a stronger band.',
    levels: [
      {
        id: 'band', name: 'Band lateral raise', equipment: 'Long band, ideally with handles; shoes on', band: true,
        steps: ['Stand on the middle of the band and hold one end in each hand, palms facing in.', 'With a slight bend in your elbows, lift your arms out to the sides.', 'Stop when your arms are parallel to the floor.', 'Lower slowly. Breathe out lifting and in lowering.'],
        avoid: ['Lifting above shoulder height', 'Swinging or leaning', 'Shrugging your shoulders'],
        video: yt('iQlrRrZTrBs', 'Band Lateral Raise', 'FitnessBlender'),
      },
    ],
  },
  {
    id: 'plank', name: 'Plank', unit: 'seconds', works: 'Core',
    levelSource: 'Levels are common progressions, not from the paper. The paper gives no hold time, so hold until you reach the effort target.',
    levels: [
      {
        id: 'knees', name: 'Knee plank', equipment: 'Mat or soft floor',
        steps: ['Lie face down, then prop yourself on your forearms, elbows under your shoulders.', 'Lift your hips, keeping your knees on the floor.', 'Hold a straight line from head to knees.', 'Keep breathing throughout.'],
        avoid: ['Hips sagging or lifting', 'Holding your breath', 'Dropping your head'],
        video: yt('iB3aVW6CauM', 'Basic Knee Plank', 'Campbell Clinic Orthopaedics'),
      },
      {
        id: 'forearm', name: 'Forearm plank', equipment: 'Mat or floor',
        steps: ['Prop yourself on your forearms, elbows under your shoulders, toes on the floor.', 'Lift your hips and tighten your stomach and glutes.', 'Hold a straight line from head to heels.', 'Keep breathing throughout.'],
        avoid: ['Lower back sagging', 'Hips lifting high', 'Holding your breath'],
        video: yt('3QZlgJ40LfU', 'Demonstration of a Forearm Plank', 'Hospital for Special Surgery'),
      },
    ],
  },
];

export const exerciseById = (id) => EXERCISES.find((e) => e.id === id);

export function levelOf(exId, levelId) {
  const ex = exerciseById(exId);
  return ex.levels.find((l) => l.id === levelId) ?? ex.levels[0];
}

export function nextLevel(exId, levelId) {
  const { levels } = exerciseById(exId);
  return levels[levels.indexOf(levelOf(exId, levelId)) + 1] ?? null;
}

export function clampWeek(week) {
  const n = Math.trunc(Number(week));
  return Number.isFinite(n) ? Math.min(MAX_WEEK, Math.max(1, n)) : 1;
}

export function weekPlan(week) {
  const w = clampWeek(week);
  return {
    week: w,
    sets: w <= 4 ? 1 : w <= 9 ? 2 : 3,
    effort: w === 1 ? [3, 5] : [8, 10],
  };
}

// The paper specifies rest between sets only, so nothing is added between exercises.
export function buildSteps({ week, exerciseIds, warmup = false, cooldown = false }) {
  const { sets } = weekPlan(week);
  const steps = [];
  for (const { id } of EXERCISES) {
    if (!exerciseIds.includes(id)) continue;
    for (let set = 1; set <= sets; set += 1) {
      if (set > 1) steps.push({ type: 'rest', ex: id, set, sets });
      steps.push({ type: 'set', ex: id, set, sets });
    }
  }
  if (!steps.length) return [];
  if (warmup) steps.unshift({ type: 'warmup' });
  if (cooldown) steps.push({ type: 'cooldown' });
  return steps;
}

export function feedback({ week, ex: exId, level, value, effort }) {
  const ex = exerciseById(exId);
  const [lo, hi] = weekPlan(week).effort;
  const lvl = levelOf(exId, level);
  const next = nextLevel(exId, level);
  const harder = next
    ? `${next.name.toLowerCase()}${lvl.band ? ' or a stronger band' : ''}`
    : lvl.band ? 'a stronger band' : 'slower reps or added resistance';

  if (effort != null && effort > hi) {
    return `That was above the ${lo}-${hi} target. Ease off next set: fewer reps or an easier version.`;
  }
  if (ex.unit === 'reps' && value != null && value >= PROGRESSION_REPS) {
    return `You reached ${PROGRESSION_REPS} reps. Time to progress: try ${harder}.`;
  }
  if (effort != null && effort < lo) {
    if (ex.unit === 'seconds') {
      return `That was below the ${lo}-${hi} target. Hold longer${next ? `, or try ${next.name.toLowerCase()}` : ''}.`;
    }
    return `That was below the ${lo}-${hi} target. Do more reps or try ${harder}.`;
  }
  return null;
}

export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
