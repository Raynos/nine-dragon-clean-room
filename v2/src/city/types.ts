/**
 * The shape of the city plan. Pure data types: no three.js, no Rapier.
 *
 * Axes, in metres: x runs west to east (-250 to 250), z runs north to south
 * (-250 to 250, so NORTH IS -Z), y is height (0 to 500). A plan-view point is
 * [x, z]; a point in space is [x, y, z].
 */

export type Vec2 = readonly [x: number, z: number];
export type Vec3 = readonly [x: number, y: number, z: number];

export type StratumId =
  | 'floor' | 'metro' | 'old-streets' | 'maze' | 'roads' | 'roofs' | 'heights';

export interface Stratum {
  readonly id: StratumId;
  readonly name: string;
  readonly y0: number;
  readonly y1: number;
  /** True for the two strata of the Undercity. */
  readonly undercity: boolean;
}

export type DistrictId =
  | 'spire-foot' | 'cloud-terrace' | 'the-balance'
  | 'kite-village' | 'tea-terraces' | 'water-tower-village'
  | 'dragon-gate-square' | 'through-tower-station' | 'west-market' | 'eighteen-steps'
  | 'pear-garden' | 'taiping-ward' | 'dragon-vein' | 'hanging-wall'
  | 'sparrow-town' | 'temple-street' | 'coffin-row' | 'black-lotus'
  | 'ghost-station' | 'furnace-ward' | 'pump-cathedral'
  | 'throats-foot' | 'pile-forest' | 'fort-ward';

/** An upright prism: a simple polygon in plan between two heights. */
export interface Prism {
  readonly poly: readonly Vec2[];
  readonly y0: number;
  readonly y1: number;
}

/** A walkable centreline in space. Vertices are shared where streets meet. */
export interface Street {
  readonly id: string;
  readonly name: string;
  readonly district: DistrictId;
  /** Full width in metres, 3 to 12. */
  readonly width: number;
  readonly path: readonly Vec3[];
  /** Open height over the paving, metres: city/open.ts. */
  readonly open: number;
  /** Wall to wall above the shop fronts, metres. */
  readonly gap: number;
  /** A back lane: it may leave its District's volumes and run through the blank Mass. */
  readonly back?: boolean;
  /** Crosses a Well on a deck of its own. */
  readonly bridge?: boolean;
  /** Under a roof of its own: no view of the sky or the Spire. */
  readonly covered?: boolean;
}

/** A public place: a level polygon that streets open onto. */
export interface Place {
  readonly id: string;
  readonly name: string;
  readonly district: DistrictId;
  readonly poly: readonly Vec2[];
  readonly y: number;
  /** Open height above the paving, metres. */
  readonly clear: number;
  /** A court off a back lane. */
  readonly back?: boolean;
  /** Hangs over, or is the foot of, this Well. */
  readonly well?: WellId;
}

/** A solid thing to steer by: stacked prisms, plus the point that must be seen. */
export interface Landmark {
  readonly id: string;
  readonly name: string;
  readonly zh?: string;
  readonly body: readonly Prism[];
  readonly beacon: Vec3;
}

export type Route = 'descent' | 'climb' | 'both';

export interface District {
  readonly id: DistrictId;
  /** Number in docs/v2/DISTRICTS.md. */
  readonly n: number;
  readonly name: string;
  readonly zh: string;
  readonly stratum: StratumId;
  /** The height range DISTRICTS.md gives it. `volumes` may stretch past it. */
  readonly heights: readonly [number, number];
  readonly levels: readonly [number, number];
  readonly route: Route;
  /** 1 is the square and the way down, 2 is the fall. */
  readonly slice?: 1 | 2;
  readonly volumes: readonly Prism[];
  readonly streets: readonly Street[];
  readonly places: readonly Place[];
  readonly landmark: Landmark;
  /** The District's vertical machine and where it stands. */
  readonly machine: { readonly name: string; readonly at: Vec3 };
  /** The lowest Level is met at `levelFrom`, the highest at `levelTo`. */
  readonly levelFrom: Vec3;
  readonly levelTo: Vec3;
}

