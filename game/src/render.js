// Canvas renderer: top-down sheet, house, stones, brush trail, sweepers,
// scoreboard rail and overlays. All art is drawn here — no image assets.


const buttons = [];   // rebuilt every frame for mouse hit-testing

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, str, x, y, size, color, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
// Deterministic pebble speckle so the ice looks the same every frame.
function speckle(ctx) {
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 900; i++) {
    const x = SHEET.x + rnd() * SHEET.w, y = SHEET.y + rnd() * SHEET.h;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.fillStyle = 'rgba(90,140,175,.16)';
  for (let i = 0; i < 500; i++) {
    const x = SHEET.x + rnd() * SHEET.w, y = SHEET.y + rnd() * SHEET.h;
    ctx.fillRect(x, y, 2.2, 1.2);
  }
}

function drawSheet(ctx) {
  // Wooden surround, then ice.
  const wood = ctx.createLinearGradient(0, SHEET.y - 14, 0, SHEET.y + SHEET.h + 14);
  wood.addColorStop(0, '#5a3d24'); wood.addColorStop(0.5, '#7a5636'); wood.addColorStop(1, '#4c331e');
  ctx.fillStyle = wood;
  rr(ctx, SHEET.x - 14, SHEET.y - 14, SHEET.w + 28, SHEET.h + 28, 16); ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.55, '#eef7fb'); ice.addColorStop(1, '#d7ebf6');
  ctx.fillStyle = ice;
  rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 8); ctx.fill();
  ctx.save();
  rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 8); ctx.clip();
  speckle(ctx);
  // Faint lane sheen down the middle.
  const sheen = ctx.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,.35)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);

  // House: concentric rings around the button.
  const rings = [
    [HOUSE.r, '#2b6ea8'], [HOUSE.r * 0.68, '#f4f9fc'],
    [HOUSE.r * 0.38, '#c8452c'], [HOUSE.r * 0.13, '#f4f9fc'],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(20,50,75,.35)'; ctx.stroke();
  }
  text(ctx, 'THE HOUSE', HOUSE.x, HOUSE.y - HOUSE.r - 16, 13, '#27506e', 'center', 700, 'Verdana, sans-serif');

  // Lines: centre, tee, hog (red), back.
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(39,80,110,.55)';
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w - 8, HOUSE.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y + 10); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h - 10); ctx.stroke();
  ctx.strokeStyle = '#c8452c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y + 8); ctx.lineTo(HOG_X, SHEET.y + SHEET.h - 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(39,80,110,.7)'; ctx.lineWidth = 3;
  const backX = HOUSE.x + HOUSE.r + 26;
  ctx.beginPath(); ctx.moveTo(backX, SHEET.y + 10); ctx.lineTo(backX, SHEET.y + SHEET.h - 10); ctx.stroke();
  text(ctx, 'HOG LINE', HOG_X, SHEET.y + 24, 12, '#a83a26', 'center', 700, 'Verdana, sans-serif');
  text(ctx, 'TEE LINE', HOUSE.x + 8, SHEET.y + SHEET.h - 22, 12, '#27506e', 'left', 700, 'Verdana, sans-serif');

  // Hack footholds at the delivery end.
  ctx.fillStyle = '#33424f';
  rr(ctx, HACK.x - 34, HACK.y - 26, 30, 13, 5); ctx.fill();
  rr(ctx, HACK.x - 34, HACK.y + 13, 30, 13, 5); ctx.fill();
  text(ctx, 'HACK', HACK.x - 19, HACK.y - 44, 12, '#27506e', 'center', 700, 'Verdana, sans-serif');
  ctx.restore();
}

function drawTrail(ctx, match) {
  for (const t of match.trail) {
    const team = TEAMS[t.team];
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.angle ?? 0);
    ctx.globalAlpha = clamp(t.life, 0, 1) * 0.5;
    const grad = ctx.createLinearGradient(-46, 0, 16, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, team.glow);
    ctx.fillStyle = grad;
    // Three brush strokes per mark: the visible brush trail.
    for (const off of [-13, 0, 13]) {
      rr(ctx, -48, off - 4.5, 66, 9, 4.5); ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawStone(ctx, s, isActive, time) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Shadow + granite body.
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R, STONE_R * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,45,65,.30)'; ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#9fb2bd'); body.addColorStop(0.65, '#647986'); body.addColorStop(1, '#3d4f5c');
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(15,35,50,.65)'; ctx.stroke();
  // Coloured band + handle, rotating with the stone's spin.
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 4.5, 0, Math.PI * 2);
  ctx.lineWidth = 5; ctx.strokeStyle = team.main; ctx.stroke();
  ctx.rotate(s.angle);
  ctx.fillStyle = team.dark;
  rr(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.light;
  rr(ctx, -11, -4.5, 22, 3.6, 1.8); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = '#e8f2f7'; ctx.fill();
  ctx.restore();
  if (isActive) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 7 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.lineWidth = 2.5; ctx.strokeStyle = team.glow; ctx.stroke();
  }
}

