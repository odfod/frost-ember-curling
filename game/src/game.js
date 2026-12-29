// Match state and curling rules: ends, hammer, alternating throws,
// hog-line and out-of-play removal, and closest-stone scoring.


class CurlingMatch {
  constructor(sound) {
    this.sound = sound;
    this.mode = 'ai';            // 'ai' | '2p' | 'demo'
    this.resetMatch();
  }

  resetMatch() {
    this.end = 1;
    this.score = [0, 0];
    this.endScores = [];         // [{frost, ember}] per finished end
    this.hammer = 1;             // Ember throws last in the first end
    this.message = 'Frost to throw — aim with the mouse, hold SPACE to charge.';
    this.phase = 'menu';         // menu | aim | charge | sliding | summary | over
    this.startEnd();
    this.phase = 'menu';
  }

  startEnd() {
    this.stones = [];
    this.trail = [];             // brush-trail marks {x,y,team,life}
    this.particles = [];
    this.thrown = [0, 0];
    this.active = null;
    this.sweeping = false;
    this.aimAngle = 0;
    this.power = 34;
    this.spin = 0.8;
    this.chargeDir = 1;
    this.aiTimer = 0;
    this.aiPlan = null;
    this.lastShotLabel = '';
    this.phase = 'aim';
    this.announceTurn();
  }

  /** Team without the hammer throws first; throws then alternate. */
  get turnTeam() {
    const total = this.thrown[0] + this.thrown[1];
    const first = 1 - this.hammer;
    return total % 2 === 0 ? first : 1 - first;
  }

  get stonesLeft() {
    return STONES_PER_END - this.thrown[this.turnTeam];
  }

  get endDone() {
    return this.thrown[0] >= STONES_PER_END && this.thrown[1] >= STONES_PER_END;
  }

  isHumanTurn() {
    if (this.mode === '2p') return true;
    if (this.mode === 'demo') return false;
    return this.turnTeam === 0;
  }

  announceTurn() {
    const names = ['Frost', 'Ember'];
    const left = STONES_PER_END - this.thrown[this.turnTeam];
    this.message = `${names[this.turnTeam]} to throw · ${left} stone${left === 1 ? '' : 's'} left` +
      (this.turnTeam === this.hammer ? ' · hammer' : '');
  }

  startMatch(mode) {
    this.mode = mode;
    this.resetMatch();
    this.phase = 'aim';
    this.maybeAi();
  }

  release(angle, power, spin) {
    const team = this.turnTeam;
    this.thrower = team;   // turnTeam already points at the next throw
    const stone = makeStone(team, HACK.x, HACK.y);
    const speed = TUNING.minSpeed + (TUNING.maxSpeed - TUNING.minSpeed) * power / 100;
    stone.vx = Math.cos(angle) * speed;
    stone.vy = Math.sin(angle) * speed;
    stone.spin = spin;
    stone.moving = true;
    this.stones.push(stone);
    this.active = stone;
    this.thrown[team]++;
    this.phase = 'sliding';
    this.sweeping = false;
    this.sound.release();
    this.message = spin > 0.15 ? 'Released with an in-turn — sweep to hold the line!'
      : spin < -0.15 ? 'Released with an out-turn — sweep to hold the line!'
      : 'Released straight — sweep for extra distance!';
  }

  maybeAi() {
    if (this.phase !== 'aim' || this.isHumanTurn() || this.endDone) return;
    this.aiPlan = planShot(this.stones, this.turnTeam, this.stonesLeft);
    this.aiTimer = 1.15;
    this.aimAngle = this.aiPlan.angle;
    this.power = this.aiPlan.power;
    this.spin = this.aiPlan.spin;
    this.lastShotLabel = this.aiPlan.label;
  }

  /** Closest-stone scoring: only one team scores, once per stone that
   *  beats the other team's best stone inside the house. */
  scoreEnd() {
    const inHouse = this.stones
      .filter((s) => !s.removed && dist(s, HOUSE) <= HOUSE.r + STONE_R)
      .sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
    if (!inHouse.length) return { team: -1, points: 0 };
    const team = inHouse[0].team;
    let points = 0;
    for (const s of inHouse) {
      if (s.team !== team) break;
      points++;
    }
    return { team, points };
  }

