// The Ember skip: a small shot-caller that reads the house and picks a
// draw, a guard or a takeout, then throws it with human-sized error.


/** Speed needed to slide `distance` px and stop there, as 0..100 power. */
function powerForDistance(distance, extraSpeed = 0) {
  const v = Math.sqrt(2 * TUNING.friction * Math.max(0, distance)) + extraSpeed;
  return clamp((v - TUNING.minSpeed) / (TUNING.maxSpeed - TUNING.minSpeed) * 100, 2, 100);
}

/**
 * Choose a shot for `team`. Returns { angle, power, spin, label, sweepPlan }
 * where sweepPlan is how eagerly the AI sweepers work (0..1).
 */
function planShot(stones, team, stonesLeft, rng = Math.random) {
  const live = stones.filter((s) => !s.removed);
  const inHouse = live
    .filter((s) => dist(s, HOUSE) <= HOUSE.r + STONE_R)
    .sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
  const shotRock = inHouse[0];
  const mine = shotRock && shotRock.team === team;
  const err = () => (rng() - 0.5) * 2;

  let target, power, label, sweepPlan;
  if (shotRock && !mine && stonesLeft > 1) {
    // Takeout: hit the shot rock firmly enough to clear it from the house.
    target = { x: shotRock.x, y: shotRock.y };
    power = powerForDistance(dist(HACK, target), 150 + rng() * 40);
    label = 'takeout';
    sweepPlan = 0.25;
  } else if (mine && stonesLeft > 2) {
    // Guard the shot rock with a stone short of the house.
    target = { x: HOUSE.x - HOUSE.r - 92, y: HOUSE.y + err() * 46 };
    power = powerForDistance(dist(HACK, target));
    label = 'guard';
    sweepPlan = 0.5;
  } else {
    // Draw toward the button, offset a little so stones do not stack.
    const side = rng() < 0.5 ? -1 : 1;
    target = { x: HOUSE.x + err() * 26, y: HOUSE.y + side * (14 + rng() * 34) };
    power = powerForDistance(dist(HACK, target));
    label = 'draw';
    sweepPlan = 0.8;
  }

  const spin = (rng() < 0.5 ? -1 : 1) * (0.55 + rng() * 0.4);
  // Aim off by the curl the preview predicts, then add throwing error.
  let angle = Math.atan2(target.y - HACK.y, target.x - HACK.x);
  const path = previewPath(HACK.x, HACK.y, angle, power, spin);
  const end = path[path.length - 1];
  angle += Math.atan2(target.y - end.y, Math.max(120, target.x - HACK.x));
  angle += err() * 0.0062;
  power = clamp(power + err() * 2.4, 3, 100);
  return { angle, power, spin, label, sweepPlan };
}
