// Mixes the supplied voice-over, music and sound effects (audio/, made with Gemini's TTS + music tools) into one soundtrack per language.
// Voice lines are placed on the timeline below; the music is ducked under the voice with a side-chain compressor; a limiter protects the peak.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../audio');
const outDir = path.resolve(here, '../public/audio');
fs.mkdirSync(outDir, { recursive: true });

// Film timeline (s). The film is 34 s: the 30 s music gets two extra bars (4 s) inserted at 16 s so the "alerts" part can be explained.
// voice lines, in order: 01 hook, 02 meet, 03 side by side, 04 day/week/month, 05 every app, 06 reports, 10 alerts, 07 look+language+widgets, 08 private, 09 brand
const starts = JSON.parse(fs.readFileSync(path.join(root, 'vo-starts.json'), 'utf8'));
const cueWords = JSON.parse(fs.readFileSync(path.join(root, 'cue-words.json'), 'utf8'));
const timing = JSON.parse(fs.readFileSync(path.join(root, 'word-timing.json'), 'utf8'));
const VO = ['01', '02', '03', '04', '05', '06', '10', '07', '08', '09'].map((n) => [n, starts[n]]);
const cueTime = (lang, c) => starts[c.line] + timing[lang][c.line].words[c[lang]][1] + (c.plus ?? 0);
const TOTAL_S = 34;
// sound effect, start (s), gain (kept low so the voice stays on top)
const SFX_BASE = [
  ['sfx_drain_down', 0.3, 0.26], ['sfx_riser_short', 2.05, 0.32], ['sfx_impact_soft', 3.45, 0.44], ['sfx_chime_success', 4.3, 0.24],
  ['sfx_whoosh_soft', 7.9, 0.22], ['sfx_whoosh_soft', 10.9, 0.22], ['sfx_whoosh_soft', 13.9, 0.22], ['sfx_whoosh_soft', 16.9, 0.22], ['sfx_whoosh_soft', 23.9, 0.22],
  ['sfx_swish_long', 26.7, 0.2], ['sfx_chime_success', 28.4, 0.3], ['sfx_whoosh_soft', 30.35, 0.2], ['sfx_logo_sting', 30.6, 0.4], ['sfx_ui_blip', 32.1, 0.48],
];
const MUSIC_GAIN = 0.5;
const VO_AT = VO.map((v) => v[1]);

for (const lang of ['en', 'ar']) {
  const SFX = [...SFX_BASE, ...Object.values(cueWords).filter((c) => c.pop !== false).map((c) => ['sfx_ui_pop', cueTime(lang, c) - 0.03, 0.42])];
  const sfx = (n) => path.join(root, 'sfx', n + '.wav');
  const vo = (i) => path.join(root, `vo_${lang}`, `vo_${VO[i][0]}${lang === 'ar' ? '_ar' : ''}.wav`);
  const inputs = [path.join(root, 'music/music_full.wav'), ...VO_AT.map((_, i) => vo(i)), ...SFX.map(([n]) => sfx(n))];
  for (const f of inputs) if (!fs.existsSync(f)) throw new Error('missing audio file ' + f);
  const ms = (s) => Math.round(s * 1000);
  const f = [];
  f.push(`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${MUSIC_GAIN},asplit=3[m1][m2][m3]`);
  f.push(`[m1]atrim=0:16,asetpts=PTS-STARTPTS,afade=t=out:st=15.99:d=0.01[ma]`);
  f.push(`[m2]atrim=12:16,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=3.99:d=0.01[mb]`);
  f.push(`[m3]atrim=16:30,asetpts=PTS-STARTPTS,afade=t=in:d=0.01[mc]`);
  f.push(`[ma][mb][mc]concat=n=3:v=0:a=1[mus]`);
  VO_AT.forEach((t, i) => f.push(`[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms(t)}|${ms(t)}[v${i}]`));
  f.push(`${VO_AT.map((_, i) => `[v${i}]`).join('')}amix=inputs=${VO_AT.length}:normalize=0:dropout_transition=0,asplit=2[vo][vokey]`);
  f.push(`[mus][vokey]sidechaincompress=threshold=0.02:ratio=7:attack=25:release=450:makeup=1[musd]`);
  const s0 = 1 + VO_AT.length;
  SFX.forEach(([, t, g], i) => f.push(`[${s0 + i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms(t)}|${ms(t)},volume=${g}[s${i}]`));
  f.push(`${SFX.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SFX.length}:normalize=0:dropout_transition=0[sfx]`);
  f.push(`[musd][vo][sfx]amix=inputs=3:normalize=0:dropout_transition=0,apad=whole_dur=${TOTAL_S},atrim=0:${TOTAL_S},afade=t=in:d=0.05,afade=t=out:st=${TOTAL_S - 0.6}:d=0.6,alimiter=limit=0.84:level=false[out]`);
  const args = ['-y', '-hide_banner', '-loglevel', 'error', ...inputs.flatMap((i) => ['-i', i]), '-filter_complex', f.join(';'), '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', path.join(outDir, `soundtrack-${lang}.wav`)];
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  const loud = execFileSync('ffmpeg', ['-nostats', '-i', path.join(outDir, `soundtrack-${lang}.wav`), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  console.log(`soundtrack-${lang}.wav`, (loud.match(/I:\s+(-?[\d.]+) LUFS/g) ?? []).pop(), (loud.match(/Peak:\s+(-?[\d.]+) dBFS/g) ?? []).pop());
}
