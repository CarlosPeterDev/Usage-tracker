// Timeline of the film (30 fps, 34 s). Every scene boundary lives here so picture, text and sound stay in sync.
//   Hook       0 - 105   a data plan draining: "WHERE DID YOUR DATA GO?"
//   Reveal   105 - 240   the app icon draws itself, the real app rises on a 3D phone
//   Features 240 - 810   five callouts over real emulator screenshots
//   Privacy  810 - 915   the history stays on the device
//   Brand    915 - 1020   icon, name, tagline, download
export const FPS = 30;
export const T = { hook: 0, reveal: 105, features: 240, privacy: 810, brand: 915, end: 1020 } as const;
export const TOTAL_FRAMES = T.end;

/** Real screenshots captured by scripts/capture-screenshots.sh. Only features that exist in the app are advertised (README, lib/). */
export const FEATURES = [
  { a: 240, b: 330, n: '01', title: 'Today at a glance', sub: 'Wi-Fi and mobile data, side by side' },
  { a: 330, b: 420, n: '02', title: 'Day, week, month', sub: 'Tap any bar to open that day' },
  { a: 420, b: 510, n: '03', title: 'Every app, ranked', sub: 'Names, icons and usage per network' },
  { a: 510, b: 720, n: '04', title: 'Reports and plan alerts', sub: 'Compare weeks, export CSV, alerts at 50 · 80 · 100%' },
  { a: 720, b: 810, n: '05', title: 'Your look, your language', sub: 'Light or dark, English or العربية, plus home screen widgets' },
] as const;

// Screen changes follow the spoken words (English timing; Arabic lines are within ~0.3 s of it).
export const SCREENS: { name: string; a: number; b: number }[] = [
  { name: '01-dashboard', a: 0, b: 330 },
  { name: '02-wifi-details', a: 330, b: 356 },   // "Day, week..."
  { name: '04-wifi-monthly', a: 356, b: 420 },   // "...month. Just tap any bar"
  { name: '03-wifi-apps', a: 420, b: 510 },      // "Every app, ranked"
  { name: '07-reports', a: 510, b: 562 },        // "Reports, CSV export"
  { name: '08-plan-editor', a: 562, b: 660 },    // "...and plan alerts. Set data alerts at 50, 80 or 100 percent"
  { name: '08-plan', a: 660, b: 720 },           // "...and the app warns you before your plan runs out"
  { name: '11-dashboard-dark', a: 720, b: 752 }, // "Light or dark."
  { name: '13-dashboard-arabic', a: 752, b: 772 }, // "English or Arabic."
  { name: '14-home-widgets', a: 772, b: 9999 },  // "Widgets on your home screen"
];
