// The screenshot scenes behind ?shot=start|play|special|end. 'play', 'special'
// and 'end' play the real rules forward from a fresh match with both chefs
// AI-driven, so every frame is what a short game really looks like and the
// same seed always gives the same frame. 'start' poses the chefs at the
// flanks for the title card. 'special' freezes the instant a projectile is
// mid-flight; 'end' runs until a chef wins the duel.
import { STEP } from './config.js';
import { createWorld, startMatch, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const EMPTY = { p1: { left: false, right: false, jump: false, block: false, jab: false, sweep: false, special: false }, p2: { left: false, right: false, jump: false, block: false, jab: false, sweep: false, special: false } };

/** Run the AI fight for up to `seconds`, stopping early when `stop` says so. */
function spar(world, seconds, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, EMPTY);
    if (stop && stop(world)) return true;
  }
  return false;
}

export function stageShot(name, world) {
  // Fresh match, both chefs AI-driven, from the world's own seed.
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.ai.p1 = true;
  world.ai.p2 = true;
  startMatch(world);

  if (name === 'play') {
    spar(world, 11);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'special') {
    // Run until a flour bomb / tomato is well clear of its thrower and
    // crossing mid-stage, then freeze on the projectile in flight.
    const found = spar(world, 40, (w) => w.projectiles.some((p) => {
      const owner = p.owner === 'saffron' ? w.p1 : w.p2;
      return Math.abs(p.x - owner.x) > 180 && p.x > 380 && p.x < 900;
    }));
    if (!found) spar(world, 5);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    spar(world, 200, (w) => w.phase === 'matchEnd');
    return { screen: SCREEN_OVER, best: 0 };
  }
  // start: the two chefs posed at the flanks, idle, in front of the title
  // card — a frozen frame, so no hit sparks or damage floats clutter it.
  world.p1.x = 230; world.p1.facing = 1; world.p1.state = 'idle';
  world.p2.x = 1050; world.p2.facing = -1; world.p2.state = 'idle';
  world.sparks = []; world.floats = []; world.projectiles = [];
  world.message = ''; world.messageTime = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
