// The Four Towers' ballroom and the servants' lane behind it, all our own (tools/look/catalogue/ballroom.py).
//
//   const props = await openBallroom(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'grand-piano', { dirt: 0 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. In the ballroom give each `dirt: 0`, or grime lies on the lacquer; the lane may keep its dirt.
// - The band: `grand-piano` (1.47 wide, 1.97 deep, keys to +z at .74 m) with its `piano-bench`, `double-bass` and `sax-stand` on their stands,
//   `band-stand` (.8 wide, 1 m high: the painted front to +z, he who plays sits at -z), `drum-kit` (1.3 m).
// - Light: `chandelier` hangs from its origin, 1.56 m across, 1.6 m high; `glass-sconce` on a wall. They glow, but give no light.
// - The guests: `gilt-chair` (seat .47 m), `ice-bucket` on its stand, `glass-tower` and `bar-tray` to stand on a table or the bar, `rope-posts` (1.6 m from
//   post to post), `cloak-rail` (1.8 m), `palm-pot`, `ash-stand`, `lacquer-screen` (1.9 m).
// - The lane, nothing deeper than .5 m: `linen-trolley`, `bottle-crates`; on the wall `plate-rack` and `bell-board`.
import { opener, type PropFacts } from './catalogue';
import binUrl from './ballroom.bin?url';
import list from './ballroom.json';
import pageUrl from './ballroom.ktx2?url';

export type BallroomName = keyof typeof list.props;
export const BALLROOM = list.props as unknown as Readonly<Record<BallroomName, PropFacts>>;
export const openBallroom = opener(BALLROOM, binUrl, pageUrl);