  finishEnd() {
    const { team, points } = this.scoreEnd();
    const row = [0, 0];
    if (team >= 0) {
      row[team] = points;
      this.score[team] += points;
      this.hammer = 1 - team;    // hammer passes to the team that did not score
      this.sound.score(points);
      this.message = `${team === 0 ? 'Frost' : 'Ember'} scores ${points} in end ${this.end}.`;
    } else {
      this.message = `Blank end ${this.end} — nobody in the house. Hammer stays.`;
    }
    this.endScores.push(row);
    this.phase = this.end >= ENDS ? 'over' : 'summary';
    if (this.phase === 'over') {
      this.sound.win();
      const winner = this.score[0] === this.score[1] ? 'A tied match'
        : `${this.score[0] > this.score[1] ? 'Frost' : 'Ember'} wins the club trophy`;
      this.message = `${winner}, ${this.score[0]}–${this.score[1]}. Press R for a rematch.`;
    }
  }

  nextEnd() {
    if (this.phase !== 'summary') return;
    this.end++;
    this.startEnd();
    this.maybeAi();
  }

  burst(x, y, team, n = 14, power = 90) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * power;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.5, team, r: 1.5 + Math.random() * 2.5,
      });
    }
  }

  update(dt) {
    // Particles and brush-trail marks always age.
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.trail) t.life -= dt * 0.16;
    this.trail = this.trail.filter((t) => t.life > 0);

    if (this.phase === 'charge') {
      this.power += this.chargeDir * dt * 62;
      if (this.power >= 100) { this.power = 100; this.chargeDir = -1; }
      if (this.power <= 4) { this.power = 4; this.chargeDir = 1; }
    }

    if (this.phase === 'aim' && this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0 && this.aiPlan) {
        const plan = this.aiPlan;
        this.aiPlan = null;
        this.release(plan.angle, plan.power, plan.spin);
        this.aiSweepPlan = plan.sweepPlan;
      }
    }

    if (this.phase !== 'sliding') {
      this.sound.setMotion(0, 0);
      return;
    }

    // AI sweepers work harder when their stone is dying short of the house.
    const aiThrow = this.mode === 'demo' || (this.mode === 'ai' && this.thrower === 1);
    if (aiThrow && this.active && !this.active.removed) {
      const s = this.active;
      const dying = speedOf(s) < 190 && s.x < HOUSE.x - 30;
      this.sweeping = dying && Math.random() < (this.aiSweepPlan ?? 0.5);
    }

    const sweptId = this.sweeping && this.active ? this.active.id : -1;
    stepWorld(this.stones, dt, sweptId, (a, b, hit) => {
      this.sound.clack(hit);
      this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, b.team, 12, 70 + hit * 0.35);
      this.message = hit > 190 ? 'Big takeout contact!' : 'Stone on stone!';
    });

    // Brush trail + ice spray in front of a swept stone.
    if (this.sweeping && this.active && !this.active.removed && speedOf(this.active) > 24) {
      const s = this.active, v = speedOf(s);
      const fx = s.x + s.vx / v * 30, fy = s.y + s.vy / v * 30;
      this.trail.push({ x: fx, y: fy, team: s.team, life: 1, angle: Math.atan2(s.vy, s.vx) });
      if (this.trail.length > 260) this.trail.splice(0, this.trail.length - 260);
      if (Math.random() < 0.75) this.burst(fx, fy, s.team, 2, 55);
    }

    for (const s of this.stones) {
      if (!s.removed && outOfPlay(s)) {
        s.removed = true;
        this.burst(clamp(s.x, 60, 920), clamp(s.y, 130, 620), s.team, 10, 60);
        this.message = 'Out of play — that stone is gone.';
      }
    }

    const fastest = Math.max(0, ...this.stones.filter((s) => !s.removed).map(speedOf));
    this.sound.setMotion(clamp(fastest / 520, 0, 1), this.sweeping ? 1 : 0);

    if (!anyMoving(this.stones)) {
      // Hog-line rule: the thrown stone must cross the hog line to count.
      if (this.active && !this.active.removed && this.active.x < HOG_X) {
        this.active.removed = true;
        this.message = 'Hog-line violation — stone removed.';
      }
      this.active = null;
      this.sweeping = false;
      this.sound.setMotion(0, 0);
      if (this.endDone) this.finishEnd();
      else {
        this.phase = 'aim';
        this.power = 34;
        this.announceTurn();
        this.sound.turn();
        this.maybeAi();
      }
    }
  }
}
