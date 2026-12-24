// Every number of the story kit (rows K1 to K30): what the missions need that no other row makes. As in src/move/numbers.ts:
// 'start' is chosen and play may still tune it; 'measured' is read off the thing itself by a test.
import type { Metric, Unit } from '../metrics';

const start = (value: number, unit: Unit | 'kg', source: string) => ({ value, unit, status: 'start', source }) as Omit<Metric, 'unit'> & { unit: Unit | 'kg' };
const measured = (value: number, unit: Unit | 'kg', source: string) => ({ value, unit, status: 'measured', source }) as Omit<Metric, 'unit'> & { unit: Unit | 'kg' };

export const KIT = {
  // ---- K7: carrying. A load weighs on him by its kilos over what he can bear that way
  bearBack: start(95, 'kg', 'on his back: Yun has Tao and his sword there, 73 kg, and an old woman is about 48'),
  bearArms: start(66, 'kg', 'on his arms, one or both: a child of nine is 26'),
  bearFront: start(80, 'kg', 'lying across both arms'),
  loadSlow: start(0.36, 'x', 'speed lost under a full load'),
  loadStart: start(0.55, 'x', 'and how much later he gets going, stops and turns'),
  loadJump: start(0.2, 'x', 'speed of a jump lost under a full load: it is a third lower'),
  loadHurry: start(1.2, 'x', 'a sprint under a load is no more than this over his run'),
  loadBreathRun: start(9, 'pts/s', 'breath a run costs under a full load; his own costs none'),
  loadBreathHurry: start(17, 'pts/s', 'and a hurry'),
  loadBreathJump: start(11, 'pts', 'and each jump'),
  loadBreathBack: start(0.55, 'x', 'how much slower breath comes back under a full load'),
  windedUntil: start(30, 'pts', 'out of breath he walks until he has this much again'),
  loadClimbSlow: start(0.3, 'x', 'on marked holds'),
  loadClimbCost: start(0.7, 'x', 'and how much more they cost him'),
  loadKnee: start(2.4, 'm', 'down from higher than this with a load, he goes to a knee'),
  loadKneeTime: start(0.38, 's', 'before he has his legs again, under a full load'),
  liftTime: start(0.55, 's', 'to get somebody up; each rescue in M6 is under five seconds'),
  letDownTime: start(0.45, 's', 'to set them down'),
  liftReach: start(1.7, 'm', 'how near he must be'),
  // Yun, who does it for a living
  yunUp: start(3.5, 'm/s', 'M2: "faster than he ever will", which is 2.2'),
  yunSide: start(2.7, 'm/s', 'across'),
  yunLeap: start(3, 'm', 'M2: "she jumps the gaps she can make": bare wall between one set of holds and the next, up or across'),
  yunLeapTime: start(0.32, 's', 'gathers, and is over; a longer one takes a little more'),
  yunSlow: start(0.1, 'x', 'all the speed 73 kg take off her on foot'),
  // the coffin (M8)
  coffinKilos: start(120, 'kg', 'M8: "an empty one still weighs 120 kilos": 30 on each corner'),
  coffinPace: start(1.15, 'm/s', 'M8: "walking pace for 90 seconds"'),
  coffinStart: start(1.1, 'm/s2', 'how soon it moves, and stops'),
  coffinSide: start(0.62, 'm/s', 'how fast he can take his corner to one side'),
  coffinLong: start(2.1, 'm', 'corner to corner, along'),
  coffinWide: start(0.72, 'm', 'and across'),
  coffinHigh: start(1.42, 'm', 'its foot, on their shoulders'),
  coffinLow: start(0.86, 'm', 'and let down to the hip, under a beam'),
  coffinTall: start(0.5, 'm', 'the box itself'),
  coffinSlip: start(0.95, 's', 'from the noodle man\'s foot going to the whole weight being on Tao. In it he plants'),
  coffinHold: start(1.5, 's', 'and holds, until the others have it again'),
  coffinUp: start(1.6, 's', 'to get it up again after it has touched the ground'),
  // the climb with Yun (M2)
  torchSees: start(0.75, 's', 'in a torch this long and they shout'),
  torchLoads: start(0.9, 's', 'until the next bolt can follow: without it whoever kept climbing in the light slid down faster than he rose'),
  torchForget: start(0.6, 'x', 'how fast that runs back down in the dark'),
  boltHurt: start(18, 'pts', 'what a bolt costs him. Never her'),
  sheetTime: start(9, 's', 'wet sheets hang between them and the light before they slide off'),
  sheetReach: start(4.5, 'm', 'how far his arm and the sword and a bit of luck go'),
  limpSlow: start(0.14, 'x', 'of his speed, until M3'),
} as const satisfies Record<string, Omit<Metric, 'unit'> & { unit: Unit | 'kg' }>;
void measured;

/** the bare values: `K.liftTime` */
export const K = Object.fromEntries(Object.entries(KIT).map(([k, m]) => [k, m.value])) as { readonly [N in keyof typeof KIT]: number };
