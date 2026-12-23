import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AudioTrack } from './AudioTrack';
import { LangCtx } from './cues';
import { Backdrop } from './Backdrop';
import './fonts';
import { PhoneLayer } from './Phone';
import { Brand, Features, Hook, Privacy, Reveal } from './Scenes';
import { T } from './scenes';
import { clamp } from './theme';

export const Ad: React.FC<{ lang?: 'en' | 'ar' }> = ({ lang = 'en' }) => {
  const f = useCurrentFrame();
  const warm = interpolate(f, [60, 96, 112], [1, 1, 0], clamp);
  return (
    <LangCtx.Provider value={lang}>
    <AbsoluteFill style={{ background: C0 }}>
      <Backdrop warm={f < T.reveal + 10 ? warm : 0} />
      {f < T.reveal + 4 && <Hook />}
      <Reveal />
      <PhoneLayer />
      <Features />
      <Privacy />
      <Brand />
      <AudioTrack lang={lang} />
    </AbsoluteFill>
    </LangCtx.Provider>
  );
};
const C0 = '#050d0d';
