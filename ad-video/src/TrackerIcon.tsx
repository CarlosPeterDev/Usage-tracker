// The app's launcher icon, redrawn from android_overlay/res/drawable/tracker_icon.xml so it can animate (draw-on).
import React from 'react';
import { C, ease } from './theme';

export const TrackerIcon: React.FC<{ size: number; progress?: number; radius?: number }> = ({ size, progress = 1, radius = 25 }) => {
  const p = (a: number, b: number) => ease((progress - a) / (b - a));
  const bar = (x: number, h: number, a: number, b: number) => {
    const k = p(a, b);
    return <rect key={x} x={x} y={69 - h * k} width={9} height={h * k} fill={C.mint} />;
  };
  return (
    <svg width={size} height={size} viewBox="0 0 108 108" style={{ display: 'block', overflow: 'visible' }}>
      <g opacity={p(0, 0.2)} transform={`scale(${0.9 + 0.1 * p(0, 0.2)})`} style={{ transformOrigin: '54px 54px' }}>
        <path fill={C.bg2} d={`M${radius},0H${108 - radius}Q108,0 108,${radius}V${108 - radius}Q108,108 ${108 - radius},108H${radius}Q0,108 0,${108 - radius}V${radius}Q0,0 ${radius},0Z`} />
      </g>
      <path d="M75,29A33,33 0,1 1,31 29" fill="none" stroke={C.mint} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p(0.12, 0.6)} />
      {bar(36, 13, 0.5, 0.72)}
      {bar(50, 22, 0.58, 0.8)}
      {bar(64, 31, 0.66, 0.88)}
      <circle cx={54} cy={22} r={4 * p(0.82, 1)} fill={C.peach} />
    </svg>
  );
};
