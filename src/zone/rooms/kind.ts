// What a kind of the room kit is (kinds.ts), and the line of a district that makes one room of it.
import type { StreetVoiceId } from '../../town/lines';
import type { Look, Taste } from '../../look/things/thing';
import type { Hands } from './hands';
import type { Bulb, Does, Lives, Piece, RGB, RoomCard } from './card';

export interface Line<K extends string = string> {
  kind: K; /** never changes once it is out: the save goes by it */ id: string;
  /** what stands at the top when he comes in */ name: string; /** the one thing that is true of this room and of no other */ only: string;
  door: RoomCard['door']; /** m, as on a card; a storey up (3.3) if nothing is said, so that nobody of the street stands in it */ up?: number; aside?: number; behind?: number; /** m; the kind's own if nothing is said */ size?: RoomCard['size'];
  /** who keeps it, their two sentences, and which of the street's people they look like */ who: string; says: readonly [string, string]; voice?: StreetVoiceId;
  /** the district's own colours: the cloths, and the light */ cloth: RGB; light: RGB; /** a sign of src/look/signs.ts; the kind's own if nothing is said */ sign?: string;
  /** What the seated patient does at a street clinic. */ patient?: Lives['pose'];
  taste?: Taste; finish?: number; mirror?: true; seed?: number;
  /** what lies hidden there, in one sentence, and how many coins (12) */ find: string; coins?: number; /** hours of the day when a guest sits there too */ guests?: readonly [number, number];
  /** which of the kind's things there is for his hands (`games` below). Left out: by the room's name */ game?: string;
  /** things that stand here and in no other room of its kind, in the room's own metres (`mirror` doesn't turn them) */ with?: readonly Piece[];
  shut?: true; /** open at street level: put `...STREET` in the line (open/card-room.ts) */ street?: true;
}
/** what a kind makes of it */
export interface Plan { taste: Taste; finish?: number; sign: string; tall?: true; /** the lamp over its door, if it is not the room's own light */ lamp?: RGB; /** nobody is to find it who doesn't look: no sign, the door only ajar, and a chalk mark on it (front.ts) */ hidden?: true; /** which painted room one sees through its door */ room: number; hum?: RoomCard['hum']; lamps: readonly Bulb[]; pieces: readonly Piece[]; lives: readonly Lives[]; does: readonly Does[] }
/** another thing for his hands, in the place of the plan's own */
export interface Game { what: Hands; word: string; coins?: number; /** the plan has nothing for his hands, or keeps it: this one comes on top, and he stands `at` for it, its foot `on` */ adds?: { at: Does['at']; on: readonly [x: number, y: number, z: number] } }
export interface Kind { /** the first is the plan's own, and only has its name here */ games?: Readonly<Record<string, Game | null>>; size: RoomCard['size']; plan(l: Line, w: number, d: number, h: number, pick: <T>(...of: readonly T[]) => T): Plan }

/** what he says when he is spoken to: his name stands before it */
export const talk = (l: Line, at: Does['at']): Does => ({ id: 'talk', at, word: `Talk to ${l.who}`, says: l.says.map((s) => `${l.who}: ${s}`) });
export const find = (l: Line, at: Does['at'], word: string): Does => ({ id: 'find', at, word, says: [l.find], coins: l.coins ?? 12 });
export const on = (it: string | Look, x: number, z: number, up: number, turn = 0): Piece => ({ it, at: [x, z], up, ...(turn && { turn }) });
export const cool: RGB = [0.72, 0.88, 1];
