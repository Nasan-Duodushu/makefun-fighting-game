// The match: two fighters, a round timer, best-of-3 rounds, projectiles,
// hit sparks, hitstop and screen shake. Pure logic — no canvas, no DOM —
// so the same code drives the game, the headless tests and the screenshots.
import { FLOOR_Y, MOVES, ROUNDS_TO_WIN, ROUND_TIME, STAGE, STEP } from './config.js';
import { applyHit, attackConnects, createFighter, gap, startAttack, stepFighter } from './fighters.js';
import { createRandom } from './random.js';

export const EVENT_ROUND_END = 1;
export const EVENT_MATCH_END = 2;

export function createWorld(seed = 1) {
  const rng = createRandom(seed);
  return {
    seed, rng,
    p1: createFighter('saffron', 420, 1),
    p2: createFighter('basil', 860, -1),
    projectiles: [], sparks: [], floats: [],
    round: 1, timer: ROUND_TIME, phase: 'intro', phaseTime: 0,
    hitstop: 0, shake: 0, winner: null, roundWinner: null,
    message: '', messageTime: 0,
    ai: { p1: false, p2: false },
    stats: { hits: 0, blocks: 0, specials: 0 },
  };
}

export function resetRound(w) {
  w.p1 = createFighter('saffron', 420, 1);
  w.p2 = createFighter('basil', 860, -1);
  w.p1.roundsWon = w.roundsWonP1 ?? 0;
  w.p2.roundsWon = w.roundsWonP2 ?? 0;
  w.projectiles = []; w.sparks = []; w.floats = [];
  w.timer = ROUND_TIME; w.phase = 'intro'; w.phaseTime = 0;
  w.hitstop = 0; w.shake = 0; w.roundWinner = null;
  w.message = `ROUND ${w.round}`; w.messageTime = 1.4;
}

function keepRounds(w) {
  w.roundsWonP1 = w.p1.roundsWon;
  w.roundsWonP2 = w.p2.roundsWon;
}

export function startMatch(w) {
  w.p1.roundsWon = 0; w.p2.roundsWon = 0; w.round = 1; w.winner = null;
  keepRounds(w);
  resetRound(w);
}

function spawnProjectile(w, owner, target) {
  const dir = owner.facing;
  const spec = MOVES.special;
  w.projectiles.push({
    x: owner.x + dir * (owner.def.width / 2 + 14), y: FLOOR_Y - owner.def.height * 0.62,
    vx: dir * spec.speed, owner: owner.id, damage: spec.damage, chip: spec.chip,
    hitstun: spec.hitstun, blockstun: spec.blockstun, hitstop: spec.hitstop, pushback: spec.pushback,
    kind: owner.def.projectile, colour: owner.def.projectileColour, alive: true,
  });
  w.stats.specials += 1;
}

function addSpark(w, x, y, colour, big) {
  w.sparks.push({ x, y, colour, life: big ? 0.28 : 0.16, max: big ? 0.28 : 0.16, big });
  if (w.sparks.length > 40) w.sparks.shift();
}

function addFloat(w, x, y, text, colour) {
  w.floats.push({ x, y, text, colour, life: 0.8 });
  if (w.floats.length > 12) w.floats.shift();
}

/** The simple AI that drives both chefs in the staged screenshots (and in
 *  the title-screen attract mode): walk into range, attack, sometimes block,
 *  sometimes jump, throw the special when it is ready and the gap is wide. */
export function aiInput(w, me, foe) {
  const d = gap(me, foe);
  const r = w.rng();
  const input = { left: false, right: false, jump: false, block: false, jab: false, sweep: false, special: false };
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';
  if (me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'down') return input;
  // Block sometimes when the foe is mid-attack and close.
  if (foe.state === 'attack' && d < 130 && r < 0.35) { input.block = true; return input; }
  if (d > 95) {
    input[toward] = true;
    if (r < 0.04) input.jump = true;
    if (d > 320 && me.specialCooldown <= 0 && r < 0.25) input.special = true;
  } else if (d > 60) {
    if (r < 0.5) input.sweep = true;
    else if (r < 0.8) input.jab = true;
    else input[toward] = true;
  } else {
    if (r < 0.55) input.jab = true;
    else if (r < 0.8) input.sweep = true;
    else input[away] = true;
  }
  if (me.specialCooldown <= 0 && d > 200 && r < 0.08) input.special = true;
  return input;
}

function endRound(w, winner) {
  w.roundWinner = winner;
  winner.roundsWon += 1;
  keepRounds(w);
  w.phase = 'roundEnd'; w.phaseTime = 0;
  w.message = winner.def.name + ' TAKES ROUND ' + w.round;
  w.messageTime = 2.2;
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    w.phase = 'matchEnd'; w.winner = winner;
    w.message = winner.def.name + ' WINS THE DUEL';
    w.messageTime = 4;
  }
}

/**
 * Advance the match dt seconds. `inputs` is { p1, p2 } of fighter inputs;
 * when a side's ai flag is set, the AI overrides that side's input.
 * Returns EVENT_ROUND_END / EVENT_MATCH_END (0 otherwise).
 */
