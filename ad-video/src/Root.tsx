import React from 'react';
import { Composition } from 'remotion';
import { Ad } from './Ad';
import { FPS, TOTAL_FRAMES } from './scenes';

const common = { component: Ad, durationInFrames: TOTAL_FRAMES, fps: FPS } as const;

export const Root: React.FC = () => (
  <>
    <Composition id="AdVertical" {...common} width={1080} height={1920} defaultProps={{ lang: 'en' as const }} />
    <Composition id="AdLandscape" {...common} width={1920} height={1080} defaultProps={{ lang: 'en' as const }} />
    <Composition id="AdVerticalAr" {...common} width={1080} height={1920} defaultProps={{ lang: 'ar' as const }} />
    <Composition id="AdLandscapeAr" {...common} width={1920} height={1080} defaultProps={{ lang: 'ar' as const }} />
  </>
);