function drawSweepers(ctx, match, time) {
  const s = match.active;
  if (!s || s.removed || speedOf(s) < 24) return;
  const v = speedOf(s), ux = s.vx / v, uy = s.vy / v;
  const team = TEAMS[s.team];
  for (const side of [-1, 1]) {
    const wobble = match.sweeping ? Math.sin(time * 26 + side * 2) * 13 : 0;
    const bx = s.x + ux * 44 - uy * side * 24 + ux * wobble * 0.4;
    const by = s.y + uy * 44 + ux * side * 24 + uy * wobble * 0.4;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2 + (match.sweeping ? Math.sin(time * 26 + side) * 0.35 : 0));
    // Brush head with bristles, handle trailing back toward the sweeper.
    ctx.fillStyle = team.main;
    rr(ctx, -21, -6, 42, 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,.9)'; ctx.lineWidth = 2;
    for (let i = -18; i <= 18; i += 6) {
      ctx.beginPath(); ctx.moveTo(i, 6); ctx.lineTo(i + (match.sweeping ? wobble * 0.25 : 0), 13); ctx.stroke();
    }
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(side * 13, -44); ctx.stroke();
    // Sweeper's mitten on the handle.
    ctx.beginPath(); ctx.arc(side * 13, -44, 7, 0, Math.PI * 2);
    ctx.fillStyle = team.dark; ctx.fill();
    ctx.restore();
  }
  if (match.sweeping) {
    text(ctx, 'SWEEPING!', s.x, s.y - 52, 17, team.dark, 'center', 800, 'Verdana, sans-serif');
  }
}

function drawPreview(ctx, match) {
  if (match.phase !== 'aim' && match.phase !== 'charge') return;
  const team = TEAMS[match.turnTeam];
  const points = previewPath(HACK.x, HACK.y, match.aimAngle, match.power, match.spin);
  ctx.save();
  points.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, i === points.length - 1 ? 9 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = i === points.length - 1 ? team.glow : 'rgba(30,80,115,.55)';
    ctx.fill();
    if (i === points.length - 1) {
      ctx.lineWidth = 2.5; ctx.strokeStyle = team.main; ctx.stroke();
    }
  });
  ctx.restore();
  // The stone waiting at the hack.
  drawStone(ctx, { x: HACK.x, y: HACK.y, team: match.turnTeam, angle: match.spin > 0 ? 0.5 : -0.5 }, false, 0);
}

function button(ctx, id, x, y, w, h, label, active = false, color = '#1d7fb8') {
  buttons.push({ id, x, y, w, h });
  ctx.fillStyle = active ? color : 'rgba(16,42,62,.92)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = active ? '#cfeeff' : 'rgba(160,210,240,.45)';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 14, '#eef7fc', 'center', 700, 'Verdana, sans-serif');
}

