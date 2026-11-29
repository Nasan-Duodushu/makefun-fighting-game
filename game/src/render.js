// All drawing: the midnight kitchen, the two chefs (vector-drawn, one shape
// language each), hit sparks, projectiles, the HUD and the screens. No images,
// no network — everything is canvas paths, so the game is a handful of files.
import { FLOOR_Y, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VIEW.width * dpr;
    canvas.height = VIEW.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);
  return { ctx, canvas };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, r, points = 8) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// ---- the kitchen ----
function drawStage(ctx, t) {
  // Night wall.
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, '#1d2440');
  wall.addColorStop(0.7, '#2c3358');
  wall.addColorStop(1, '#3a2f4d');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y + 2);
  // Tile lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let y = 40; y < FLOOR_Y; y += 56) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
  }
  for (let x = 28; x < VIEW.width; x += 56) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FLOOR_Y); ctx.stroke();
  }
  // Window with moon.
  ctx.fillStyle = '#10152a';
  rr(ctx, 520, 60, 240, 190, 10); ctx.fill();
  ctx.strokeStyle = '#5a6486'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 60); ctx.lineTo(640, 250); ctx.moveTo(520, 155); ctx.lineTo(760, 155); ctx.stroke();
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath(); ctx.arc(700, 110, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10152a';
  ctx.beginPath(); ctx.arc(688, 104, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8d0';
  for (const [sx, sy] of [[560, 90], [590, 200], [730, 210], [600, 130]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Shelf with jars (left) and hanging pans (right).
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(70, 150, 240, 14);
  for (let i = 0; i < 4; i += 1) {
    const jx = 86 + i * 56;
    ctx.fillStyle = ['#c96a3b', '#7fae5a', '#d9a441', '#8a6fb8'][i];
    rr(ctx, jx, 104, 40, 46, 6); ctx.fill();
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(jx + 8, 96, 24, 8);
  }
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(1020, 60); ctx.lineTo(1020, 92); ctx.moveTo(1100, 60); ctx.lineTo(1100, 92); ctx.stroke();
  for (const [px, pr, pc] of [[1020, 26, '#3d3d3d'], [1100, 20, '#6b4a2f']]) {
    ctx.fillStyle = pc;
    ctx.beginPath(); ctx.arc(px, 92 + pr, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.arc(px - 7, 92 + pr - 7, pr * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // Stove glow (right) and counter (left).
  const glow = ctx.createRadialGradient(1150, FLOOR_Y - 40, 10, 1150, FLOOR_Y - 40, 220);
  glow.addColorStop(0, 'rgba(255,140,50,0.35)');
  glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(900, FLOOR_Y - 260, 380, 260);
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(0, FLOOR_Y - 96, 300, 96);
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(0, FLOOR_Y - 96, 300, 12);
  // Floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  floor.addColorStop(0, '#4b3626');
  floor.addColorStop(1, '#2e2015');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < VIEW.width; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y); ctx.lineTo(x - 30, VIEW.height); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,200,120,0.10)';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 6);
}

// ---- one chef ----
function drawFighter(ctx, f, t) {
  const d = f.def;
  const h = d.height;
  const w = d.width;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, FLOOR_Y + f.y);
  ctx.scale(f.facing, 1);
  if (flash) ctx.globalAlpha = 0.85;

  const bob = f.state === 'idle' ? Math.sin(t * 3 + (f.id === 'saffron' ? 0 : 2)) * 2 : 0;
  const lean = f.state === 'hitstun' ? -0.22 : f.state === 'blockstun' ? -0.08 : f.state === 'attack' && f.attack === 'sweep' ? 0.18 : 0;
  ctx.rotate(lean);

  if (f.state === 'down') {
    // Lying flat on the floor, toque askew.
    ctx.fillStyle = d.colour;
    rr(ctx, -w * 0.9, -26, w * 1.8, 26, 12); ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(w * 1.05, -12, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(w * 1.05, -26, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.arc(w * 1.05 - 5, -14, 2, 0, Math.PI * 2); ctx.arc(w * 1.05 + 5, -14, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  const hipY = -h * 0.42 + bob;
  const shoulderY = -h * 0.82 + bob;
  const headY = -h * 0.98 + bob;

  // Legs.
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = w * 0.22;
  ctx.lineCap = 'round';
  const walkPhase = f.state === 'walk' ? Math.sin(t * 14) * 10 : 0;
  const airTuck = !f.onGround ? 14 : 0;
  ctx.beginPath();
  ctx.moveTo(-w * 0.16, hipY); ctx.lineTo(-w * 0.2 + walkPhase, -airTuck);
  ctx.moveTo(w * 0.16, hipY); ctx.lineTo(w * 0.2 - walkPhase, -airTuck);
  ctx.stroke();
  // Shoes.
  ctx.fillStyle = '#1d1712';
  ctx.beginPath(); ctx.ellipse(-w * 0.2 + walkPhase, -4 - airTuck, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(w * 0.2 - walkPhase, -4 - airTuck, 12, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Apron body.
  ctx.fillStyle = flash ? '#ffffff' : d.colour;
  rr(ctx, -w * 0.42, shoulderY - 6, w * 0.84, hipY - shoulderY + 16, 14); ctx.fill();
  // Apron straps + trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-w * 0.42, hipY - 2, w * 0.84, 5);
  ctx.fillStyle = '#fff';
  ctx.fillRect(-w * 0.30, shoulderY + 4, w * 0.16, 8);
  ctx.fillRect(w * 0.14, shoulderY + 4, w * 0.16, 8);

  // Back arm.
  ctx.strokeStyle = flash ? '#ffffff' : d.dark;
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-w * 0.2, shoulderY + 8); ctx.lineTo(-w * 0.42, shoulderY + 34); ctx.stroke();

  // Head + toque.
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath(); ctx.arc(w * 0.05, headY, 17, 0, Math.PI * 2); ctx.fill();
  // Face: one determined eye, moustache for Basil.
  ctx.fillStyle = '#1d1712';
  ctx.beginPath(); ctx.arc(w * 0.13, headY - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  if (f.id === 'basil') {
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w * 0.02, headY + 8); ctx.quadraticCurveTo(w * 0.14, headY + 13, w * 0.26, headY + 7); ctx.stroke();
  }
  // Toque: white puffy chef's hat.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(w * 0.02, headY - 18, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.16, headY - 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * -0.1, headY - 16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(w * -0.2, headY - 14, w * 0.5, 10);

  // Front arm + weapon, by pose.
  const armY = shoulderY + 10;
  ctx.strokeStyle = flash ? '#ffffff' : d.skin;
  ctx.lineWidth = 11;
  if (f.state === 'block') {
    // Guard: forearm vertical in front of the chest.
    ctx.beginPath(); ctx.moveTo(w * 0.1, armY); ctx.lineTo(w * 0.42, armY + 4); ctx.lineTo(w * 0.44, armY - 26); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,210,255,0.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(w * 0.46, armY - 12, 26, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'jab') {
    // Extended jab with the weapon at the fist.
    const ext = 30 + Math.sin(Math.min(1, f.attackClock / 0.08) * Math.PI * 0.5) * 26;
    ctx.beginPath(); ctx.moveTo(w * 0.1, armY); ctx.lineTo(w * 0.1 + ext, armY + 2); ctx.stroke();
    drawWeapon(ctx, f, w * 0.1 + ext, armY + 2, 0);
  } else if (f.state === 'attack' && f.attack === 'sweep') {
    // Leg sweep: front leg stretched out low, body leaned in.
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = w * 0.22;
    ctx.beginPath(); ctx.moveTo(w * 0.1, hipY); ctx.lineTo(w * 0.95, -14); ctx.stroke();
    ctx.fillStyle = '#1d1712';
    ctx.beginPath(); ctx.ellipse(w * 0.98, -12, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = flash ? '#ffffff' : d.skin; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(w * 0.1, armY); ctx.lineTo(w * 0.42, armY + 26); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'special') {
    // Throw: arm cocked up and back, then flung forward.
    const wind = f.attackClock < 0.22 ? -0.9 : 0.5;
    const ax = w * 0.1 + Math.cos(wind) * 34;
    const ay = armY + Math.sin(wind) * 34;
    ctx.beginPath(); ctx.moveTo(w * 0.1, armY); ctx.lineTo(ax, ay); ctx.stroke();
    if (f.attackClock < 0.22) drawWeapon(ctx, f, ax, ay, wind);
  } else {
    // At rest: weapon held low at the side.
    ctx.beginPath(); ctx.moveTo(w * 0.1, armY); ctx.lineTo(w * 0.3, armY + 30); ctx.stroke();
    drawWeapon(ctx, f, w * 0.3, armY + 30, 0.5);
  }
  ctx.restore();
}

function drawWeapon(ctx, f, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (f.def.weapon === 'ladle') {
    ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath(); ctx.arc(32, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(32, 0, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    // Cleaver: wide steel blade.
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(30, -8); ctx.lineTo(34, 8); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(-12, -3, 12, 6);
  }
  ctx.restore();
}

// ---- projectiles, sparks, floats ----
function drawProjectiles(ctx, w) {
  for (const p of w.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'flour') {
      ctx.fillStyle = 'rgba(255,247,230,0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.colour;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9c9a8';
      ctx.beginPath(); ctx.arc(-4, -3, 4, 0, Math.PI * 2); ctx.arc(5, 4, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = p.colour;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-4, -5, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2e9e4f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(4, -18, 9, -16); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFx(ctx, w) {
  for (const s of w.sparks) {
    const a = s.life / s.max;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = s.colour;
    star(ctx, s.x, s.y, s.big ? 34 : 20);
    ctx.fill();
    ctx.fillStyle = '#fff';
    star(ctx, s.x, s.y, s.big ? 14 : 8);
    ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px ' + FONT;
  for (const f of w.floats) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.fillStyle = f.colour;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// ---- HUD ----
function healthBar(ctx, x, y, wdt, frac, colour, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, wdt, 26, 6); ctx.fill();
  const inner = wdt - 6;
  const fw = Math.max(0, inner * frac);
  ctx.fillStyle = colour;
  if (flip) rr(ctx, x + 3 + inner - fw, y + 3, fw, 20, 4);
  else rr(ctx, x + 3, y + 3, fw, 20, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  rr(ctx, x, y, wdt, 26, 6); ctx.stroke();
  // Low-health pulse.
  if (frac < 0.25) {
    ctx.fillStyle = 'rgba(255,60,40,0.25)';
    rr(ctx, x, y, wdt, 26, 6); ctx.fill();
  }
}

function drawHud(ctx, w, screen) {
  const p1 = w.p1; const p2 = w.p2;
  // Names.
  ctx.font = 'bold 24px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('P1 · ' + p1.def.name, 40, 44);
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText(p1.def.title.toUpperCase(), 40, 66);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b7e4a8';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText(p2.def.name + ' · P2', 1240, 44);
  ctx.fillStyle = '#7ee2a0';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText(p2.def.title.toUpperCase(), 1240, 66);
  // Health bars.
  healthBar(ctx, 40, 78, 470, p1.hp / p1.maxHp, '#e8491d', false);
  healthBar(ctx, 770, 78, 470, p2.hp / p2.maxHp, '#2e9e4f', true);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(58 + i * 26, 122, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1222 - i * 26, 122, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(640, 92, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 92, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = w.timer <= 10 ? '#ff5a4a' : '#fff';
  ctx.font = 'bold 30px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(w.timer)), 640, 102);
  // Special cooldown dots under each bar.
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.specialCooldown > 0 ? 'rgba(255,255,255,0.45)' : '#fff7e6';
  ctx.fillText(p1.specialCooldown > 0 ? 'FLOUR BOMB …' : 'FLOUR BOMB READY  [H]', 40, 170);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.specialCooldown > 0 ? 'rgba(255,255,255,0.45)' : '#ffb3a7';
  ctx.fillText(p2.specialCooldown > 0 ? '… TOMATO TOSS' : '[ / ]  TOMATO TOSS READY', 1240, 170);
  // Centre banner (not over the match-end screen, which has its own title).
  if (screen !== SCREEN_OVER && w.messageTime > 0 && w.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, w.messageTime * 2);
    ctx.font = 'bold 54px ' + FONT;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 8;
    ctx.strokeText(w.message, 640, 320);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(w.message, 640, 320);
    ctx.restore();
  }
}

// ---- screens ----
function drawTitle(ctx, w, t) {
  ctx.fillStyle = 'rgba(10,10,24,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('TWO RIVAL CHEFS · ONE KEYBOARD · BEST OF 3', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px ' + FONT;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 10;
  ctx.strokeText('MIDNIGHT KITCHEN', 640, 250);
  ctx.fillText('MIDNIGHT KITCHEN', 640, 250);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 84px ' + FONT;
  ctx.strokeText('DUEL', 640, 340);
  ctx.fillText('DUEL', 640, 340);
  ctx.fillStyle = '#e8e4da';
  ctx.font = '22px ' + FONT;
  ctx.fillText('Saffron the Ladle Knight  vs  Basil the Cleaver of Dawn', 640, 392);
  ctx.font = 'bold 17px ' + FONT;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G sweep · H flour bomb', 640, 470);
  ctx.fillStyle = '#b7e4a8';
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . sweep · / tomato toss', 640, 498);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px ' + FONT;
  const pulse = 0.7 + Math.sin(t * 4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', 640, 560);
  ctx.globalAlpha = 1;
  ctx.font = '16px ' + FONT;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Jab is quick and short · Sweep reaches further and hits harder · Specials fly across the kitchen — block them!', 640, 600);
}

function drawOver(ctx, w) {
  const winner = w.winner;
  ctx.fillStyle = 'rgba(10,10,24,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText('ROUND ' + w.p1.roundsWon + ' — ' + w.p2.roundsWon, 640, 210);
  ctx.fillStyle = winner ? winner.def.colour : '#fff';
  ctx.font = 'bold 76px ' + FONT;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 10;
  const name = winner ? winner.def.name + ' WINS' : 'DRAW';
  ctx.strokeText(name, 640, 310);
  ctx.fillText(name, 640, 310);
  ctx.fillStyle = '#fff';
  ctx.font = '28px ' + FONT;
  ctx.fillText(winner ? winner.def.title + ' takes the kitchen tonight.' : '', 640, 360);
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('PRESS R OR CLICK TO REMATCH', 640, 430);
}

/** Draw the whole frame. `screen` is one of SCREEN_TITLE / SCREEN_PLAY / SCREEN_OVER. */
export function draw(ctx, w, screen, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  if (w.shake > 0) {
    const s = w.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, t);
  drawProjectiles(ctx, w);
  drawFighter(ctx, w.p1, t);
  drawFighter(ctx, w.p2, t);
  drawFx(ctx, w);
  ctx.restore();
  if (screen !== SCREEN_TITLE) drawHud(ctx, w, screen);
  if (screen === SCREEN_TITLE) drawTitle(ctx, w, t);
  if (screen === SCREEN_OVER) drawOver(ctx, w);
}
