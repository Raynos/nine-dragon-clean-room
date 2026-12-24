// The side stories that wait for the main quest. Whoever has one to give stands at his place all the same and says that it isn't time yet, and the quest log lists it under "Later in the story": so nobody
// who goes his own way thinks that there is nothing here for him. What the story is about is said nowhere. (Those that wait for nothing but his level have nobody there yet, and stand on no list.)
import { districtOf, SHEETS } from '../../mmo/hud/city-map';
import type { Quest as Logged } from '../../mmo/state';
import { comes } from '../comes';
import type { Part } from '../open';
import type { Quest } from '../quest';
import type { Quests } from '../quests';
import { Cast } from '../stories/cast';
import { Props } from '../stories/props';
import type { Story } from '../stories/story';
import type { When } from '../when';

const files = import.meta.glob<{ story: Story }>('../../one/stories/*/*.ts');
/** m: so near somebody stands there; s between two looks */ const NEAR = 70, EVERY = 0.5;
/** what of the main quest it waits for (his level is none of it) */
export const waitsFor = (w: When | undefined): readonly When[] => (!w ? [] : 'all' in w ? w.all.flatMap(waitsFor) : 'done' in w || 'on' in w || 'past' in w ? [w] : []);
/** it can't be begun yet, for the main quest hasn't come so far */
export const early = (quests: Quests, q: Quest): boolean => q.kind === 'side' && !quests.open(q) && !quests.on(q.id) && !quests.done(q.id) && !quests.late(q.id) && waitsFor(q.opens).some((w) => !quests.holds(w));
/** he has asked for it already */ const asked = (id: string): string => `asked.${id}`;
/** What the quest log lists: those he has asked for, and those he has the level for */
export const listed = (quests: Quests): readonly Logged[] => quests.book.quests.filter((q) => early(quests, q) && (quests.flag(asked(q.id)) || quests.level() >= q.level)).map((q) => {
  const at = districtOf(q.place), area = at ? SHEETS[at]?.name : undefined; return { id: q.id, name: q.name, kind: 'side', state: 'later', level: q.level, at: null, ...(area ? { area } : {}), lines: [{ text: 'Not yet. Go on with the main quest first' }] };
});

export default {
  id: 'later', beside: 'whole',
  begin(o) {
    const { quests } = o.visit, city = o.place === 'city', cast = new Cast(o.game), props = new Props(o.game), here: { story: Story; quest: Quest; made: 'no' | 'soon' | 'yes'; on: boolean }[] = []; let wait = 0, over = false, said = '';
    void (async () => {
      for (const [path, get] of Object.entries(files)) {
        if (path.split('/').at(-2) !== o.place) continue; const { story } = await comes(get), quest = quests.book.get(story.quest); if (over) return;
        if (story.early && quest && (story.inside === undefined || story.inside === !!o.inside)) here.push({ story, quest, made: 'no', on: false });
      }
    })().catch((e: unknown) => { console.warn('nobody says that it is too early:', e); });
    const makes = async (x: (typeof here)[number]): Promise<void> => { x.made = 'soon'; const { giver, roles } = x.story; await cast.makes(giver, roles[giver]!, (g) => props.makes(g)); if (!over) x.made = 'yes'; };
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return; wait = EVERY; const h = o.game.hero.pos;
        for (const x of here) {
          const { at } = x.story.early!, on = early(quests, x.quest) && Math.hypot(at.x - h.x, (at.y ?? h.y) - h.y, at.z - h.z) < NEAR; if (on && x.made === 'no') void makes(x).catch((e: unknown) => { console.warn(`${x.quest.id}: nobody stands there yet`, e); });
          if (x.made !== 'yes' || on === x.on) continue; x.on = on; if (on) cast.put(x.story.giver, at); else cast.hide(x.story.giver);
        }
        o.offers(here.filter((x) => x.on).map((x) => ({ id: `early-${x.quest.id}`, at: cast.get(x.story.giver).pos, reach: 2.3, word: 'Talk', shut: 'Not while they\'re after you', press: () => { quests.raise(asked(x.quest.id)); o.mmo.note({ type: 'say', text: x.story.early!.says }); o.soon(); } })));
        if (!city) return; const all = listed(quests), is = all.map((q) => q.id).join(); if (is !== said) { said = is; o.mmo.log('later', all); }
      },
      end() { over = true; cast.stop(); props.stop(); if (city) o.mmo.log('later', []); },
    };
  },
} satisfies Part;