function drawHud(ctx, match, muted) {
  ctx.fillStyle = 'rgba(7,22,36,.92)';
  ctx.fillRect(0, 0, W, 88);
  ctx.fillStyle = '#d95d26'; ctx.fillRect(0, 88, W, 3);
  text(ctx, 'FROST & EMBER', 34, 32, 30, '#eef7fc', 'left', 800);
  text(ctx, 'CURLING CLUB', 36, 64, 14, '#8fc6e4', 'left', 700, 'Verdana, sans-serif');
  // End, hammer and score: the three facts every screenshot must show.
  const hammerTeam = TEAMS[match.hammer];
  text(ctx, `END ${match.end} OF ${ENDS}`, 408, 30, 23, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  text(ctx, `🔨 HAMMER: ${hammerTeam.name}`, 408, 62, 16, hammerTeam.light, 'center', 800, 'Verdana, sans-serif');
  text(ctx, 'SCORE', 688, 24, 13, '#8fc6e4', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `FROST ${match.score[0]}  —  ${match.score[1]} EMBER`, 688, 56, 25, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  // Stones remaining as pips.
  for (let t = 0; t < 2; t++) {
    const left = STONES_PER_END - match.thrown[t];
    for (let i = 0; i < STONES_PER_END; i++) {
      ctx.beginPath();
      ctx.arc(902 + i * 22, 34 + t * 30, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? TEAMS[t].main : 'rgba(255,255,255,.14)';
      ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    }
    text(ctx, TEAMS[t].name, 894, 34 + t * 30, 12, TEAMS[t].light, 'right', 700, 'Verdana, sans-serif');
  }
  button(ctx, 'mute', 1172, 22, 74, 42, muted ? '🔇 OFF' : '🔊 ON');
  // Message strip under the sheet.
  ctx.fillStyle = 'rgba(7,22,36,.92)';
  ctx.fillRect(0, 660, W, 60);
  text(ctx, match.message, 34, 690, 19, '#dceef8', 'left', 600);
  text(ctx, 'Mouse aim · hold SPACE charge · Q/E curl · hold S sweep · R restart · M mute',
    W - 30, 690, 13.5, '#7fa8c2', 'right', 600, 'Verdana, sans-serif');
}

function drawRail(ctx, match) {
  const x = 962, w = 284;
  ctx.fillStyle = 'rgba(10,30,47,.94)';
  rr(ctx, x, 104, w, 540, 14); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(150,205,240,.35)'; ctx.stroke();
  text(ctx, 'SCOREBOARD', x + w / 2, 132, 17, '#cfeeff', 'center', 800, 'Verdana, sans-serif');
  // Per-end table.
  const cols = [x + 26, x + 96, x + 168, x + 238];
  text(ctx, 'END', cols[0], 162, 13, '#8fc6e4', 'center', 700, 'Verdana, sans-serif');
  text(ctx, 'FROST', cols[1], 162, 13, TEAMS[0].light, 'center', 700, 'Verdana, sans-serif');
  text(ctx, 'EMBER', cols[2], 162, TEAMS[1].light, 'center', 700, 'Verdana, sans-serif');
  text(ctx, '🔨', cols[3], 162, 14, '#fff', 'center');
  for (let e = 1; e <= ENDS; e++) {
    const y = 188 + (e - 1) * 34;
    if (e === match.end) {
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      rr(ctx, x + 14, y - 15, w - 28, 30, 7); ctx.fill();
    }
    const row = match.endScores[e - 1];
    text(ctx, String(e), cols[0], y, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
    text(ctx, row ? String(row[0]) : '·', cols[1], y, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
    text(ctx, row ? String(row[1]) : '·', cols[2], y, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
    if (e === match.end) text(ctx, TEAMS[match.hammer].short, cols[3], y, 14, TEAMS[match.hammer].light, 'center', 800, 'Verdana, sans-serif');
  }
  const ty = 188 + ENDS * 34 + 8;
  ctx.strokeStyle = 'rgba(150,205,240,.4)';
  ctx.beginPath(); ctx.moveTo(x + 18, ty - 18); ctx.lineTo(x + w - 18, ty - 18); ctx.stroke();
  text(ctx, 'TOTAL', x + 16, ty, 13, '#8fc6e4', 'left', 800, 'Verdana, sans-serif');
  text(ctx, String(match.score[0]), cols[1], ty, 22, '#fff', 'center', 800, 'Verdana, sans-serif');
  text(ctx, String(match.score[1]), cols[2], ty, 22, '#fff', 'center', 800, 'Verdana, sans-serif');

  // Throw controls: power bar and curl dial.
  const cy = ty + 52;
  text(ctx, match.phase === 'sliding' ? 'SWEEP THE ICE!' : 'THROW', x + w / 2, cy, 16, '#cfeeff', 'center', 800, 'Verdana, sans-serif');
  text(ctx, 'POWER', x + 26, cy + 34, 12, '#8fc6e4', 'left', 700, 'Verdana, sans-serif');
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  rr(ctx, x + 26, cy + 48, w - 52, 20, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x + 26, 0, x + w - 26, 0);
  grad.addColorStop(0, '#35b6e8'); grad.addColorStop(0.6, '#f2c14e'); grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  rr(ctx, x + 26, cy + 48, (w - 52) * clamp(match.power, 0, 100) / 100, 20, 9); ctx.fill();
  text(ctx, `${Math.round(match.power)}`, x + w - 26, cy + 34, 14, '#fff', 'right', 800, 'Verdana, sans-serif');
  text(ctx, 'CURL', x + 26, cy + 92, 12, '#8fc6e4', 'left', 700, 'Verdana, sans-serif');
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  rr(ctx, x + 26, cy + 106, w - 52, 14, 7); ctx.fill();
  const curlX = x + 26 + (w - 52) * (clamp(match.spin, -1, 1) + 1) / 2;
  ctx.beginPath(); ctx.arc(curlX, cy + 113, 11, 0, Math.PI * 2);
  ctx.fillStyle = TEAMS[match.turnTeam].main; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
  text(ctx, '◀ out-turn', x + 26, cy + 136, 12, '#9fc4da', 'left', 600, 'Verdana, sans-serif');
  text(ctx, 'in-turn ▶', x + w - 26, cy + 136, 12, '#9fc4da', 'right', 600, 'Verdana, sans-serif');

  button(ctx, 'throw', x + 26, cy + 156, w - 52, 44,
    match.phase === 'sliding' ? 'HOLD TO SWEEP 🧹' : 'THROW  (hold SPACE)',
    match.sweeping, TEAMS[match.turnTeam].main);
  const my = cy + 216;
  button(ctx, 'mode-ai', x + 26, my, 74, 36, 'VS AI', match.mode === 'ai');
  button(ctx, 'mode-2p', x + 106, my, 74, 36, '2 PLAY', match.mode === '2p');
  button(ctx, 'mode-demo', x + 186, my, 72, 36, 'DEMO', match.mode === 'demo');
}

function overlay(ctx, title, lines, accent = '#7fd0f2') {
  ctx.fillStyle = 'rgba(5,17,28,.58)';
  ctx.fillRect(SHEET.x - 14, SHEET.y - 14, SHEET.w + 28, SHEET.h + 28);
  const w = 560, h = 168 + lines.length * 34, x = (SHEET.x + SHEET.w / 2) - w / 2, y = 374 - h / 2;
  ctx.fillStyle = 'rgba(9,28,44,.96)';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = accent; ctx.stroke();
  text(ctx, title, x + w / 2, y + 44, 32, '#ffffff', 'center', 800);
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + 88 + i * 34, 17, '#cfe6f3', 'center', 600, 'Verdana, sans-serif');
  });
  return { x, y, w, h };
}

function draw(ctx, match, time, muted) {
  buttons.length = 0;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d2740'); bg.addColorStop(1, '#061625');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  drawSheet(ctx);
  drawTrail(ctx, match);
  drawPreview(ctx, match);
  const sorted = [...match.stones].filter((s) => !s.removed).sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, match.active === s, time);
  drawSweepers(ctx, match, time);
  for (const p of match.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.team === 0 ? '#bfe9fb' : '#ffd9b0'; ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawRail(ctx, match);
  drawHud(ctx, match, muted);

  if (match.phase === 'menu') {
    const box = overlay(ctx, 'Frost & Ember', [
      'Four ends · six stones a side · closest stone scores',
      'Aim with the mouse — the dots show the curling line',
      'Hold SPACE to charge power, release to throw',
      'While it slides, hold S (or the mouse) to sweep:',
      'sweeping straightens the line and adds distance',
    ]);
    button(ctx, 'mode-ai', box.x + 52, box.y + box.h - 62, 140, 44, '▶ VS AI', true);
    button(ctx, 'mode-2p', box.x + 210, box.y + box.h - 62, 140, 44, '2 PLAYERS');
    button(ctx, 'mode-demo', box.x + 368, box.y + box.h - 62, 140, 44, 'AI DEMO');
  } else if (match.phase === 'summary') {
    const row = match.endScores[match.endScores.length - 1] ?? [0, 0];
    const box = overlay(ctx, `End ${match.end} complete`, [
      row[0] ? `Frost scores ${row[0]}` : row[1] ? `Ember scores ${row[1]}` : 'Blank end — no score',
      `Match score  Frost ${match.score[0]} — ${match.score[1]} Ember`,
      `🔨 Hammer to ${TEAMS[match.hammer].name} for end ${match.end + 1}`,
    ], TEAMS[match.hammer].light);
    button(ctx, 'next', box.x + box.w / 2 - 90, box.y + box.h - 62, 180, 44, `END ${match.end + 1} ▶`, true);
  } else if (match.phase === 'over') {
    const winner = match.score[0] === match.score[1] ? 'A tied match!'
      : `${match.score[0] > match.score[1] ? 'Frost' : 'Ember'} wins!`;
    const box = overlay(ctx, `🏆 ${winner}`, [
      `Final score  Frost ${match.score[0]} — ${match.score[1]} Ember`,
      match.endScores.map((r, i) => `End ${i + 1}: ${r[0]}–${r[1]}`).join('   '),
    ], '#f2c14e');
    button(ctx, 'restart', box.x + box.w / 2 - 90, box.y + box.h - 62, 180, 44, 'REMATCH (R)', true);
  }
}
