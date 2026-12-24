// What the kit's rooms sound like: whatever a part asks for goes to the page's own sound (src/sound/page.ts). His steps and his breath are not here: src/audio/his-sounds.ts.
// `Sounds.now` is null where nobody has a page, in a test or a tool: the part plays on without it. While the audio still sleeps, and for a name it does not know, the engine
// says nothing by itself. tests/kit/heard.test.ts lets every part ask once, and is red when one of them gets nothing: for a day in December all of them were silent.
import type { SfxId } from '../audio/types';
import type { Vec } from '../core/hook';
import { PAGE } from '../sound/page';

type Audio = NonNullable<typeof PAGE.audio>;
export class Sounds {
  private static last: Sounds | null = null;
  static get now(): Sounds | null { const { audio } = PAGE; if (!audio) return null; return Sounds.last?.audio === audio ? Sounds.last : (Sounds.last = new Sounds(audio)); }
  private constructor(readonly audio: Audio) {}
  play(id: SfxId, o: { volume?: number; pitch?: number; pos?: Vec } = {}): void { this.audio.play(id, o); }
}
