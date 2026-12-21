// Guard: only synthesised audio may be present, and the screenshots must exist.
import fs from 'node:fs';
const dir = new URL('../public/', import.meta.url).pathname;
const allowed = new Set(['whoosh', 'swish', 'riser', 'tick', 'blip', 'drain', 'chime', 'hit_intro', 'impact', 'brand', 'music'].map((n) => n + '.wav'));
const bad = fs.readdirSync(dir + 'sfx').filter((f) => !allowed.has(f));
if (bad.length) { console.error('unexpected audio files (only synthesised audio is allowed):', bad.join(', ')); process.exit(1); }
const missing = [...allowed].filter((f) => !fs.existsSync(dir + 'sfx/' + f));
if (missing.length) { console.error('missing synthesised audio:', missing.join(', ')); process.exit(1); }
if (!fs.existsSync(dir + 'shots/01-dashboard.png')) { console.error('screenshots missing: run prepare-assets'); process.exit(1); }
console.log('Asset check passed: 11 synthesised audio files, screenshots present.');
