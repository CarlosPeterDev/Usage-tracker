// Bundled open-licence fonts (SIL OFL 1.1, @fontsource, copied to public/fonts by scripts/prepare-assets.mjs).
import { continueRender, delayRender, staticFile } from 'remotion';

export const DISPLAY = '"Space Grotesk", Inter, "Segoe UI", sans-serif';
export const SANS = 'Inter, "Noto Sans Arabic", "Segoe UI", Roboto, Arial, sans-serif';
export const ARABIC = '"Noto Sans Arabic", Inter, sans-serif';

const FACES: [string, string, string][] = [
  ['Space Grotesk', '500', 'space-grotesk-latin-500-normal.woff2'],
  ['Space Grotesk', '700', 'space-grotesk-latin-700-normal.woff2'],
  ['Inter', '400', 'inter-latin-400-normal.woff2'],
  ['Inter', '500', 'inter-latin-500-normal.woff2'],
  ['Inter', '600', 'inter-latin-600-normal.woff2'],
  ['Inter', '700', 'inter-latin-700-normal.woff2'],
  ['Inter', '800', 'inter-latin-800-normal.woff2'],
  ['Noto Sans Arabic', '600', 'noto-sans-arabic-arabic-600-normal.woff2'],
  ['Noto Sans Arabic', '700', 'noto-sans-arabic-arabic-700-normal.woff2'],
];

let started = false;
if (typeof document !== 'undefined' && !started) {
  started = true;
  const handle = delayRender('loading fonts', { timeoutInMilliseconds: 60000 });
  Promise.all(
    FACES.map(async ([family, weight, file]) => {
      const face = new FontFace(family, `url(${staticFile('fonts/' + file)}) format('woff2')`, { weight });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => { console.error('font load failed', e); continueRender(handle); });
}
