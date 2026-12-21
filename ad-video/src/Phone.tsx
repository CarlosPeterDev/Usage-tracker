// A CSS-3D smartphone that carries the REAL emulator screenshots (public/shots). One persistent layer across scenes 2-3:
// it rises in during the reveal, drifts through poses while features change, and leaves before the privacy scene.
import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp, C, ease } from './theme';
import { useLayout } from './layout';
import { SCREENS, T } from './scenes';

const SW = 360, SH = 800; // screen: the emulator is 1080x2400, same 9:20 ratio
const PW = SW + 28, PH = SH + 28;
export const PHONE_ENTER = 190;
export const PHONE_EXIT = 690;

export const phoneGeometry = (portrait: boolean, width: number, height: number) => {
  const targetH = portrait ? height * 0.56 : height * 0.8;
  const S = targetH / PH;
  return { S, cx: portrait ? width * 0.5 : width * 0.75, cy: portrait ? height * 0.575 : height * 0.5, W: PW * S, H: PH * S };
};

const Screen: React.FC<{ name: string; opacity: number; zoom?: number }> = ({ name, opacity, zoom = 1 }) => (
  <div style={{ position: 'absolute', inset: 0, opacity, transform: `scale(${zoom})` }}>
    <Img src={staticFile(`shots/${name}.png`)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
  </div>
);

export const PhoneLayer: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { portrait, width, height } = useLayout();
  if (f < PHONE_ENTER - 2 || f > PHONE_EXIT + 30) return null;
  const { S, cx, cy } = phoneGeometry(portrait, width, height);
  const enter = spring({ frame: f - PHONE_ENTER, fps, config: { damping: 20, stiffness: 60 } });
  const exit = ease((f - PHONE_EXIT) / 24);
  const t = (f - PHONE_ENTER) / (PHONE_EXIT - PHONE_ENTER);
  // slow, smooth pose changes; the phone keeps turning a little so the 3D reads
  const ry = interpolate(enter, [0, 1], [-58, -16]) + 34 * Math.sin(t * Math.PI * 1.6) - 10 * t;
  const rx = interpolate(enter, [0, 1], [14, 6]) - 5 * Math.sin(t * Math.PI * 2);
  const ty = (1 - enter) * height * 0.3 + 7 * Math.sin(f / 22) + exit * height * 0.25;
  const sc = (0.8 + 0.2 * enter) * (1 - 0.1 * exit);
  const op = Math.min(1, enter * 1.6) * (1 - exit);
  const layers = Array.from({ length: 9 }, (_, i) => -9 + i * 2);
  const glare = 112 + ry * 0.6;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <div style={{ position: 'absolute', left: cx - PW * 0.62 * S, top: cy + PH * 0.5 * S - 10, width: PW * 1.24 * S, height: 80 * S, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(0,0,0,0.6), rgba(0,0,0,0) 70%)', filter: 'blur(16px)', opacity: enter }} />
      <div style={{ position: 'absolute', left: cx - PW * 0.9 * S, top: cy - PH * 0.6 * S, width: PW * 1.8 * S, height: PH * 1.2 * S, background: `radial-gradient(ellipse, rgba(105,224,195,0.2), rgba(105,224,195,0) 60%)`, opacity: enter }} />
      <div style={{ position: 'absolute', inset: 0, perspective: 2600, perspectiveOrigin: `${cx}px ${cy}px` }}>
        <div style={{ position: 'absolute', left: cx - PW / 2, top: cy - PH / 2, width: PW, height: PH, transformStyle: 'preserve-3d', transform: `translateY(${ty}px) scale(${S * sc}) rotateX(${rx}deg) rotateY(${ry}deg)` }}>
          {layers.map((z, i) => (
            <div key={i} style={{ position: 'absolute', inset: 0, borderRadius: 60, background: `linear-gradient(135deg, #2c3a3a, #121a1a ${40 + i * 3}%, #1f2b2b)`, transform: `translateZ(${z}px)` }} />
          ))}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 60, background: '#040707', transform: 'translateZ(10px)', boxShadow: `inset 0 0 0 2px #3b4a4a, inset 0 0 0 3.5px ${C.mint}44` }}>
            <div style={{ position: 'absolute', left: 14, top: 14, width: SW, height: SH, borderRadius: 46, overflow: 'hidden', background: '#000' }}>
              {SCREENS.map((s) => {
                const lf = f;
                const abs = { a: s.a === 0 ? 0 : s.a + T.reveal * 0, b: s.b };
                const o = interpolate(lf, [abs.a - 8, abs.a + 4, abs.b - 4, abs.b + 8], [s.a === 0 ? 1 : 0, 1, 1, s.b >= 9999 ? 1 : 0], clamp);
                if (o <= 0.001) return null;
                return <Screen key={s.name} name={s.name} opacity={o} zoom={1 + 0.02 * (1 - o)} />;
              })}
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${glare}deg, rgba(255,255,255,0) ${30 - ry * 0.4}%, rgba(255,255,255,0.09) ${44 - ry * 0.4}%, rgba(255,255,255,0) ${58 - ry * 0.4}%)`, pointerEvents: 'none' }} />
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
