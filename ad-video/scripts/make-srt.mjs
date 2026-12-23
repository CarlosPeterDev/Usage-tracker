// Subtitle files (SRT) for both voice-overs, timed from the measured word timings and where each line sits in the film.
// Output: subtitles/data-usage-tracker-ad-en.srt and -ar.srt  (lines are split at the speaker's phrases)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../audio');
const starts = JSON.parse(fs.readFileSync(path.join(root, 'vo-starts.json'), 'utf8'));
const timing = JSON.parse(fs.readFileSync(path.join(root, 'word-timing.json'), 'utf8'));
const out = path.resolve(here, '../subtitles');
fs.mkdirSync(out, { recursive: true });
const ts = (s) => { const ms = Math.round(s * 1000); const p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
for (const lang of ['en', 'ar']) {
  const rows = [];
  for (const line of Object.keys(starts).sort((a, b) => starts[a] - starts[b])) {
    const words = timing[lang][line].words, t0 = starts[line];
    // split into phrases at sentence punctuation
    let cur = [];
    const flush = () => { if (cur.length) { rows.push([t0 + cur[0][1], t0 + cur[cur.length - 1][2] + 0.15, cur.map((w) => w[0]).join(' ')]); cur = []; } };
    for (const w of words) { cur.push(w); if (/[.!?؟]$/.test(w[0])) flush(); }
    flush();
  }
  rows.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < rows.length - 1; i++) rows[i][1] = Math.min(rows[i][1], rows[i + 1][0] - 0.02);
  fs.writeFileSync(path.join(out, `data-usage-tracker-ad-${lang}.srt`), rows.map((r, i) => `${i + 1}\n${ts(r[0])} --> ${ts(r[1])}\n${r[2]}\n`).join('\n'));
}
console.log('subtitles written');
