// Entry point: input (mouse + keyboard), the frame loop, and the
// ?shot=N poses used for the entry screenshots (real renders, frozen).


const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback')?.remove();

const sound = new SoundBank();
const match = new CurlingMatch(sound);
window.frostEmber = match;   // handy for play-testing in devtools
const shot = new URLSearchParams(location.search).get('shot');
let mouse = { x: HOUSE.x, y: HOUSE.y };
let mouseDown = false;
let keys = new Set();

function toGame(event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) * W / r.width,
    y: (event.clientY - r.top) * H / r.height,
  };
}
function hitButton(p) {
  return buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
}

function pressButton(id) {
  sound.ensure();
  if (id === 'mute') sound.toggleMute();
  else if (id === 'mode-ai') match.startMatch('ai');
  else if (id === 'mode-2p') match.startMatch('2p');
  else if (id === 'mode-demo') match.startMatch('demo');
  else if (id === 'next') match.nextEnd();
  else if (id === 'restart') match.startMatch(match.mode);
  else if (id === 'throw') beginChargeOrSweep();
}

function beginChargeOrSweep() {
  sound.ensure();
  if (match.phase === 'sliding') { match.sweeping = true; return; }
  if (match.phase !== 'aim' || !match.isHumanTurn()) return;
  match.phase = 'charge';
  match.power = 6;
  match.chargeDir = 1;
}
function endChargeOrSweep() {
  if (match.phase === 'sliding') { match.sweeping = false; return; }
  if (match.phase !== 'charge') return;
  match.release(match.aimAngle, match.power, match.spin);
}

canvas.addEventListener('pointermove', (e) => {
  mouse = toGame(e);
  if ((match.phase === 'aim' || match.phase === 'charge') && match.isHumanTurn()) {
    match.aimAngle = clamp(Math.atan2(mouse.y - HACK.y, mouse.x - HACK.x), -0.42, 0.42);
  }
});
canvas.addEventListener('pointerdown', (e) => {
  mouse = toGame(e); mouseDown = true;
  const b = hitButton(mouse);
  if (b) pressButton(b.id);
  else beginChargeOrSweep();
});
window.addEventListener('pointerup', () => {
  if (mouseDown) endChargeOrSweep();
  mouseDown = false;
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (match.phase === 'aim') match.power = clamp(match.power - Math.sign(e.deltaY) * 2, 4, 100);
}, { passive: false });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  sound.ensure();
  if (k === ' ') beginChargeOrSweep();
  else if (k === 's' && match.phase === 'sliding') match.sweeping = true;
  else if (k === 'q') match.spin = clamp(match.spin - 0.2, -1, 1);
  else if (k === 'e') match.spin = clamp(match.spin + 0.2, -1, 1);
  else if (k === 'm') sound.toggleMute();
  else if (k === 'r') match.startMatch(match.mode);
  else if (k === 'enter') {
    if (match.phase === 'menu') match.startMatch('ai');
    else if (match.phase === 'summary') match.nextEnd();
    else if (match.phase === 'over') match.startMatch(match.mode);
  }
  else if (k === '1') match.startMatch('ai');
  else if (k === '2') match.startMatch('2p');
  else if (k === '3') match.startMatch('demo');
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ') endChargeOrSweep();
  if (k === 's' && !mouseDown) match.sweeping = false;
});

function heldKeys(dt) {
  if (match.phase !== 'aim' && match.phase !== 'charge') return;
  if (!match.isHumanTurn()) return;
  if (keys.has('arrowleft') || keys.has('a')) match.aimAngle = clamp(match.aimAngle - dt * 0.22, -0.42, 0.42);
  if (keys.has('arrowright') || keys.has('d')) match.aimAngle = clamp(match.aimAngle + dt * 0.22, -0.42, 0.42);
  if (keys.has('arrowup') || keys.has('w')) match.power = clamp(match.power + dt * 42, 4, 100);
  if (keys.has('arrowdown')) match.power = clamp(match.power - dt * 42, 4, 100);
}

/* --- Screenshot poses: ?shot=1..4 stages a real mid-match scene ------- */
function poseStone(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  match.stones.push(s);
  return s;
}
function poseTrail(x, y, team) {
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    match.trail.push({
      x: x - 300 * t, y: y + Math.sin(t * 5.2) * 26 * t - 34 * t,
      team, life: 0.35 + 0.65 * (1 - t), angle: 0.06,
    });
  }
}
function stageShot(n) {
  match.startMatch('ai');
  match.end = 3;
  match.score = [5, 4];
  match.endScores = [[3, 0], [2, 4]];
  match.hammer = 1;
  match.thrown = [4, 3];
  // Stones from both teams in and around the house.
  poseStone(0, HOUSE.x - 18, HOUSE.y - 22, 0.4);
  poseStone(1, HOUSE.x + 44, HOUSE.y + 30, 1.2);
  poseStone(0, HOUSE.x + 78, HOUSE.y - 58, 2.1);
  poseStone(1, HOUSE.x - 96, HOUSE.y + 64, 0.8);
  poseStone(0, HOUSE.x - 326, HOUSE.y - 158, 1.7);  // guard
  poseStone(1, HOUSE.x - 168, HOUSE.y + 118, 2.6);
  poseStone(1, HOUSE.x + 118, HOUSE.y + 86, 0.2);
  if (n === '1') {
    // Cover: a Frost stone sliding in, sweepers working, brush trail behind.
    const s = poseStone(0, 520, HOUSE.y - 58, 0.9);
    s.vx = 210; s.vy = 26; s.spin = 0.8; s.moving = true;
    match.active = s;
    match.phase = 'sliding';
    match.sweeping = true;
    match.power = 38;
    poseTrail(548, HOUSE.y - 52, 0);
    match.message = 'Frost draws toward the button — sweepers hold the line!';
    match.burst(556, HOUSE.y - 44, 0, 16, 70);
  } else if (n === '2') {
    // Aiming: dotted curl preview, power and curl set on the rail.
    match.phase = 'aim';
    match.thrown = [3, 3];
    match.hammer = 0;
    match.aimAngle = -0.045;
    match.power = 31;
    match.spin = 0.8;
    poseTrail(HOUSE.x - 150, HOUSE.y + 96, 1);
    match.message = 'Ember to throw — aim the curl around the guard.';
  } else if (n === '3') {
    // End summary over the finished house.
    match.phase = 'summary';
    match.thrown = [6, 6];
    match.score = [5, 5];
    match.endScores = [[3, 0], [2, 4], [0, 1]];
    match.hammer = 0;
    poseTrail(HOUSE.x + 128, HOUSE.y + 188, 0);
    match.message = 'Ember scores 1 in end 3 — all square.';
  } else {
    // Takeout contact: an Ember stone arriving with spray and trail.
    const s = poseStone(1, HOUSE.x - 104, HOUSE.y - 44, 1.4);
    s.vx = 300; s.vy = 60; s.spin = -0.7; s.moving = true;
    match.active = s;
    match.phase = 'sliding';
    match.sweeping = true;
    match.power = 74;
    match.spin = -0.7;
    poseTrail(HOUSE.x - 40, HOUSE.y - 22, 1);
    match.burst(HOUSE.x - 40, HOUSE.y - 24, 1, 26, 130);
    match.message = 'Ember takeout — stone on stone at the button!';
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) {
    heldKeys(dt);
    match.update(dt);
  }
  draw(ctx, match, now / 1000, sound.muted);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
