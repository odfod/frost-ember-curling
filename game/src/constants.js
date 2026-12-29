// Frost & Ember — shared geometry, teams and tuning.
// Loaded as classic scripts (see index.html) so file:// play works;
// top-level names here are shared with the later src/*.js files.
// The whole sheet is drawn top-down on one 1280x720 canvas: hack on the
// left, house on the right, scoreboard rail on the far right.

const W = 1280;
const H = 720;

const SHEET = { x: 34, y: 104, w: 906, h: 540 };
const HACK = { x: 104, y: SHEET.y + SHEET.h / 2 };
const HOUSE = { x: 796, y: SHEET.y + SHEET.h / 2, r: 148 };
const HOG_X = 300;          // a stone stopping short of here is removed
const BACK_X = HOUSE.x + HOUSE.r + 26;
const STONE_R = 19;

const ENDS = 4;
const STONES_PER_END = 6;   // per team, alternating throws

const TEAMS = [
  {
    id: 0, name: 'FROST', short: 'FR',
    main: '#1d7fb8', light: '#7fd0f2', dark: '#0d4a70', glow: 'rgba(80,190,240,.55)',
  },
  {
    id: 1, name: 'EMBER', short: 'EM',
    main: '#d95d26', light: '#ffb37a', dark: '#8a3410', glow: 'rgba(255,150,70,.55)',
  },
];

// Throw tuning: power 0..100 maps to release speed in px/s. Ice friction
// is a constant deceleration; curl is a sideways acceleration that grows
// as the stone slows, which is what makes a late bend possible.
const TUNING = {
  minSpeed: 240,
  maxSpeed: 600,
  friction: 78,          // px/s^2 on unswept ice
  sweepFriction: 0.52,   // sweeping multiplies friction by this
  sweepCurl: 0.34,       // ...and curl by this: sweeping straightens the line
  curlAccel: 15,         // px/s^2 at full grip, scaled by spin and slowness
  restSpeed: 7,          // below this a stone is at rest
  restitution: 0.93,     // stone-on-stone bounciness
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;
