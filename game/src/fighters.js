// One fighter's body: position, velocity, health, and the move state machine.
// A fighter is always in exactly one state: idle, walk, jump, block, attack
// (startup / active / recovery), hitstun, blockstun, or down (KO'd).
import { FIGHTERS, GRAVITY, JUMP_SPEED, MOVES, STAGE, WALK_SPEED } from './config.js';

export function createFighter(id, x, facing) {
  const def = FIGHTERS[id];
  return {
    id, def, x, y: 0, vx: 0, vy: 0, facing,
    hp: def.hp, maxHp: def.hp,
    state: 'idle', stateTime: 0,
    attack: null, attackHit: false, attackClock: 0,
    specialCooldown: 0, roundsWon: 0,
    blocking: false, onGround: true,
    flash: 0, // white flash timer after taking a hit
  };
}

/** Front edge of the fighter, in the direction they face. */
export function frontEdge(f) {
  return f.x + f.facing * (f.def.width / 2);
}

/** Horizontal gap between the two fighters' facing edges. */
export function gap(a, b) {
  return Math.abs(a.x - b.x) - (a.def.width + b.def.width) / 2;
}

function moveReach(f, move) {
  if (move === 'jab') return f.def.jabReach;
  if (move === 'sweep') return f.def.sweepReach;
  return 0;
}

/** Can this fighter start a move right now? (Not busy, not down, on the ground for attacks.) */
export function canAct(f) {
  return (f.state === 'idle' || f.state === 'walk' || f.state === 'block') && f.onGround;
}

export function startAttack(f, move) {
  const spec = MOVES[move];
  if (!canAct(f)) return false;
  if (move === 'special' && f.specialCooldown > 0) return false;
  f.state = 'attack';
  f.attack = move;
  f.attackHit = false;
  f.attackClock = 0;
  f.stateTime = 0;
  f.vx = 0; // attacks plant the feet; no sliding through the swing
  if (move === 'special') f.specialCooldown = spec.cooldown;
  return true;
}

/**
 * Advance one fighter for dt seconds. Returns an event object when the attack
 * reaches its active window for the first time ({ type: 'attackActive' }) or
 * when a special spawns its projectile ({ type: 'spawnProjectile' }), else null.
 * `input` is { left, right, jump, block, jab, sweep, special } (edge-triggered
 * jab/sweep/special/jump, level-triggered left/right/block).
 */
export function stepFighter(f, input, dt) {
  let event = null;
  f.stateTime += dt;
  if (f.flash > 0) f.flash -= dt;
  if (f.specialCooldown > 0) f.specialCooldown -= dt;

  // Hitstun / blockstun / down: frozen, no input.
  if (f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'down') {
    if (f.state === 'hitstun' && f.stateTime >= f.stunTime) { f.state = 'idle'; f.stateTime = 0; }
    if (f.state === 'blockstun' && f.stateTime >= f.stunTime) { f.state = 'idle'; f.stateTime = 0; }
    applyPhysics(f, dt);
    return null;
  }

  // Attack: walk the phase clock; the active window fires once.
  if (f.state === 'attack') {
    const spec = MOVES[f.attack];
    f.attackClock += dt;
    if (!f.attackHit && f.attackClock >= spec.startup && f.attackClock < spec.startup + spec.active) {
      f.attackHit = true;
      event = f.attack === 'special' ? { type: 'spawnProjectile' } : { type: 'attackActive' };
    }
    if (f.attackClock >= spec.startup + spec.active + spec.recovery) {
      f.state = 'idle'; f.stateTime = 0; f.attack = null;
    }
    applyPhysics(f, dt);
    return event;
  }

  // Block: hold to guard; releases back to idle.
  if (input.block && f.onGround) {
    f.state = 'block'; f.blocking = true; f.vx = 0;
  } else {
    f.blocking = false;
    if (f.state === 'block') { f.state = 'idle'; f.stateTime = 0; }
  }

  // Attacks (edge-triggered by the caller).
  if (input.jab && startAttack(f, 'jab')) return null;
  if (input.sweep && startAttack(f, 'sweep')) return null;
  if (input.special && startAttack(f, 'special')) return null;

  // Walk / jump.
  if (f.onGround) {
    if (input.jump) { f.vy = -JUMP_SPEED; f.onGround = false; f.state = 'jump'; }
    else if (f.state !== 'block') {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = dir * WALK_SPEED[f.id];
      f.state = dir !== 0 ? 'walk' : 'idle';
    }
  } else {
    f.state = 'jump';
  }

  applyPhysics(f, dt);
  return event;
}

function applyPhysics(f, dt) {
  f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= 0) { f.y = 0; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; } }
  const half = f.def.width / 2;
  if (f.x < STAGE.left + half) f.x = STAGE.left + half;
  if (f.x > STAGE.right - half) f.x = STAGE.right - half;
}

/** Apply a hit to `target`. Returns 'hit' | 'blocked' | 'ko'. */
export function applyHit(target, spec, attacker) {
  if (target.state === 'down') return 'hit';
  const blocked = target.blocking && target.onGround && target.facing === -attacker.facing;
  if (blocked) {
    // Chip damage only: a block never KOs (hp floors at 1).
    target.hp = Math.max(1, target.hp - spec.chip);
    target.state = 'blockstun'; target.stunTime = spec.blockstun; target.stateTime = 0;
    target.x += attacker.facing * spec.pushback * 0.4;
    target.flash = 0.08;
    return 'blocked';
  }
  target.hp = Math.max(0, target.hp - spec.damage);
  target.flash = 0.12;
  target.x += attacker.facing * spec.pushback;
  if (target.hp <= 0) {
    target.state = 'down'; target.stateTime = 0; target.vx = 0;
    return 'ko';
  }
  target.state = 'hitstun'; target.stunTime = spec.hitstun; target.stateTime = 0;
  return 'hit';
}

/** Is `attacker`'s active melee attack in range of `target` right now? */
export function attackConnects(attacker, target) {
  if (!attacker.attack || attacker.attack === 'special') return false;
  const reach = moveReach(attacker, attacker.attack);
  const d = gap(attacker, target);
  // A jumping target is only hit by a jab if they are low; sweeps catch air.
  if (!target.onGround && attacker.attack === 'jab' && target.y < -70) return false;
  return d <= reach && attacker.facing === (target.x > attacker.x ? 1 : -1);
}
