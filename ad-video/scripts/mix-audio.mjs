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

// seconds on the film timeline (30 fps): voice line n starts here
const VO_AT = [0.7, 4.4, 8.2, 11.2, 14.2, 17.2, 20.2, 23.4, 26.8];
// sound effect, start (s), gain
const SFX = [
  ['sfx_drain_down', 0.3, 0.32], ['sfx_riser_short', 2.05, 0.4], ['sfx_impact_soft', 3.45, 0.55], ['sfx_chime_success', 4.3, 0.3],
  ['sfx_whoosh_soft', 7.9, 0.28], ['sfx_whoosh_soft', 10.9, 0.28], ['sfx_whoosh_soft', 13.9, 0.28], ['sfx_whoosh_soft', 16.9, 0.28], ['sfx_whoosh_soft', 19.9, 0.28],
  ...[8.27, 8.7, 11.3, 12.2, 14.3, 15.1, 17.5, 18.0, 18.5, 19.1, 20.4, 20.9, 21.5].map((t) => ['sfx_ui_pop', t, 0.55]),
  ['sfx_swish_long', 22.7, 0.25], ['sfx_chime_success', 24.4, 0.38], ['sfx_whoosh_soft', 26.35, 0.25], ['sfx_logo_sting', 26.6, 0.5], ['sfx_ui_blip', 28.9, 0.6],
];
const MUSIC_GAIN = 0.62;

for (const lang of ['en', 'ar']) {
  const sfx = (n) => path.join(root, 'sfx', n + '.wav');
  const vo = (i) => path.join(root, `vo_${lang}`, `vo_0${i + 1}${lang === 'ar' ? '_ar' : ''}.wav`);
  const inputs = [path.join(root, 'music/music_full.wav'), ...VO_AT.map((_, i) => vo(i)), ...SFX.map(([n]) => sfx(n))];
  for (const f of inputs) if (!fs.existsSync(f)) throw new Error('missing audio file ' + f);
  const ms = (s) => Math.round(s * 1000);
  const f = [];
  f.push(`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${MUSIC_GAIN}[mus]`);
  VO_AT.forEach((t, i) => f.push(`[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms(t)}|${ms(t)}[v${i}]`));
  f.push(`${VO_AT.map((_, i) => `[v${i}]`).join('')}amix=inputs=${VO_AT.length}:normalize=0:dropout_transition=0,asplit=2[vo][vokey]`);
  f.push(`[mus][vokey]sidechaincompress=threshold=0.02:ratio=7:attack=25:release=450:makeup=1[musd]`);
  const s0 = 1 + VO_AT.length;
  SFX.forEach(([, t, g], i) => f.push(`[${s0 + i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms(t)}|${ms(t)},volume=${g}[s${i}]`));
  f.push(`${SFX.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SFX.length}:normalize=0:dropout_transition=0[sfx]`);
  f.push(`[musd][vo][sfx]amix=inputs=3:normalize=0:dropout_transition=0,apad=whole_dur=30,atrim=0:30,afade=t=in:d=0.05,afade=t=out:st=29.4:d=0.6,alimiter=limit=0.89:level=false[out]`);
  const args = ['-y', '-hide_banner', '-loglevel', 'error', ...inputs.flatMap((i) => ['-i', i]), '-filter_complex', f.join(';'), '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', path.join(outDir, `soundtrack-${lang}.wav`)];
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  const loud = execFileSync('ffmpeg', ['-nostats', '-i', path.join(outDir, `soundtrack-${lang}.wav`), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  console.log(`soundtrack-${lang}.wav`, (loud.match(/I:\s+(-?[\d.]+) LUFS/g) ?? []).pop(), (loud.match(/Peak:\s+(-?[\d.]+) dBFS/g) ?? []).pop());
}
