// The next mission begins from the city: at the door it names itself, else where the place says so, with a mark on the map.
import type { Part } from '../open';

export default {
  id: 'missions',
  begin(o) {
    const { quests } = o.visit, next = o.missions.map((id) => quests.book.get(id)!).find((q) => !quests.done(q.id)); if (!next) return;
    // (a door in another place: from here he goes there, once that place is open. One this place doesn't know: as if it had named none)
    const door = o.zones?.[next.id]?.begins; /* (its door stands in the city: the city's own part has it, not the district's beside it) */ if (o.inside && door?.place === 'city') return; const own = door?.place === o.place ? (o.ground.spots?.[door.at] ?? o.game.marks[door.at])?.at : undefined, at = own ?? o.ground.missions; if (!at) return; const away = door && door.place !== o.place && o.places?.includes(door.place) ? door : null;
    o.marks([{ id: 'mission', kind: 'goal', at, name: next.name, level: next.level, rim: true }]); o.offers([{ id: 'mission', at, /* (not in the middle of a side story: its mark stays) */ waits: 6, shut: 'Not while they\'re after you', word: away ? `Go to: ${next.name}` : quests.on(next.id) ? `Go on: ${next.name}` : own ? door!.word : `Begin: ${next.name}`, press: () => { if (away) o.goes(away.place, away.at); else o.mission(next.id); } }]);
  },
} satisfies Part;
