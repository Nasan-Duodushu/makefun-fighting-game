// Tuning for Midnight Kitchen Duel: two rival chefs, one keyboard, best of 3.
// All units are pixels and seconds; the fixed step is 1/60 s.
export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 622;
export const STAGE = { left: 70, right: 1210 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2300;
export const WALK_SPEED = { saffron: 275, basil: 255 };
export const JUMP_SPEED = 820;

// Move table: reach in pixels from the fighter's front edge, damage, and the
// timing that makes each move feel different (jab = quick poke, sweep = slow
// heavy swing, special = a thrown projectile with a real cooldown).
export const MOVES = {
  jab: { range: 64, startup: 0.08, active: 0.08, recovery: 0.16, damage: 4, hitstun: 0.28, blockstun: 0.18, hitstop: 0.05, pushback: 46, chip: 1 },
  sweep: { range: 88, startup: 0.17, active: 0.10, recovery: 0.32, damage: 8, hitstun: 0.46, blockstun: 0.30, hitstop: 0.09, pushback: 96, chip: 2 },
  special: { range: 0, startup: 0.22, active: 0.06, recovery: 0.46, damage: 10, hitstun: 0.50, blockstun: 0.34, hitstop: 0.10, pushback: 110, chip: 2, cooldown: 3.0, speed: 540 },
};

// The two chefs: distinct silhouettes, colours, weapons and reach, so the
// match-up is something you can learn (Saffron is taller and quicker with a
// longer jab; Basil is shorter, stockier, hits harder up close).
export const FIGHTERS = {
  saffron: {
    id: 'saffron', name: 'SAFFRON', title: 'The Ladle Knight',
    colour: '#e8491d', dark: '#8f2410', trim: '#ffb347', skin: '#f2c89b',
    height: 168, width: 58, hp: 100,
    weapon: 'ladle', projectile: 'flour', projectileColour: '#fff7e6',
    jabReach: 66, sweepReach: 84, specialName: 'FLOUR BOMB',
  },
  basil: {
    id: 'basil', name: 'BASIL', title: 'The Cleaver of Dawn',
    colour: '#2e9e4f', dark: '#14532a', trim: '#b7e4a8', skin: '#e8b98a',
    height: 140, width: 66, hp: 100,
    weapon: 'cleaver', projectile: 'tomato', projectileColour: '#e0342b',
    jabReach: 56, sweepReach: 92, specialName: 'TOMATO TOSS',
  },
};

// Keyboard: player 1 on the left hand, player 2 on the arrows + punctuation.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', sweep: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', sweep: 'Period', special: 'Slash' },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