export type WellId =
  | 'throat' | 'engine-well' | 'coffin-well' | 'lotus-cut' | 'carp-canyon'
  | 'tank-well' | 'crane-well' | 'lantern-well' | 'vein-well' | 'rain-well';

/** One cut through a Well. Every section of a Well has the same vertex count. */
export interface WellSection {
  readonly y: number;
  readonly poly: readonly Vec2[];
}

/** A vertical cut through the Mass. Its foot is paved floor, not a pit. */
export interface Well {
  readonly id: WellId;
  readonly name: string;
  readonly zh: string;
  /** Lowest first. Between sections, matching vertices are joined by lines. */
  readonly sections: readonly WellSection[];
  /** The Spire can be seen from it; if not, its own landmark is the guide. */
  readonly spire: boolean;
  readonly landmark: { readonly name: string; readonly at: Vec3 };
  /** What lifts a glide here, if anything does. */
  readonly updraft?: string;
}

/** An opening in the Mass over some streets, up to the open sky: city/skies.ts. */
export interface Sky {
  readonly id: string;
  readonly name: string;
  /** What the piece of sky looks like from below: you know where you are by it. */
  readonly shape: string;
  readonly sections: readonly WellSection[];
  /** The Spire may show in it. */
  readonly spire: boolean;
}
/** An opening in the city's outer face: sky sideways. A box by two corners. */
export interface Face {
  readonly id: string;
  readonly name: string;
  readonly on: string;
  readonly from: Vec3;
  readonly to: Vec3;
}

/**
 * The parts of the story and the weather that open and close Links.
 * See docs/v2/DISTRICTS.md, "The Throat opens with the story".
 */
export interface CityState {
  /** The Throat's nets are cut (level 7). Also opens Exit C and the hatch. */
  readonly netsCut: boolean;
  /** The vent fans at Throat's Foot turn: the Throat's breath blows. */
  readonly fansOn: boolean;
  /** The Old Fort is cleared: its main gate stands open. */
  readonly fortCleared: boolean;
  /** The Lantern Well's updraft blows (out while the fire happening runs). */
  readonly lanternUpdraft: boolean;
  /** The Crane Well is calm enough to glide and to run gondolas. */
  readonly craneGlide: boolean;
  /**
   * The Throat Lift runs. It breaks when the Old Fort is cleared, and the fans
   * stop with it, until the hero has walked up to Dragon Gate Square once.
   */
  readonly liftRuns: boolean;
  /** Chau has the lamp: the 9:40 runs, for good. */
  readonly trainRuns: boolean;
}
export type Condition = keyof CityState;

export type LinkKind =
  | 'stairs' | 'ramp' | 'ladder' | 'hooks' | 'updraft'
  | 'lift' | 'bridge' | 'cable-car' | 'train' | 'drop';

export interface LinkEnd {
  readonly district: DistrictId;
  /** Id of the Street or Place the end stands on. */
  readonly on: string;
  readonly at: Vec3;
}

/** A way between two streets, usually of two Districts. `a` is the lower end. */
export interface Link {
  readonly id: string;
  readonly name: string;
  readonly kind: LinkKind;
  readonly a: LinkEnd;
  readonly b: LinkEnd;
  /** From a to b, both ends included. */
  readonly path: readonly Vec3[];
  /** Indices of path points with a ledge to rest on (ladders, hooks). */
  readonly rests: readonly number[];
  /** 'both', or one way: 'up' is a to b, 'down' is b to a. */
  readonly way: 'both' | 'up' | 'down';
  readonly width: number;
  /** Every condition must hold for the Link to be open. */
  readonly needs: readonly Condition[];
  /** A marked edge: the far side is much higher-level ground. */
  readonly marked: boolean;
  readonly well?: WellId;
}

/** One row of DISTRICTS.md section 2: how two neighbouring strata join here. */
export interface Connection {
  readonly lower: DistrictId;
  readonly upper: DistrictId;
  /** Each route is a chain of Link ids, walked in order from the lower end. */
  readonly up: readonly (readonly string[])[];
  /** The same, walked in order from the upper end. */
  readonly down: readonly (readonly string[])[];
}

