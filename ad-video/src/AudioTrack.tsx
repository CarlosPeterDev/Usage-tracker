// Sound design on the film timeline (frames). All files are synthesised by scripts/synth-audio.mjs: original, no licences.
import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import { FEATURES, T } from './scenes';

type Cue = { f: number; file: string; vol: number };

const cues: Cue[] = [
  { f: 0, file: 'hit_intro', vol: 0.55 },
  { f: 8, file: 'drain', vol: 0.55 },
  ...Array.from({ length: 12 }, (_, i) => ({ f: 16 + i * 6, file: 'blip', vol: 0.16 })),
  { f: 92, file: 'impact', vol: 0.9 },
  { f: T.reveal + 2, file: 'swish', vol: 0.5 },
  { f: T.reveal + 8, file: 'riser', vol: 0.35 },
  { f: T.reveal + 44, file: 'brand', vol: 0.55 },
  { f: 188, file: 'whoosh', vol: 0.5 },
  ...FEATURES.map((x) => ({ f: x.a - 2, file: 'whoosh', vol: 0.4 })),
  ...[248, 262, 340, 366, 430, 452, 524, 540, 556, 572, 612, 628, 644].map((f) => ({ f, file: 'tick', vol: 0.4 })),
  { f: T.privacy - 6, file: 'swish', vol: 0.5 },
  { f: T.privacy + 44, file: 'chime', vol: 0.5 },
  { f: T.brand - 6, file: 'swish', vol: 0.45 },
  { f: T.brand + 26, file: 'brand', vol: 0.8 },
  { f: T.brand + 64, file: 'tick', vol: 0.5 },
];

export const AudioTrack: React.FC = () => (
  <>
    <Audio src={staticFile('sfx/music.wav')} volume={0.42} />
    {cues.map((c, i) => (
      <Sequence key={i} from={c.f} layout="none">
        <Audio src={staticFile(`sfx/${c.file}.wav`)} volume={c.vol} />
      </Sequence>
    ))}
  </>
);
