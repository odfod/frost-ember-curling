// Hands Frost & Ember in: copies game/ and screenshots/ from this
// repository to /output (MAKEFUN_OUTPUT_DIR outside the grader) and
// writes the dossier the judge reads, with the kit's own library.
// vendor/makefun-game.ts is copied unchanged from the make.fun kit, as
// vendored in the public entry repository
// https://github.com/Yubo-Fe/makefun-twin-lanterns (vendor/makefun-game.ts).

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repo = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Frost & Ember handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${out}`);
