// What a side story needs beside its words (story/quests, story/talks, story/lines) to be played in a free place: who stands where, what lies
// about, and what is done with his hands where a talk is not enough. One file for each in the folder of its place, found by run.ts.
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import type { Offer, Zone } from '../open';
import type { Quest } from '../quest';
import type { Cast, Spot } from './cast';
import type { Props } from './props';
import type { Corner } from './way';

/** somebody of the story, by his name in story/people.json */
export interface Role extends GangRole { /** his finished head (src/faces/heads), once there is one of his own */ face?: string }
/** one step that is more than a talk. Whatever it leaves out does not happen */
export interface Act { tick?(dt: number): void; /** once a picture, when all bodies stand */ draw?(dt: number): void; offers?(): readonly Offer[]; /** where he has to go now, for the map and the tracker. `sees`: it is before his eyes, and the way there (`ways`) is behind him */ to?(): (Vec & { readonly sees?: true }) | null; /** What the tracker says now in place of the step's own words: a plain way to go, where those speak of what comes only later. Null: the step's words */ says?(): string | null; /** counted in the tracker */ count?(): { have: number; of: number } | null; end?(): void }
export interface Tools {
  readonly o: Zone; readonly quest: Quest; readonly cast: Cast; readonly props: Props;
  /** he takes it on, where no talk does it */ begins(): void;
  /** this step is over: the story goes on */ done(): void;
  /** that talk of the story now, seen from beside the two; `at`: where he stands meanwhile */ talks(id: string, then?: () => void): boolean;
  /** a scene of story/lines whose lines may be said now, over the play; and what has just happened in it. Null: none */ scene(id: string | null): void; cue(name: string): void;
  /** nothing of it is left to say */ readonly quiet: boolean;
}
export interface Story {
  /** nobody has played it through on the page yet: only whoever says `?stories=all` in the address meets it. (A mission's needs none: it opens with its place in INSIDE, pages/one/missions.ts) */ untried?: true;
  quest: string;
  /** a second line under a step's words: where it is, or why */ whys?: Readonly<Record<string, string>>;
  /** whoever has it to give: a name in `roles` */ giver: string;
  roles: Readonly<Record<string, Role>>;
  /** It waits for the main quest: so long whoever has it to give stands here, and says this when he is asked (open/later.ts). Plain words that give nothing away. Left out: he can't stand there yet */ early?: { readonly at: Spot; readonly says: string };
  /** Where it begins, for the way there that the quest log shows (open/later.ts), if that is none of the places below */ starts?: Vec;
  /** the places the goals speak of */ places: Readonly<Record<string, Vec>>;
  /** those of them that only a beat ends: they lie in the air, so that nobody is done with the step by strolling past. While a beat names no goal of its own the arrow shows nothing, never such a point over his head */ told?: readonly string[];
  /** by talk or step: where he stands while they speak, and the way he faces */ stands?: Readonly<Record<string, { at: Vec; facing: number }>>;
  /** these talks begin by themselves when the step before them has just been done, with him there */ follows?: readonly string[];
  /** by step (or `giver`): the corners on the way there, each in sight of the last, where the mark itself would lead through a wall. It stands at the next one, and the last is in sight of the thing itself. `hook: 'Hook'` on a corner: from there it goes up by the hook */ ways?: Readonly<Record<string, readonly Corner[]>>;
  /** things made as the place opens */ begin?(t: Tools): void | Promise<void>;
  /** Who and what is there now: called when a step begins and when the place opens. `step`: null before it is taken and when it is over */
  sets(t: Tools, step: string | null): void;
  /** What there is to see and to press while it waits for him, if it does not begin with a talk: `begins` of the tools is what starts it */ before?(t: Tools): Act;
  /** by step */ acts?: Readonly<Record<string, (t: Tools) => Act>>;
  /** Camps of the district (Ground.camps) that stay away as long as it runs, for they stand on its ground. Whoever is there already goes once he looks away */ rests?: readonly string[];
  /** how near his own lens stands while he walks and fights in a room of this story (Running.shot of the open zone); nothing: as everywhere */ shot?(t: Tools): { readonly boom?: number; readonly rise?: number } | undefined;
  /** Two places may have the same name: a district of the big city, and a place of its own with numbers round zero. True: this story is at home in the city only; false: in the other one only */ inside?: boolean;
  /** Not the story itself, only what it has left in another district, as long as this holds: nobody is met here for it, and no mark, log or word of the street comes from here */ traces?(o: Zone): boolean;
  /** A story whose way leads into another district has a file more, in `city/`, for the steps down there: each file tells its own (`null`: nobody has taken it yet, or, with `over`, it is over: it may end in another district than it began in), and is silent about the rest. Left out: all of them */ tells?(step: string | null, over?: boolean): boolean;
  /** not to be begun while one of these is running: both need the same ground */ apart?: readonly string[]; /** what the quest log says of it meanwhile */ kept?: string;
  /** it is over, and he is there: what they say and do now */ after?(t: Tools, /** it ended a moment ago */ fresh: boolean): Act;
  /** what one may press there whatever the step is: a paper to read. Not while somebody speaks */ beside?(t: Tools): readonly Offer[];
  /** how it hurts nobody to leave: what it changed in the place is put back */ end?(t: Tools): void;
}
