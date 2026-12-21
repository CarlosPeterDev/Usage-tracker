// Small reusable pieces: glass pills, a mini ring gauge, mini bars. All are pure functions of props (no timers).
import React from 'react';
import { C } from './theme';

export const Glass: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ background: C.glass, border: `1.5px solid ${C.glassEdge}`, borderRadius: 999, boxShadow: '0 14px 40px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.04)', backdropFilter: 'blur(10px)', ...style }}>{children}</div>
);

export const Ring: React.FC<{ size: number; value: number; color?: string; stroke?: number }> = ({ size, value, color = C.mint, stroke = 10 }) => {
  const r = 50 - stroke / 2;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block' }}>
      <circle cx={50} cy={50} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
      <circle cx={50} cy={50} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.max(0.001, Math.min(1, value))} transform="rotate(-90 50 50)" />
    </svg>
  );
};

export const Bars: React.FC<{ w: number; h: number; values: number[]; progress: number; hot?: number }> = ({ w, h, values, progress, hot = -1 }) => {
  const gap = w * 0.06, bw = (w - gap * (values.length - 1)) / values.length;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap, width: w, height: h }}>
      {values.map((v, i) => {
        const k = Math.max(0, Math.min(1, progress * values.length - i * 0.55));
        return <div key={i} style={{ width: bw, height: h * v * k, borderRadius: bw * 0.3, background: i === hot ? C.peach : C.mint, opacity: i === hot ? 1 : 0.85 }} />;
      })}
    </div>
  );
};
