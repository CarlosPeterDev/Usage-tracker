#!/usr/bin/env python3
"""Estimates when each word of every voice-over line is spoken, from the audio itself (no speech model is available offline).
Speech vs. pause is found from the 10 ms energy envelope; the words of the known script are then spread over the speech-only time in
proportion to their length, so pauses fall between words. Output: audio/word-timing.json  {lang: {line: {dur, words:[[word,t0,t1],..]}}}
Run:  python3 scripts/word-timing.py     (needs ffmpeg + numpy)"""
import json, re, subprocess, sys, pathlib
import numpy as np
root = pathlib.Path(__file__).resolve().parent.parent / 'audio'
man = json.load(open(root / 'manifest.json'))
extra = json.load(open(root / 'manifest-vo10.json'))
texts = {'en': {}, 'ar': {}}
for e in man['vo_en']: texts['en'][re.search(r'vo_(\d+)', e['file']).group(1)] = e['text']
for e in man['vo_ar']: texts['ar'][re.search(r'vo_(\d+)', e['file']).group(1)] = e['text']
for e in extra['files']: texts['ar' if e['language'].startswith('ar') else 'en']['10'] = e['text']

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def weight(w, lang):
    letters = re.sub(r'[^\w]', '', w)
    if lang == 'ar': return max(1.0, len(re.sub(r'[\u064B-\u0652\u0640]', '', letters)) * 0.9)
    if letters.isdigit(): return 2.2 + len(letters) * 0.9            # "50" -> fifty
    syl = len(re.findall(r'[aeiouy]+', letters.lower())) or 1
    return 1.0 + syl * 1.6 + len(letters) * 0.15

out = {}
for lang in ('en', 'ar'):
    out[lang] = {}
    for line, text in texts[lang].items():
        f = root / f'vo_{lang}' / (f'vo_{line}.wav' if lang == 'en' else f'vo_{line}_ar.wav')
        x = load(f); hop = 160
        n = len(x) // hop
        env = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9
        db = 20 * np.log10(env); thr = db.max() - 32
        act = db > thr
        # fill short gaps (<70 ms) so plosives don't split words; drop blips (<40 ms)
        idx = np.flatnonzero(act)
        segs = []
        if len(idx):
            s = p = idx[0]
            for i in idx[1:]:
                if i - p > 7: segs.append((s, p + 1)); s = i
                p = i
            segs.append((s, p + 1))
        segs = [g for g in segs if g[1] - g[0] >= 4]
        words = text.replace('٪', '%').split()
        ws = np.array([weight(w, lang) for w in words]); cum = np.concatenate([[0], np.cumsum(ws)]) / ws.sum()
        total = sum(b - a for a, b in segs)
        def to_time(frac):            # position within speech-only time -> real time (10 ms units)
            acc = frac * total
            for a, b in segs:
                if acc <= b - a: return a + acc
                acc -= b - a
            return segs[-1][1]
        res = []
        for i, w in enumerate(words):
            res.append([w, round(float(to_time(cum[i])) / 100, 3), round(float(to_time(cum[i + 1])) / 100, 3)])
        out[lang][line] = {'dur': round(len(x) / 16000, 3), 'speech': [[a / 100, b / 100] for a, b in segs], 'words': res}
json.dump(out, open(root / 'word-timing.json', 'w'), ensure_ascii=False, indent=1)
for lang in out:
    for line in sorted(out[lang]):
        print(lang, line, ' '.join(f"{w}@{t0:.2f}" for w, t0, _ in out[lang][line]['words']))
