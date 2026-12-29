// The net operator and the outage share one clutch. No progression state lives here.
let stopped = false;
let freight = false;
export const brake = (on: boolean): void => { stopped = on; };
export const freightBrake = (on: boolean): void => { freight = on; };
export const emergency = (): boolean => freight || stopped;
export const legTime = (t: number, dt: number): number => stopped ? t : t + dt;
export const hoistStopped = (): boolean => stopped;

/** The actual pair of nets, rather than a second simulated clock. A late
 * dispose from the previous street cannot cancel a new operator's signal. */
let showing: { beforePull: boolean } | null = null;
export const signalsHoist = () => !stopped && !!showing?.beforePull;
export function hoistSignal(rise: number, rest: number) {
  const owner = { beforePull: false };
  showing = owner;
  return {
    update(time: number) {
      const phase = time % (rise + rest);
      owner.beforePull = phase >= rest - 1.64 && phase < rest;
    },
    end() { if (showing === owner) showing = null; },
  };
}
