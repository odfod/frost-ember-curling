// Stone physics: friction, spin-driven curl, sweeping and collisions.
// Pure functions over plain stone objects so the trajectory preview, the
// AI planner and the live simulation all share one model.


let nextId = 1;
function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: Math.random() * Math.PI * 2,
    moving: false, removed: false, fade: 1, swept: 0,
  };
}

const speedOf = (s) => Math.hypot(s.vx, s.vy);

/**
 * Advance one stone by dt seconds.
 * `sweeping` is true while a sweeper works the ice in front of this stone:
 * friction drops hard (the stone travels much farther) and curl is mostly
 * killed (the line straightens), exactly the trade a real sweeper makes.
 */
function stepStone(s, dt, sweeping) {
  const speed = speedOf(s);
  if (speed <= 0) { s.moving = false; return; }
  const ux = s.vx / speed, uy = s.vy / speed;

  // Curl: sideways push perpendicular to travel. Grip rises as the stone
  // slows, so most of the bend arrives late in the slide.
  const grip = clamp(1.25 - speed / 420, 0.15, 1);
  const curl = TUNING.curlAccel * s.spin * grip * (sweeping ? TUNING.sweepCurl : 1);
  s.vx += -uy * curl * dt;
  s.vy += ux * curl * dt;

  // Friction opposes travel and can stop the stone but never reverse it.
  const friction = TUNING.friction * (sweeping ? TUNING.sweepFriction : 1);
  const next = Math.max(0, speedOf(s) - friction * dt);
  if (next <= TUNING.restSpeed * 0.4) {
    s.vx = 0; s.vy = 0; s.moving = false;
  } else {
    const k = next / speedOf(s);
    s.vx *= k; s.vy *= k; s.moving = true;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle += s.spin * dt * (0.4 + speed / 260);
  if (sweeping) s.swept += dt;
}

/** Elastic collision between two equal stones, with a little spin transfer. */
function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = STONE_R * 2;
  if (d === 0 || d >= min) return 0;
  const nx = dx / d, ny = dy / d;
  // Separate overlapping stones first so they never stick together.
  const push = (min - d) / 2 + 0.01;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  // Exchange the normal component of velocity (equal masses).
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const impulse = rel * (1 + TUNING.restitution) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  b.spin = clamp(b.spin + a.spin * 0.35, -1.4, 1.4);
  a.spin *= 0.55;
  a.moving = speedOf(a) > 0;
  b.moving = true;
  return rel; // impact strength, for sound and particles
}

/** Step every stone, resolving collisions a few times per frame. */
function stepWorld(stones, dt, sweptId, onHit) {
  const sub = 3;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.removed) stepStone(s, h, s.id === sweptId && speedOf(s) > 20);
    }
    for (let a = 0; a < stones.length; a++) {
      for (let b = a + 1; b < stones.length; b++) {
        const sa = stones[a], sb = stones[b];
        if (sa.removed || sb.removed) continue;
        if (!sa.moving && !sb.moving) continue;
        const hit = collide(sa, sb);
        if (hit > 26 && onHit) onHit(sa, sb, hit);
      }
    }
  }
}

const anyMoving = (stones) =>
  stones.some((s) => !s.removed && speedOf(s) > TUNING.restSpeed);

/** A stone is out of play past the back line or off the sheet sides. */
function outOfPlay(s) {
  return s.x - STONE_R > SHEET.x + SHEET.w + 6 ||
    s.y < SHEET.y + 4 || s.y > SHEET.y + SHEET.h - 4 ||
    s.x < SHEET.x - 30;
}

/**
 * Simulate a throw on empty ice for the dotted aim preview.
 * Returns the path points and where the stone would stop.
 */
function previewPath(x, y, angle, power, spin) {
  const ghost = makeStone(0, x, y);
  const speed = TUNING.minSpeed + (TUNING.maxSpeed - TUNING.minSpeed) * power / 100;
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin;
  const points = [];
  for (let i = 0; i < 900 && speedOf(ghost) > TUNING.restSpeed; i++) {
    stepStone(ghost, 1 / 60, false);
    if (i % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (outOfPlay(ghost)) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return points;
}
