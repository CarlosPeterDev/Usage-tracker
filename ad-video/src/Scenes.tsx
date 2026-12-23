import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Bars, Glass, Ring } from './Bits';
import { DISPLAY, SANS } from './fonts';
import { useLayout } from './layout';
import { cueFrame, useLang } from './cues';
import { phoneGeometry } from './Phone';
import { FEATURES, T } from './scenes';
import { C, clamp, ease, easeOut, rnd } from './theme';
import { TrackerIcon } from './TrackerIcon';

/* ------------------------------------------------------------------------------------------- 1. HOOK (0-105) */
export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { portrait, u, width, height, safe } = useLayout();
  const drain = ease((f - 10) / 66); // 0 -> 1
  const left = 1 - drain * 0.97;
  const col = left > 0.5 ? C.mint : left > 0.2 ? C.peach : C.red;
  const size = u * (portrait ? 0.62 : 0.6);
  const rx = portrait ? width / 2 : width * 0.3;
  const ry = portrait ? height * 0.33 : height * 0.5;
  const burst = ease((f - 90) / 12);
  const out = interpolate(f, [92, 106], [1, 0], clamp);
  const pulse = 1 + (f > 66 ? 0.02 * Math.sin(f * 1.4) : 0);
  const lines = portrait ? ['WHERE DID', 'YOUR DATA', 'GO?'] : ['WHERE DID', 'YOUR DATA GO?'];
  const fs = u * (portrait ? 0.105 : 0.1);
  const lang = useLang();
  const hookAt = portrait ? [cueFrame(lang, 'hook1') - 4, cueFrame(lang, 'hook2') - 4, cueFrame(lang, 'hook3') - 4] : [cueFrame(lang, 'hook1') - 4, cueFrame(lang, 'hook2') - 4];
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: 'absolute', left: rx - size / 2, top: ry - size / 2, width: size, height: size, transform: `scale(${(1 + burst * 1.6) * pulse})`, opacity: 1 - burst * 0.7, filter: `drop-shadow(0 0 ${u * 0.05}px ${col}66)` }}>
        <Ring size={size} value={left} color={col} stroke={9} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, color: C.text }}>
          <div style={{ fontSize: size * 0.27, fontWeight: 700, color: col, fontVariantNumeric: 'tabular-nums' }}>{Math.max(3, Math.round(left * 100))}%</div>
          <div style={{ fontSize: size * 0.06, letterSpacing: size * 0.012, color: C.sub, fontFamily: SANS, fontWeight: 600 }}>PLAN LEFT</div>
        </div>
      </div>
      {Array.from({ length: 16 }, (_, i) => {
        const t0 = 14 + i * 3.6, k = (f - t0) / 34;
        if (k <= 0 || k >= 1) return null;
        const ang = -Math.PI * 0.95 + rnd(i + 3) * Math.PI * 1.35, dist = size * (0.52 + 0.55 * easeOut(k));
        return <div key={i} style={{ position: 'absolute', left: rx + Math.cos(ang) * dist, top: ry + Math.sin(ang) * dist, transform: 'translate(-50%,-50%)', opacity: Math.sin(Math.PI * k) * 0.85, fontFamily: SANS, fontWeight: 700, fontSize: u * (0.026 + rnd(i + 9) * 0.014), color: i % 3 === 0 ? C.peach : C.mint, letterSpacing: 1 }}>{['MB', 'KB', 'GB'][i % 3]}</div>;
      })}
      <div style={{ position: 'absolute', left: portrait ? safe.side : width * 0.55, right: portrait ? safe.side : width * 0.05, top: portrait ? height * 0.6 : height * 0.5, transform: portrait ? undefined : 'translateY(-50%)', textAlign: portrait ? 'center' : 'left', fontFamily: DISPLAY, fontWeight: 700, fontSize: fs, lineHeight: 1.08, color: C.text }}>
        {lines.map((ln, i) => {
          const k = spring({ frame: f - hookAt[i], fps, config: { damping: 18, stiffness: 110 } });
          const last = i === lines.length - 1;
          return <div key={i} style={{ opacity: Math.min(1, k * 1.5), transform: `translateY(${(1 - k) * fs * 0.5}px)`, filter: `blur(${(1 - k) * 10}px)`, color: last ? C.peach : C.text }}>{ln}</div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------------------------------- 2. REVEAL (105-240) */
export const Reveal: React.FC = () => {
  const lf = useCurrentFrame() - T.reveal;
  const { fps } = useVideoConfig();
  const { portrait, u, width, height } = useLayout();
  if (lf < -2 || lf > 112) return null;
  const draw = interpolate(lf, [4, 56], [0, 1], clamp);
  const isz = u * (portrait ? 0.4 : 0.34);
  const cx = portrait ? width / 2 : width * 0.3;
  const cy = portrait ? height * 0.34 : height * 0.42;
  const flash = interpolate(lf, [0, 5, 24], [0.45, 0.35, 0], clamp);
  const word = spring({ frame: lf - 36, fps, config: { damping: 16, stiffness: 100 } });
  const tag = interpolate(lf, [62, 78], [0, 1], clamp);
  const out = interpolate(lf, [66, 84], [1, 0], clamp);
  const wm = u * (portrait ? 0.088 : 0.068);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${(cx / width) * 100}% ${(cy / height) * 100}%, rgba(105,224,195,0.9), transparent 55%)`, opacity: flash }} />
      <div style={{ position: 'absolute', left: cx - isz / 2, top: cy - isz / 2, filter: `drop-shadow(0 0 ${u * 0.05}px rgba(105,224,195,0.4))`, transform: `scale(${0.92 + 0.08 * easeOut(lf / 30)})` }}>
        <TrackerIcon size={isz} progress={draw} />
      </div>
      <div style={{ position: 'absolute', left: portrait ? 0 : cx - width * 0.25, width: portrait ? width : width * 0.5, top: cy + isz * 0.62, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, color: C.text }}>
        <div style={{ fontSize: wm, lineHeight: 1.05, opacity: Math.min(1, word * 1.4), transform: `translateY(${(1 - word) * wm * 0.4}px)`, filter: `blur(${(1 - word) * 8}px)` }}>Data Usage Tracker</div>
        <div style={{ marginTop: u * 0.022, fontFamily: SANS, fontWeight: 500, fontSize: u * (portrait ? 0.036 : 0.03), color: C.sub, opacity: tag, transform: `translateY(${(1 - tag) * 12}px)` }}>See where every megabyte goes</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------------------------------- 3. FEATURES (240-690) */
const Callout: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait, u, width, height, safe } = useLayout();
  const idx = FEATURES.findIndex((x) => f >= x.a && f < x.b + 6);
  const left = portrait ? safe.side : width * 0.06;
  const w = portrait ? width - 2 * safe.side : width * 0.4;
  const top = portrait ? safe.top + height * 0.005 : height * 0.5 - u * 0.2;
  return (
    <div style={{ position: 'absolute', left, width: w, top, height: portrait ? height * 0.2 : u * 0.4, textAlign: portrait ? 'center' : 'left' }}>
      {FEATURES.map((x, i) => {
        const o = interpolate(f, [x.a, x.a + 10, x.b - 3, x.b + 6], [0, 1, 1, 0], clamp);
        if (o <= 0) return null;
        const rise = (1 - ease((f - x.a) / 14)) * u * 0.035;
        return (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: o, transform: `translateY(${rise}px)`, filter: `blur(${(1 - o) * 7}px)` }}>
            <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: u * 0.026, letterSpacing: u * 0.006, color: C.mint, marginBottom: u * 0.012 }}>{x.n} / 05</div>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, color: C.text, fontSize: u * (portrait ? 0.07 : 0.062), lineHeight: 1.1, textShadow: '0 4px 24px rgba(0,0,0,0.6)' }}>{x.title}</div>
            <div style={{ fontFamily: SANS, fontWeight: 400, color: C.sub, fontSize: u * (portrait ? 0.032 : 0.029), marginTop: u * 0.016, lineHeight: 1.4 }}>{x.sub}</div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: portrait ? '50%' : 0, transform: portrait ? 'translateX(-50%)' : undefined, top: portrait ? height * 0.145 : u * 0.37, display: 'flex', gap: u * 0.014 }}>
        {FEATURES.map((_, i) => <div key={i} style={{ width: i === idx ? u * 0.06 : u * 0.013, height: u * 0.007, borderRadius: u, background: i === idx ? C.mint : 'rgba(105,224,195,0.28)' }} />)}
      </div>
    </div>
  );
};

/** Glass cards that pop out beside the phone for each feature (positions are offsets from the phone centre, in units of `u`). */
const Floaters: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { portrait, u, width, height } = useLayout();
  const { cx, cy } = phoneGeometry(portrait, width, height);
  const pop = (at: number, life = 80) => {
    const k = spring({ frame: f - at, fps, config: { damping: 14, stiffness: 120 } });
    return { k, o: Math.min(1, k * 1.4) * interpolate(f, [at + life - 8, at + life], [1, 0], clamp) };
  };
  // Everything sits BESIDE the phone, never over its screen: left/right of the phone edge, inside the free space.
  const g = phoneGeometry(portrait, width, height);
  const gap = u * 0.018;
  const spaceL = Math.max(u * 0.2, g.cx - g.W / 2 - gap - (portrait ? u * 0.03 : width * 0.47));
  const spaceR = Math.max(u * 0.2, width - u * 0.03 - (g.cx + g.W / 2 + gap));
  const place = (side: -1 | 1, dy: number, at: number, life: number, node: (k: number, sp: number) => React.ReactNode, key: string) => {
    const { k, o } = pop(at, life);
    if (o <= 0.01) return null;
    const sp = side < 0 ? spaceL : spaceR;
    const x = side < 0 ? g.cx - g.W / 2 - gap : g.cx + g.W / 2 + gap;
    return (
      <div key={key} style={{ position: 'absolute', left: x, top: g.cy + dy * u, width: sp, display: 'flex', justifyContent: side < 0 ? 'flex-end' : 'flex-start', transform: `translate(${side < 0 ? '-100%' : '0'},-50%) translateY(${(1 - k) * u * 0.05 + Math.sin((f + at) / 18) * u * 0.006}px) scale(${0.85 + 0.15 * k})`, transformOrigin: side < 0 ? 'right center' : 'left center', opacity: o }}>
        {node(k, sp)}
      </div>
    );
  };
  const fs = u * (portrait ? 0.027 : 0.028);
  const pill = (label: string, dot: string, n?: string) => (
    <Glass style={{ padding: `${u * 0.013}px ${u * 0.022}px`, display: 'flex', alignItems: 'center', gap: u * 0.012, maxWidth: '100%' }}>
      <div style={{ flex: 'none', width: u * 0.018, height: u * 0.018, borderRadius: 99, background: dot }} />
      <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: fs, color: C.text, lineHeight: 1.2 }}>{label}{n ? <> <span style={{ fontFamily: DISPLAY, color: dot }}>{n}</span></> : null}</span>
    </Glass>
  );
  const card = (children: React.ReactNode, w: number) => (
    <Glass style={{ borderRadius: u * 0.035, padding: u * 0.024, width: w, display: 'flex', flexDirection: 'column', gap: u * 0.012 }}>{children}</Glass>
  );
  const lang = useLang();
  const at = (k: Parameters<typeof cueFrame>[1]) => cueFrame(lang, k);
  const life = (start: number, end: number) => Math.max(24, end - start);
  const items: React.ReactNode[] = [
    // 01: the two network tiles (spoken: "Wi-Fi and mobile data, side by side")
    place(-1, -0.2, at('a1'), life(at('a1'), 336), () => pill('Wi-Fi', C.mint), 'a1'),
    place(1, 0.14, at('a2'), life(at('a2'), 336), () => pill('Mobile data', C.peach), 'a2'),
    // 02: bars growing ("Day, week, month. Just tap any bar.")
    place(-1, -0.12, at('b1'), life(at('b1'), 426), (k, sp) => card(<><span style={{ fontFamily: SANS, fontWeight: 600, fontSize: fs * 0.85, color: C.sub }}>DAILY USAGE</span><Bars w={sp - u * 0.05} h={u * 0.12} values={[0.35, 0.55, 0.3, 0.8, 0.5, 0.95, 0.65]} progress={ease((f - at('b1') - 6) / 30)} hot={5} /></>, sp), 'b1'),
    place(1, 0.2, at('b2'), life(at('b2'), 426), () => pill('Tap a bar', C.mint), 'b2'),
    // 03: ranked apps ("Every app, ranked")
    place(-1, 0.05, at('c1'), life(at('c1'), 516), (k, sp) => card(<>{[['1', 0.95], ['2', 0.7], ['3', 0.52], ['4', 0.3]].map(([n, v], i) => (
      <div key={String(n)} style={{ display: 'flex', alignItems: 'center', gap: u * 0.012 }}>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, color: C.mint, fontSize: fs }}>{n}</span>
        <div style={{ height: u * 0.014, borderRadius: 99, width: (sp - u * 0.09) * Number(v) * ease((f - at('c1bars') + 18 - i * 3) / 18), background: `linear-gradient(90deg, ${C.mint}, ${C.mintDeep})` }} />
      </div>))}</>, sp), 'c1'),
    place(1, -0.16, at('c2'), life(at('c2'), 516), () => pill('System apps too', C.peach), 'c2'),
    // 04: CSV ("CSV export"), then alerts at 50 / 80 / 100 percent and the one-line explanation
    place(1, -0.2, at('d0'), life(at('d0'), 560), () => pill('Export CSV', C.mint), 'd0'),
    place(-1, -0.2, at('d1'), life(at('d1'), 726), () => pill('Alert at', C.mint, '50%'), 'd1'),
    place(-1, -0.04, at('d2'), life(at('d2'), 726), () => pill('Alert at', C.peach, '80%'), 'd2'),
    place(-1, 0.12, at('d3'), life(at('d3'), 726), () => pill('Alert at', C.red, '100%'), 'd3'),
    place(1, 0.1, at('d4'), life(at('d4'), 726), () => pill('Warns you before it runs out', C.mint), 'd4'),
    // 05: appearance, language, and the three real widgets ("Widgets on your home screen")
    place(-1, -0.16, at('e1'), life(at('e1'), 772), () => pill('Light · Dark · Auto', C.mint), 'e1'),
    place(1, -0.02, at('e2'), life(at('e2'), 772), () => pill('English · العربية', C.peach), 'e2'),
    place(-1, -0.2, at('e3'), life(at('e3'), 808), () => pill('Wi-Fi + mobile data', C.mint), 'e3'),
    place(1, -0.02, at('e4'), life(at('e4'), 808), () => pill('Wi-Fi only', C.mint), 'e4'),
    place(-1, 0.16, at('e5'), life(at('e5'), 808), () => pill('Mobile data only', C.peach), 'e5'),
  ];
  return <AbsoluteFill>{items}</AbsoluteFill>;
};

export const Features: React.FC = () => {
  const f = useCurrentFrame();
  if (f < T.features - 12 || f > T.privacy + 20) return null;
  const fade = interpolate(f, [T.features - 12, T.features + 4, T.privacy - 20, T.privacy - 2], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Callout />
      <Floaters />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------------------------------- 4. PRIVACY (690-795) */
export const Privacy: React.FC = () => {
  const lf = useCurrentFrame() - T.privacy;
  const { fps } = useVideoConfig();
  const { portrait, u, width, height, safe } = useLayout();
  if (lf < -4 || lf > 112) return null;
  const fade = interpolate(lf, [0, 14, 92, 108], [0, 1, 1, 0], clamp);
  const draw = interpolate(lf, [6, 44], [0, 1], clamp);
  const check = interpolate(lf, [40, 56], [0, 1], clamp);
  const size = u * (portrait ? 0.34 : 0.3);
  const cx = portrait ? width / 2 : width * 0.3, cy = portrait ? height * 0.33 : height * 0.5;
  const t = spring({ frame: lf - 18, fps, config: { damping: 16, stiffness: 100 } });
  const chips = ['History stays on your device', 'Reads Android’s own usage stats', 'CSV goes where you choose'];
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <div style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, filter: `drop-shadow(0 0 ${u * 0.05}px rgba(105,224,195,0.35))` }}>
        <svg width={size} height={size} viewBox="0 0 108 108" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M54 12 L86 25 V52 C86 73 72 88 54 96 C36 88 22 73 22 52 V25 Z" stroke={C.mint} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} fill={`rgba(105,224,195,${0.1 * draw})`} />
          <path d="M39 54 L50 65 L70 42" stroke={C.peach} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - check} />
        </svg>
      </div>
      <div style={{ position: 'absolute', left: portrait ? safe.side : width * 0.5, right: portrait ? safe.side : width * 0.06, top: portrait ? height * 0.5 : height * 0.5, transform: portrait ? undefined : 'translateY(-50%)', textAlign: portrait ? 'center' : 'left' }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, color: C.text, fontSize: u * (portrait ? 0.08 : 0.066), lineHeight: 1.1, opacity: Math.min(1, t * 1.4), transform: `translateY(${(1 - t) * u * 0.04}px)` }}>Private by design</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: u * 0.018, marginTop: u * 0.04, alignItems: portrait ? 'center' : 'flex-start' }}>
          {chips.map((c, i) => {
            const k = spring({ frame: lf - [43, 66, 86][i], fps, config: { damping: 15, stiffness: 120 } });
            return (
              <Glass key={c} style={{ padding: `${u * 0.016}px ${u * 0.034}px`, opacity: Math.min(1, k * 1.4), transform: `translateX(${(1 - k) * u * 0.05}px)`, display: 'flex', alignItems: 'center', gap: u * 0.016 }}>
                <div style={{ width: u * 0.022, height: u * 0.022, borderRadius: 99, background: C.mint }} />
                <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: u * (portrait ? 0.034 : 0.03), color: C.text }}>{c}</span>
              </Glass>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------------------------------ 5. BRAND (795-900) */
export const Brand: React.FC = () => {
  const lf = useCurrentFrame() - T.brand;
  const { fps } = useVideoConfig();
  const { portrait, u, width, height } = useLayout();
  if (lf < -4) return null;
  const fade = interpolate(lf, [0, 14], [0, 1], clamp);
  const draw = interpolate(lf, [4, 40], [0, 1], clamp);
  const isz = u * (portrait ? 0.3 : 0.27);
  const cx = width / 2, cy = height * (portrait ? 0.3 : 0.31);
  const ring = interpolate(lf, [14, 56], [0.6, 1.7], clamp), ringO = interpolate(lf, [14, 24, 56], [0, 0.6, 0], clamp);
  const word = spring({ frame: lf - 12, fps, config: { damping: 16, stiffness: 100 } });
  const tag = interpolate(lf, [30, 46], [0, 1], clamp);
  const btn = spring({ frame: lf - 40, fps, config: { damping: 13, stiffness: 100 } });
  const glow = 0.5 + 0.5 * Math.sin(Math.max(0, lf - 48) / 8);
  const wm = u * (portrait ? 0.088 : 0.075);
  const chips = ['Android 7+', 'Wi-Fi + mobile data', 'English + العربية'];
  return (
    <AbsoluteFill style={{ opacity: fade, alignItems: 'center' }}>
      <div style={{ position: 'absolute', left: cx - isz * 0.6, top: cy - isz * 0.6, width: isz * 1.2, height: isz * 1.2, borderRadius: '50%', border: `${Math.max(2, u * 0.003)}px solid ${C.mint}`, transform: `scale(${ring})`, opacity: ringO }} />
      <div style={{ position: 'absolute', left: cx - isz / 2, top: cy - isz / 2, filter: `drop-shadow(0 0 ${u * 0.05}px rgba(105,224,195,0.4))` }}><TrackerIcon size={isz} progress={draw} /></div>
      <div style={{ position: 'absolute', left: 0, width, top: cy + isz * 0.62, textAlign: 'center' }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, color: C.text, fontSize: wm, lineHeight: 1.05, opacity: Math.min(1, word * 1.4), transform: `translateY(${(1 - word) * wm * 0.35}px)`, filter: `blur(${(1 - word) * 8}px)` }}>Data Usage Tracker</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.peach, fontSize: u * (portrait ? 0.044 : 0.038), marginTop: u * 0.024, opacity: tag, transform: `translateY(${(1 - tag) * 12}px)` }}>Know where every megabyte goes.</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: u * 0.016, marginTop: u * 0.04, flexWrap: 'wrap', padding: `0 ${u * 0.04}px`, opacity: tag }}>
          {chips.map((c) => <Glass key={c} style={{ padding: `${u * 0.012}px ${u * 0.026}px` }}><span style={{ fontFamily: SANS, fontWeight: 600, fontSize: u * 0.026, color: C.sub }}>{c}</span></Glass>)}
        </div>
        <div style={{ marginTop: u * (portrait ? 0.06 : 0.045), display: 'flex', justifyContent: 'center', opacity: Math.min(1, btn * 1.4), transform: `scale(${0.8 + 0.2 * btn})` }}>
          <div style={{ padding: `${u * 0.022}px ${u * 0.07}px`, borderRadius: u * 0.05, background: `linear-gradient(180deg, ${C.mint}, #3fbfa3)`, color: '#05201c', fontFamily: SANS, fontWeight: 800, fontSize: u * 0.036, letterSpacing: u * 0.005, boxShadow: `0 0 ${u * (0.03 + 0.03 * glow)}px rgba(105,224,195,${0.35 + 0.3 * glow}), 0 10px 30px rgba(0,0,0,0.5)` }}>DOWNLOAD FOR ANDROID</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
