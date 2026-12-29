// The open city owns arrival and retirement, including a district whose
// door is in the next street. Do not load the whole city's sites on boot.
import { comes } from '../comes';
import type { Part } from '../open';
import type { WorkPoint } from '../rooms/street/work';
import { invite } from '../sparring/invite';

const sites = import.meta.glob<{ work?: readonly WorkPoint[] }>('../../districts/*/site.ts');
const streets = new Map(Object.entries(sites).map(([file, read]) => [file.split('/').at(-2)!, read]));

export default {
  id: 'sparring', places: [...streets.keys()], beside: true,
  async begin(o) {
    const read = streets.get(o.place);
    if (!read) return;
    const { work } = await comes(read);
    const floors = work?.filter(q => q.purpose === 'fight');
    if (floors?.length) return invite(o, floors);
  },
} satisfies Part;
