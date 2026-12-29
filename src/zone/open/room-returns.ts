// Paid once at the activity. The ledge is a view of that existing receipt
// and does not keep another copy, save anything or take an input.
import type { Part } from '../open';
import { stands } from '../city/now';
import rooms from '../parts/rooms';
import { Props } from '../stories/props';
import type { Address } from '../rooms/street/actions';
import { parcel } from '../rooms/street/returns';

export default {
  id: 'room-returns', beside: true,
  begin(o) {
    const shelves = o.ground.inside?.flatMap((q: Address) => q.delivered ? [q.delivered] : []);
    if (!shelves?.length) return;
    const saved = o.visit.file.hero.get(rooms);
    let props: Props | undefined, n = -1, paid = new Set<string>();
    const made = new Map<string, ReturnType<Props['add']>>();
    function show(): void {
      if (n !== saved.took.length) { n = saved.took.length; paid = new Set(saved.took); }
      const ready = stands(o.place);
      for (const { at, key, item, yaw } of shelves!) {
        const seen = ready && paid.has(key) && o.near(at, 18);
        let group = made.get(key);
        if (seen && !group) {
          props ??= new Props(o.game);
          group = props.add(s => parcel(s, item), at, yaw);
          group.name = key;
          made.set(key, group);
        }
        if (group) group.visible = seen;
      }
    }
    show();
    return { draw: show, early: show, end() { props?.stop(); made.clear(); } };
  },
} satisfies Part;
