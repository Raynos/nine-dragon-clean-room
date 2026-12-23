// Things for Station Road and the platform, out of the art catalogue: the railing at the drop, stairs, a platform roof, boards with the station's
// name, a waiting place, a drinks cabinet, freight, the platform's edge and a piece of track.
//
//   const props = await openStationRoad(), g = new Green();
//   g.at([7, 0, 12], -90, () => props.put(g, 'railing'));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin. `waiting-place` goes on a wall (the middle of its back, on the floor),
// `way-board` hangs (its top at the origin). `railing` is 2.16 m long, `platform-edge` 3.06 m, `track` 4 m and `platform-roof` 4.11 m: they are put
// end to end. `platform-roof` has no posts of its own.
import { opener, type PropFacts } from './catalogue';
import binUrl from './station-road.bin?url';
import list from './station-road.json';
import pageUrl from './station-road.ktx2?url';

export type StationRoadName = keyof typeof list.props;
export const STATION_ROAD = list.props as unknown as Readonly<Record<StationRoadName, PropFacts>>;
export const openStationRoad = opener(STATION_ROAD, binUrl, pageUrl);
