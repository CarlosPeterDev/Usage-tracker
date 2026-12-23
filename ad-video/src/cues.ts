// Word-level sync: every on-screen pop is tied to the moment the matching word is spoken (audio/word-timing.json, made by
// scripts/word-timing.py from the voice files; audio/vo-starts.json says where each voice line starts on the film timeline).
import React from 'react';
import timing from '../audio/word-timing.json';
import starts from '../audio/vo-starts.json';
import words from '../audio/cue-words.json';
import { FPS } from './scenes';

export type Lang = 'en' | 'ar';
export const LangCtx = React.createContext<Lang>('en');
export const useLang = () => React.useContext(LangCtx);

type Cue = { line: string; en: number; ar: number; plus?: number };
/** Frame at which the word for this cue is spoken in the given language. */
export const cueFrame = (lang: Lang, key: keyof typeof words): number => {
  const c = words[key] as Cue;
  const w = (timing as any)[lang][c.line].words[c[lang]];
  const t = (starts as any)[c.line] + w[1] + (c.plus ?? 0);
  return Math.round(t * FPS);
};