export function stepWorld(w, inputs, dt = STEP) {
  // Hitstop freezes the fighters (but sparks/floats keep animating).
  if (w.hitstop > 0) {
    w.hitstop -= dt;
    tickFx(w, dt);
    return 0;
  }
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 3);

  if (w.phase === 'intro') {
    w.phaseTime += dt;
    w.messageTime = Math.max(0, w.messageTime - dt);
    if (w.phaseTime >= 1.4) { w.phase = 'fight'; w.message = 'FIGHT!'; w.messageTime = 0.7; }
    tickFx(w, dt);
    return 0;
  }
  if (w.phase === 'roundEnd') {
    w.phaseTime += dt;
    w.messageTime = Math.max(0, w.messageTime - dt);
    if (w.phaseTime >= 2.2) {
      w.round += 1;
      resetRound(w);
    }
    tickFx(w, dt);
    return 0;
  }
  if (w.phase === 'matchEnd') {
    w.phaseTime += dt;
    tickFx(w, dt);
    return 0;
  }

  // --- fight phase ---
  w.timer -= dt;
  w.messageTime = Math.max(0, w.messageTime - dt);
  const in1 = w.ai.p1 ? aiInput(w, w.p1, w.p2) : inputs.p1;
  const in2 = w.ai.p2 ? aiInput(w, w.p2, w.p1) : inputs.p2;

  const ev1 = stepFighter(w.p1, in1, dt);
  const ev2 = stepFighter(w.p2, in2, dt);

  // Face each other (only when idle/walking on the ground).
  for (const [me, foe] of [[w.p1, w.p2], [w.p2, w.p1]]) {
    if (me.onGround && (me.state === 'idle' || me.state === 'walk')) me.facing = foe.x > me.x ? 1 : -1;
  }
  // Bodies cannot pass through each other.
  const minGap = (w.p1.def.width + w.p2.def.width) / 2 - 6;
  if (Math.abs(w.p1.x - w.p2.x) < minGap) {
    const mid = (w.p1.x + w.p2.x) / 2;
    const dir = w.p1.x < w.p2.x ? -1 : 1;
    w.p1.x = mid + dir * minGap / 2;
    w.p2.x = mid - dir * minGap / 2;
  }

  // Melee hits.
  for (const [atk, def, ev] of [[w.p1, w.p2, ev1], [w.p2, w.p1, ev2]]) {
    if (ev && ev.type === 'attackActive' && attackConnects(atk, def)) {
      const spec = MOVES[atk.attack];
      const result = applyHit(def, spec, atk);
      const hx = def.x - def.facing * def.def.width / 2;
      const hy = FLOOR_Y - def.def.height * 0.62;
      addSpark(w, hx, hy, '#ffd23f', atk.attack === 'sweep');
      addFloat(w, hx, hy - 46, result === 'blocked' ? 'BLOCK' : `-${spec.damage}`, result === 'blocked' ? '#9fd8ff' : '#ffd23f');
      w.hitstop = spec.hitstop;
      w.shake = atk.attack === 'sweep' ? 0.22 : 0.12;
      if (result === 'blocked') w.stats.blocks += 1; else w.stats.hits += 1;
      if (result === 'ko') { endRound(w, atk); return EVENT_ROUND_END; }
    }
    if (ev && ev.type === 'spawnProjectile') spawnProjectile(w, atk, def);
  }

  // Projectiles.
  for (const p of w.projectiles) {
    if (!p.alive) continue;
    p.x += p.vx * dt;
    const target = p.owner === 'saffron' ? w.p2 : w.p1;
    const within = Math.abs(p.x - target.x) < target.def.width / 2 + 12
      && p.y > FLOOR_Y - target.def.height - 10 && p.y < FLOOR_Y + 6;
    if (within && target.state !== 'down') {
      const result = applyHit(target, p, { facing: p.vx > 0 ? 1 : -1 });
      addSpark(w, p.x, p.y, p.colour, true);
      addFloat(w, p.x, p.y - 40, result === 'blocked' ? 'BLOCK' : `-${p.damage}`, result === 'blocked' ? '#9fd8ff' : '#ffd23f');
      w.hitstop = p.hitstop; w.shake = 0.2;
      if (result === 'blocked') w.stats.blocks += 1; else w.stats.hits += 1;
      p.alive = false;
      if (result === 'ko') { endRound(w, p.owner === 'saffron' ? w.p1 : w.p2); return EVENT_ROUND_END; }
    }
    if (p.x < STAGE.left - 40 || p.x > STAGE.right + 40) p.alive = false;
  }
  w.projectiles = w.projectiles.filter((p) => p.alive);

  // Timeout: the healthier chef takes the round (a tie goes to the defender,
  // player 2, so a round always has a winner).
  if (w.timer <= 0) {
    w.timer = 0;
    const winner = w.p1.hp === w.p2.hp ? w.p2 : (w.p1.hp > w.p2.hp ? w.p1 : w.p2);
    endRound(w, winner);
    return EVENT_ROUND_END;
  }

  tickFx(w, dt);
  return 0;
}

function tickFx(w, dt) {
  for (const s of w.sparks) s.life -= dt;
  w.sparks = w.sparks.filter((s) => s.life > 0);
  for (const f of w.floats) { f.life -= dt; f.y -= 34 * dt; }
  w.floats = w.floats.filter((f) => f.life > 0);
}
