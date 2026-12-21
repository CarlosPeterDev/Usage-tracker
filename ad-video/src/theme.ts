// Colours come straight from the app: lib/main.dart (seed #007F77, dark surfaces) and the launcher icon (android_overlay/res/drawable/tracker_icon.xml).
export const C = {
  bg0: '#050d0d',
  bg1: '#0b1a1b',
  bg2: '#102f33', // icon background
  mint: '#69e0c3', // icon arc + bars
  mintDeep: '#007f77',
  peach: '#ffc584', // icon dot
  red: '#ff6a57',
  text: '#eafaf6',
  sub: '#9fc4bd',
  glass: 'rgba(16,47,51,0.62)',
  glassEdge: 'rgba(105,224,195,0.28)',
} as const;

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
export const easeOut = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
/** Deterministic pseudo random in [0,1) from an integer seed (no Math.random: every frame must be reproducible). */
export const rnd = (seed: number) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
