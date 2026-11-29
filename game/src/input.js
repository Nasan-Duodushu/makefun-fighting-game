// Keyboard + mouse for both chefs. Edge-triggered actions (jab, sweep,
// special, jump) are consumed once per press; movement and block are level.
import { KEYS } from './config.js';

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  return {
    held, pressed, clicks,
    keydown(code) {
      if (!held.has(code)) pressed.add(code);
      held.add(code);
    },
    keyup(code) { held.delete(code); },
    click(x, y) { clicks.push({ x, y }); },
    endFrame() { pressed.clear(); clicks.length = 0; },
  };
}

function mapKeys(input, keys) {
  return {
    left: input.held.has(keys.left),
    right: input.held.has(keys.right),
    jump: input.pressed.has(keys.jump),
    block: input.held.has(keys.block),
    jab: input.pressed.has(keys.jab),
    sweep: input.pressed.has(keys.sweep),
    special: input.pressed.has(keys.special),
  };
}

export function readInputs(input) {
  return { p1: mapKeys(input, KEYS.p1), p2: mapKeys(input, KEYS.p2) };
}

export function anyKey(input) {
  return input.pressed.size > 0;
}
