// Where the page's loudspeakers are, for whatever sounds at a place of the city: a band, a forge, a river. The page says it once (src/one/sound.ts); a test or a tool
// has none, and there everything keeps still. (They used to ask src/kit/sounds.ts, which nobody has made since the test pages went, and so nobody heard them.)
import type { AudioEngine } from '../audio/engine';

export const PAGE: { audio: (Pick<AudioEngine, 'into' | 'play'> & Partial<Pick<AudioEngine, 'work'>>) | null } = { audio: null };
