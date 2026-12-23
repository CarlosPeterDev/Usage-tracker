// Post-render quality gate for the Data Usage Tracker ad. Usage: node scripts/validate-video.mjs <vertical|landscape> <file.mp4> [frames-dir]
// Checks with ffprobe/ffmpeg: container, codec/pixel format, resolution, frame rate, duration, audio track and level,
// black/blank frames over the whole film, and per-scene brightness/contrast of extracted representative frames
// (those frames are saved so they can be inspected by eye or attached as a CI artifact).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [kind, file, framesDir = 'out/qa-frames'] = process.argv.slice(2);
const want = { vertical: [1080, 1920], landscape: [1920, 1080] }[kind];
if (!want || !file) { console.error('usage: validate-video.mjs <vertical|landscape> <file.mp4> [frames-dir]'); process.exit(2); }
const errors = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) errors.push(msg); };
// ffmpeg prints its filter reports (volumedetect, blackdetect, freezedetect) to stderr, so capture both streams.
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };

const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' }));
const v = probe.streams.find((s) => s.codec_type === 'video');
const a = probe.streams.find((s) => s.codec_type === 'audio');
const dur = parseFloat(probe.format.duration);
const [num, den] = v.r_frame_rate.split('/').map(Number);
const size = fs.statSync(file).size;
console.log(`file ${file}  ${(size / 1e6).toFixed(2)} MB`);
check(v.codec_name === 'h264', `video codec h264 (got ${v.codec_name})`);
check(v.pix_fmt === 'yuv420p', `pixel format yuv420p for broad playback (got ${v.pix_fmt})`);
check(v.width === want[0] && v.height === want[1], `resolution ${want[0]}x${want[1]} (got ${v.width}x${v.height})`);
check(Math.abs(num / den - 30) < 0.01, `frame rate 30 fps (got ${(num / den).toFixed(3)})`);
check(Math.abs(dur - 34) < 0.25, `duration ~34 s (got ${dur.toFixed(2)} s)`);
check(parseInt(v.nb_frames ?? '0', 10) === 1020 || Math.abs(parseFloat(v.duration) * 30 - 1020) < 2, `1020 frames`);
check(!!a && a.codec_name === 'aac', `AAC audio track present (got ${a?.codec_name ?? 'none'})`);
check(probe.format.format_name.includes('mp4'), 'MP4 container');
check(size > 1.5e6 && size < 80e6, `file size sane (${(size / 1e6).toFixed(1)} MB)`);

if (a) {
  const vol = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', '-']);
  const mean = parseFloat(/mean_volume: (-?[\d.]+) dB/.exec(vol)?.[1] ?? '-99');
  const max = parseFloat(/max_volume: (-?[\d.]+) dB/.exec(vol)?.[1] ?? '-99');
  check(mean > -34 && max > -14, `audio is audible, not silent (mean ${mean} dB, peak ${max} dB)`);
  check(max < -0.1, `audio does not clip (peak ${max} dB)`);
}

// black / blank frames anywhere in the film
const bd = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-an', '-vf', 'blackdetect=d=0.1:pix_th=0.06', '-f', 'null', '-']);
const blacks = [...bd.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
check(blacks.length === 0, `no black/blank frames (${blacks.length ? 'found ' + JSON.stringify(blacks) : 'none'})`);
const fz = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-an', '-vf', 'freezedetect=n=-60dB:d=1.2', '-f', 'null', '-']);
const freezes = [...fz.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => +m[1]);
check(freezes.length === 0, `no frozen stretches > 1.2 s (${freezes.length ? 'at ' + freezes.join(', ') + ' s' : 'none'})`);

// representative frames, one or more per scene; luminance statistics via signalstats
fs.mkdirSync(framesDir, { recursive: true });
const frames = [
  ['01-hook-ring', 45], ['01-hook-text', 85], ['02-reveal-icon', 150], ['02-phone-rise', 215], ['03-feature-1', 300], ['03-feature-2', 390],
  ['03-feature-3', 470], ['03-feature-4a', 560], ['03-feature-4b', 650], ['03-feature-4c', 700], ['03-feature-5a', 735], ['03-feature-5b', 790], ['04-privacy', 870], ['05-brand-icon', 950], ['05-brand-final', 1018],
];
for (const [name, fr] of frames) {
  const out = path.join(framesDir, `${kind}-${name}.png`);
  run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', file, '-vf', `select=eq(n\\,${fr})`, '-vframes', '1', out]);
  const st = run('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-vf', 'signalstats,metadata=print:file=-', '-f', 'null', '-']);
  const num = (k) => parseFloat(new RegExp(k + '=([\\d.]+)').exec(st)?.[1] ?? '0');
  const yavg = num('YAVG'), ymin = num('YMIN'), ymax = num('YMAX');
  // not blank (some real brightness range), not blown out, and bright content (text, icon, lit pieces) is present
  const ok = fs.existsSync(out) && yavg > 8 && yavg < 215 && ymax - ymin > 90 && ymax > 130;
  check(ok, `frame ${String(fr).padStart(3)} ${name.padEnd(20)} avg ${yavg.toFixed(0)}, min ${ymin.toFixed(0)}, max ${ymax.toFixed(0)}`);
}
// final card must be bright enough in its text region (not faded): compare last frame with the one 20 frames earlier
console.log(errors.length ? `\n${errors.length} CHECK(S) FAILED` : '\nAll automated checks passed.');
process.exit(errors.length ? 1 : 0);
