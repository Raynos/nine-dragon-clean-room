// Every setting there is, over the store the game already reads (ui/settings.ts).
import { DEEDS, keyName, rebind, taken, type Deed } from '../../core/keys';
import { change, settings, type Settings } from '../../ui/settings';
import { PHONE } from '../../ui/phone-check';
import type { Page, Row } from '../data';
import { phoneCheck } from './phone-check';

type Level = 'master' | 'speech' | 'sfx' | 'ambience' | 'music' | 'turn' | 'shake';
const slide = (k: Level, name: string, lo = 0, hi = 1): Row => ({ slide: name, lo, hi, step: 0.05, get: () => settings[k], set: (v: number) => change({ [k]: v }) });
const flag = (k: 'invert' | 'mini' | 'left' | 'fps', name: string, off = 'Off', on = 'On'): Row => ({ pick: name, of: [['false', off], ['true', on]], get: () => String(settings[k]), set: (v: string) => change({ [k]: v === 'true' }) });

export const settingsPage = (): Page => ({
  id: 'settings', title: 'Settings', han: '設定',
  rows: () => [
    { head: 'Sound' },
    slide('master', 'Everything'), slide('speech', 'Voices'), slide('music', 'Music'), slide('sfx', 'Fights and steps'), slide('ambience', 'Streets and rain'),
    { head: 'Words' },
    { pick: 'Captions', of: [['off', 'Off'], ['on', 'On'], ['large', 'Large']], get: () => settings.captions, set: (v: string) => change({ captions: v as Settings['captions'] }) },
    { text: 'Talk you tap through is always written. Large makes it larger too.', quiet: true },
    { head: 'Camera' },
    slide('turn', 'Speed', 0.4, 2), slide('shake', 'Shake'), flag('invert', 'Up looks down'),
    { head: 'Screen' },
    flag('mini', 'Small map'), flag('fps', 'FPS counter'), flag('left', 'Touch buttons', 'On the right', 'On the left'),
    { pick: 'Picture', note: 'From the next start', of: [['auto', 'By device'], ['phone', 'Lighter'], ['desktop', 'Fuller']], get: () => settings.picture, set: (v: string) => change({ picture: v as Settings['picture'] }) },
    ...(PHONE.visits ? [{ go: 'Phone check', note: 'How the game runs on this phone', open: phoneCheck } satisfies Row] : []),
    { head: 'Keyboard' },
    { go: 'Change the keys', open: keysPage },
    { act: 'Set everything back', hold: 1, do: () => change('usual') },
  ],
});

export const keysPage = (): Page => ({
  id: 'keys', title: 'Keys',
  rows: () => [
    { text: 'The mouse looks, strikes and aims. Arrows walk too. Escape pauses.', quiet: true },
    ...(Object.keys(DEEDS) as Deed[]).map((d): Row => ({
      key: DEEDS[d][0], get: () => keyName(settings.keys[d]),
      set: (code: string) => {
        if (taken(code)) return `${DEEDS[d][0]} stays on ${keyName(settings.keys[d])}. That key has work of its own.`;
        const keys = { ...settings.keys }, was = rebind(keys, d, code);
        change({ keys });
        return was ? `${DEEDS[was][0]} is on ${keyName(keys[was])} now.` : '';
      },
    })),
  ],
});
