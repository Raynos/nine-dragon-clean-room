// The net operator and the outage share one clutch. No progression state lives here.
let stopped = false;
export const brake = (on: boolean): void => { stopped = on; };
export const legTime = (t: number, dt: number): number => stopped ? t : t + dt;
export const hoistStopped = (): boolean => stopped;
