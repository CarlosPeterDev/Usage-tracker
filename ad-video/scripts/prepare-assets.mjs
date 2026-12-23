// Prepares public/ (generated, git-ignored): screenshots, widget previews, fonts, and the mixed soundtracks (see mix-audio.mjs).
//   Screenshots come from the capture job (SHOTS_DIR, default ./shots-input or ../out/shots). Optional screens that were not captured fall back to a similar one.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(here, '../public');
const repo = path.resolve(here, '../..');
for (const d of ['shots', 'audio', 'fonts', 'widgets']) fs.mkdirSync(path.join(pub, d), { recursive: true });

const candidates = [process.env.SHOTS_DIR, path.resolve(here, '../shots-input'), path.join(repo, 'out/shots')].filter(Boolean);
const shotsDir = candidates.find((d) => fs.existsSync(path.join(d, '01-dashboard.png')));
if (!shotsDir) throw new Error(`no screenshots found (looked in ${candidates.join(', ')}); run the capture job first`);

const REQUIRED = ['01-dashboard', '02-wifi-details'];
// optional screen -> fallback chain
const FALLBACK = {
  '03-wifi-apps': ['02-wifi-details'], '04-wifi-monthly': ['02-wifi-details'], '07-reports': ['01-dashboard'], '08-plan': ['01-dashboard'],
  '11-dashboard-dark': ['01-dashboard'], '14-home-widgets': ['01-dashboard'], '07b-reports-apps': ['07-reports'], '13-dashboard-arabic': ['01-dashboard'],
};
const have = (n) => fs.existsSync(path.join(shotsDir, n + '.png')) && fs.statSync(path.join(shotsDir, n + '.png')).size > 8000;
const report = [];
for (const n of [...REQUIRED, ...Object.keys(FALLBACK)]) {
  const src = have(n) ? n : (FALLBACK[n] ?? []).find(have);
  if (!src) throw new Error(`required screenshot missing: ${n}`);
  fs.copyFileSync(path.join(shotsDir, src + '.png'), path.join(pub, 'shots', n + '.png'));
  report.push(src === n ? `${n}: captured` : `${n}: NOT captured, using ${src}`);
}
console.log(report.join('\n'));
fs.writeFileSync(path.join(pub, 'shots-report.txt'), report.join('\n') + '\n');

// the app's own widget previews (android_overlay/res/drawable-nodpi)
const wsrc = path.join(repo, 'android_overlay/res/drawable-nodpi');
for (const f of fs.readdirSync(wsrc)) if (f.endsWith('.png')) fs.copyFileSync(path.join(wsrc, f), path.join(pub, 'widgets', f));

const fontRoot = path.resolve(here, '../node_modules/@fontsource');
for (const [pkg, files] of [
  ['space-grotesk', ['latin-500', 'latin-700']],
  ['inter', ['latin-400', 'latin-500', 'latin-600', 'latin-700', 'latin-800']],
  ['noto-sans-arabic', ['arabic-600', 'arabic-700']],
]) {
  for (const w of files) {
    const file = `${pkg}-${w}-normal.woff2`;
    fs.copyFileSync(path.join(fontRoot, pkg, 'files', file), path.join(pub, 'fonts', file));
  }
}
execFileSync('node', [path.join(here, 'mix-audio.mjs')], { stdio: 'inherit' });
console.log('assets ready in', pub);