export interface Station {
  readonly id: string;
  readonly name: string;
  readonly line: 'throat-lift' | 'monorail' | 'cable-car' | 'the-940';
  readonly district: DistrictId;
  /** Where the cage or train stops. */
  readonly at: Vec3;
  /** Where its door opens, on street or place `on`. */
  readonly door: Vec3;
  readonly on: string;
}

/** A ride. Rides never count towards the no-traps rule. */
export interface RideLine {
  readonly id: Station['line'];
  readonly name: string;
  readonly path: readonly Vec3[];
  readonly loop: boolean;
  /** Of its bends, metres. */
  readonly radius?: number;
  readonly needs: readonly Condition[];
  readonly stations: readonly Station[];
}

export interface Gate {
  readonly id: 'north' | 'east' | 'south' | 'west';
  readonly district: DistrictId;
  readonly street: string;
  readonly at: Vec3;
  readonly width: number;
}

export interface Net {
  readonly id: string;
  readonly y: number;
  readonly poly: readonly Vec2[];
  /** Street point beside the net where the hero climbs out. */
  readonly exit: LinkEnd;
}

export interface Dungeon {
  readonly id: 'old-fort' | 'golden-carp-house' | 'the-spire';
  readonly name: string;
  readonly district: DistrictId;
  readonly level: number;
  readonly body: readonly Prism[];
  readonly entrance: LinkEnd;
  readonly exit: LinkEnd;
}

/** Space where the kit must carry grapple anchors (signs, masts, balconies). */
export interface AnchorVolume {
  readonly id: string;
  readonly district: DistrictId;
  readonly centre: Vec3;
  readonly radius: number;
  /** The Link or chase leg that needs the hook. */
  readonly serves: string;
}

/**
 * A slot the Mass keeps clear so a street can see a landmark, nearly always the
 * Spire's tip: every point within `half` metres of the triangle from segment
 * a-b (eye height) to the target.
 */
export interface ViewCut {
  readonly id: string;
  readonly from: string;
  readonly a: Vec3;
  readonly b: Vec3;
  readonly target: Vec3;
  readonly half: number;
}

/** A hole knocked through the Mass from a canyon to another street, so each shows the other. */
export interface Overlook {
  readonly from: string;
  readonly to: string;
  /** Eye on the canyon's paving, and just over the other street's. */
  readonly a: Vec3;
  readonly b: Vec3;
  readonly half: number;
}

export interface Fall {
  readonly id: string;
  readonly well: WellId;
  readonly when: Partial<CityState>;
  /** Where the fall starts. It runs straight down, pushed in by the walls. */
  readonly from: Vec3;
  readonly lands: LinkEnd;
  /** Links, or street ids, that lead up from the landing. */
  readonly waysUp: readonly string[];
}

export interface ChaseLeg {
  readonly id: string;
  readonly name: string;
  readonly path: readonly Vec3[];
  /** Path points that are hooks, switches or cut points: lit white jade. */
  readonly jade: readonly number[];
  readonly uses: 'sprint' | 'hooks' | 'street';
}

export interface CityPlan {
  readonly size: 500;
  readonly strata: readonly Stratum[];
  readonly districts: readonly District[];
  readonly wells: readonly Well[];
  readonly skies: readonly Sky[];
  readonly faces: readonly Face[];
  readonly links: readonly Link[];
  readonly connections: readonly Connection[];
  readonly rides: readonly RideLine[];
  readonly gates: readonly Gate[];
  readonly nets: readonly Net[];
  readonly dungeons: readonly Dungeon[];
  readonly anchors: readonly AnchorVolume[];
  readonly viewCuts: readonly ViewCut[];
  readonly overlooks: readonly Overlook[];
  readonly falls: readonly Fall[];
  readonly chase: readonly ChaseLeg[];
  /** The Spire's beacon. */
  readonly spireTip: Vec3;
  /** Roof height of filler Mass: 10 x 10 cells of 50 m, row 0 is the north. */
  readonly skyline: readonly (readonly number[])[];
}
