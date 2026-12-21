// Moving background shared by every scene: dark teal gradient, drifting glows, a slow grid. `warm` tints it peach/red (the hook).
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C } from './theme';
import { useLayout } from './layout';

export const Backdrop: React.FC<{ warm?: number }> = ({ warm = 0 }) => {
  const f = useCurrentFrame();
  const { width, height, u } = useLayout();
  const g1x = 50 + 22 * Math.sin(f / 70), g1y = 30 + 12 * Math.cos(f / 90);
  const g2x = 30 + 28 * Math.cos(f / 110), g2y = 78 + 10 * Math.sin(f / 80);
  const glow = warm > 0.5 ? C.red : C.mint;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${C.bg2} 0%, ${C.bg1} 48%, ${C.bg0} 100%)` }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${g1x}% ${g1y}%, ${warm > 0 ? 'rgba(255,106,87,' : 'rgba(105,224,195,'}${0.1 + 0.1 * warm}), transparent 42%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${g2x}% ${g2y}%, rgba(255,197,132,${0.07 + 0.06 * warm}), transparent 40%)` }} />
      <AbsoluteFill style={{ opacity: 0.16, backgroundImage: `linear-gradient(${glow}22 1px, transparent 1px), linear-gradient(90deg, ${glow}22 1px, transparent 1px)`, backgroundSize: `${u * 0.09}px ${u * 0.09}px`, backgroundPosition: `${(f * 0.4) % (u * 0.09)}px ${(f * 0.25) % (u * 0.09)}px`, maskImage: 'radial-gradient(ellipse at center, #000 20%, transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse at center, #000 20%, transparent 75%)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)' }} />
      <div style={{ position: 'absolute', width, height }} />
    </AbsoluteFill>
  );
};
