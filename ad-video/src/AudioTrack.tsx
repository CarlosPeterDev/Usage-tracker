// One pre-mixed soundtrack per language (scripts/mix-audio.mjs): voice-over, ducked music and sound effects on the 30 s timeline.
import React from 'react';
import { Audio, staticFile } from 'remotion';

export const AudioTrack: React.FC<{ lang: 'en' | 'ar' }> = ({ lang }) => <Audio src={staticFile(`audio/soundtrack-${lang}.wav`)} volume={1} />;
