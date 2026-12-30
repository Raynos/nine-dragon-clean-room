// Every setting there is, over the store the game already reads (ui/settings.ts).
import { DEEDS, keyName, rebind, taken, type Deed } from '../../core/keys';
import { change, settings, type Settings } from '../../ui/settings';
import { PHONE } from '../../ui/phone-check';
import type { Page, Row } from '../data';
import { phoneCheck } from './phone-check';

type Level = 'master' | 'speech' | 'sfx' | 'ambience' | 'music' | 'turn' | 'shake' | 'vibration';
const slide = (k: Level, name: string, lo = 0, hi = 1): Row => ({ slide: name, lo, hi, step: 0.05, get: () => settings[k], set: (v: number) => change({ [k]: v }) });
const flag = (k: 'invert' | 'mini' | 'left' | 'meters' | 'fps', name: string, off = 'Off', on = 'On'): Row => ({ pick: name, of: [['false', off], ['true', on]], get: () => String(settings[k]), set: (v: string) => change({ [k]: v === 'true' }) });

export const settingsPage = (arc = false): Page => ({
  id: 'settings', title: 'Settings', han: '設定',
  rows: () => [
    { head: 'Sound' },
    slide('master', 'Everything'), slide('speech', 'Voices'), slide('music', 'Music'), slide('sfx', 'Fights and steps'), slide('ambience', 'Streets and rain'),
    { head: 'Words' },
    { pick: 'Captions', of: [['off', 'Off'], ['on', 'On'], ['large', 'Large']], get: () => settings.captions, set: (v: string) => change({ captions: v as Settings['captions'] }) },
    { text: 'Talk you tap through is always written. Large makes it larger too.', quiet: true },
    { head: 'Camera and controls' },
    slide('turn', 'Speed', 0.4, 2), slide('shake', 'Shake'), flag('invert', 'Up looks down'), slide('vibration', 'Vibration'),
    { text: `Press ${keyName(settings.keys.view)}, click the right stick or double-tap the view to switch between first person and third person while walking or gliding.`, quiet: true },
    { head: 'Screen' },
    flag('mini', 'Small map'), flag('meters', 'Health and breath', 'When needed', 'Always'),
    flag('fps', 'FPS counter'), flag('left', 'Touch buttons', 'On the right', 'On the left'),
    { pick: 'Picture', note: 'From the next start', of: [['auto', 'By device'], ['phone', 'Lighter'], ['desktop', 'Fuller']], get: () => settings.picture, set: (v: string) => change({ picture: v as Settings['picture'] }) },
    ...(PHONE.visits ? [{ go: 'Phone check', note: 'How the game runs on this phone', open: phoneCheck } satisfies Row] : []),
    { head: 'Keyboard' },
    { go: 'Change the keys', open: () => keysPage(arc) },
    { act: 'Set everything back', hold: 1, do: () => change('usual') },
  ],
});

/** A retired binding still has a place in a saved key map. It may also be
 * swapped with a live one, without putting the retired name back on screen. */
function keyLabel(d: Deed, arc: boolean): string | null {
  switch (d) {
    case 'fly': return new URLSearchParams(globalThis.location?.search).get('dev') === '1' ? DEEDS[d][0] : null;
    case 'nextRanged': return null;
    case 'holster': return arc ? 'Draw or stow Arc' : null;
    case 'reload': return arc ? 'Reload Arc' : null;
    case 'attack': return arc ? 'Strike or fire' : 'Strike';
    case 'aim': return arc ? 'Heavy strike or toggle sights' : 'Heavy strike';
    default: return DEEDS[d][0];
  }
}

export const keysPage = (arc = false): Page => ({
  id: 'keys', title: 'Keys',
  rows: () => [
    { text: 'Move the mouse to look. Left click strikes, right click strikes hard. Arrows walk too. Hold Tab to see your keys and meters. Escape pauses.', quiet: true },
    ...(arc ? [{ text: 'With Arc drawn, right click toggles sights. Tap left to fire, or hold to charge and release. Stow to cancel.', quiet: true }] : []),
    ...(Object.keys(DEEDS) as Deed[]).flatMap((d): Row[] => {
      const key = keyLabel(d, arc);
      if (!key) return [];
      return [{
        key, get: () => keyName(settings.keys[d]),
        set: (code: string) => {
          if (taken(code)) return `${key} stays on ${keyName(settings.keys[d])}. That key has work of its own.`;
          const keys = { ...settings.keys }, was = rebind(keys, d, code), previous = was && keyLabel(was, arc);
          change({ keys });
          return previous && was ? `${previous} is on ${keyName(keys[was])} now.` : '';
        },
      }];
    }),
  ],
});
