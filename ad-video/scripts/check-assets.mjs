// Guard: the mixed soundtracks and screenshots must exist.
import fs from 'node:fs';
const dir = new URL('../public/', import.meta.url).pathname;
for (const f of ['audio/soundtrack-en.wav', 'audio/soundtrack-ar.wav', 'shots/01-dashboard.png']) {
  if (!fs.existsSync(dir + f) || fs.statSync(dir + f).size < 10000) { console.error('missing or empty:', f); process.exit(1); }
}
console.log('Asset check passed: both soundtracks and the screenshots are present.');
