// A little wash on the downhill side. Two drops leave the lower edge
// as the sheet clears the bath. They follow the player's actual lift.
import type { AudioEngine } from '../../audio/engine';
import { call } from '../../sound/calls';

export function rinse(audio: AudioEngine | undefined, pan: number, strength: number, lift = false): void {
  const bus = audio?.into('sfx');
  if (!bus) return;
  const {ctx,to} = bus, side = ctx.createStereoPanner(), now = ctx.currentTime + .008;
  side.pan.value = pan;
  side.connect(to);
  let until = call(ctx,side,'bath-wash',now,.043 * strength);
  if (lift) {
    call(ctx,side,'bath-drop',now+.162,.024);
    until = call(ctx,side,'bath-drop',now+.265,.014);
  }
  setTimeout(() => side.disconnect(), (until - ctx.currentTime + .1)*1000);
}
