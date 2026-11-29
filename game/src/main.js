// Game loop: fixed-step simulation, title / fight / match-over screens, sound
// hooks, and the ?shot= staging the screenshots are taken from.
import { STEP, VIEW } from './config.js';
import { createWorld, startMatch, stepWorld } from './world.js';
import { createRenderer, draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { anyKey, createInput, readInputs } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const { ctx } = createRenderer(canvas);
const input = createInput();
const audio = createAudio();
const world = createWorld(seed);

let screen = SCREEN_TITLE;
let overTimer = 0;
let prevHits = 0;
let prevBlocks = 0;
let prevSpecials = 0;
let prevHp1 = world.p1.hp;
let prevHp2 = world.p2.hp;
let prevPhase = world.phase;

// Title-screen attract mode: the chefs fight each other behind the title.
world.ai.p1 = true;
world.ai.p2 = true;
world.phase = 'fight';

if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  prevHits = world.stats.hits;
  prevBlocks = world.stats.blocks;
  prevSpecials = world.stats.specials;
  prevHp1 = world.p1.hp;
  prevHp2 = world.p2.hp;
  prevPhase = world.phase;
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  input.keydown(e.code);
  audio.unlock();
});
window.addEventListener('keyup', (e) => input.keyup(e.code));
canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  input.click(((e.clientX - rect.left) / rect.width) * VIEW.width, ((e.clientY - rect.top) / rect.height) * VIEW.height);
  audio.unlock();
});

function playSounds() {
  if (world.stats.specials > prevSpecials) audio.throwIt();
  if (world.stats.blocks > prevBlocks) audio.block();
  if (world.stats.hits > prevHits) audio.hit(world.p1.hp < prevHp1 - 5 || world.p2.hp < prevHp2 - 5);
  if (world.phase === 'matchEnd' && prevPhase !== 'matchEnd') audio.ko();
  if (world.message === 'FIGHT!' && world.messageTime > 0.6) audio.round();
  prevHits = world.stats.hits;
  prevBlocks = world.stats.blocks;
  prevSpecials = world.stats.specials;
  prevHp1 = world.p1.hp;
  prevHp2 = world.p2.hp;
  prevPhase = world.phase;
}

function stepGame() {
  if (screen === SCREEN_TITLE) {
    // Attract mode: AI chefs spar behind the title; Enter or a click starts.
    stepWorld(world, readInputs(input));
    if (anyKey(input) || input.clicks.length > 0) {
      world.ai.p1 = false;
      world.ai.p2 = false;
      startMatch(world);
      screen = SCREEN_PLAY;
      audio.round();
    }
  } else if (screen === SCREEN_PLAY) {
    stepWorld(world, readInputs(input));
    playSounds();
    if (world.phase === 'matchEnd') {
      overTimer += STEP;
      if (overTimer > 1.4) { screen = SCREEN_OVER; overTimer = 0; }
    }
  } else if (screen === SCREEN_OVER) {
    if (input.pressed.has('KeyR') || input.clicks.length > 0) {
      startMatch(world);
      screen = SCREEN_PLAY;
      audio.round();
    }
  }
  input.endFrame();
}

let last = performance.now();
let acc = 0;
let shotDrawn = false;
// Debug hook for the local playtest (not part of the game): live screen + world.
window.__debug = { get screen() { return screen; }, world };
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shotName) {
    // Staged scenes: only 'play' keeps sparring live; the others are frozen
    // frames of the exact moment the screenshot must show.
    if (shotName === 'play') stepWorld(world, readInputs(input));
    input.endFrame();
  } else {
    acc += dt;
    while (acc >= STEP) { stepGame(); acc -= STEP; }
  }
  draw(ctx, world, screen, now / 1000);
  if (shotName && !shotDrawn) {
    shotDrawn = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
