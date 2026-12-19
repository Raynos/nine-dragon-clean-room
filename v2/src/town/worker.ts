// Plans the Districts' people off the main thread, so finding a hundred ways never costs a frame.
import { PLAN } from '../city/plan';
import { CityQuery } from '../city/query';
import type { DistrictId } from '../city/types';
import { CityNav } from '../foes/city-nav';
import { groundOfCity } from '../world/generate';
import { marksOf } from './ground';
import { LIFE } from './life';
import { planTown, type TownPlan } from './plan';

const scope = globalThis as unknown as { postMessage(m: TownPlan | null): void };
const cols = groundOfCity(PLAN), nav = CityNav.all(cols), query = new CityQuery(PLAN);
for (const [id, life] of Object.entries(LIFE)) scope.postMessage(planTown(id, marksOf(id as DistrictId, cols, nav, query), life, nav));
scope.postMessage(null);
