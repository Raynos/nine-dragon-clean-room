// The net operator and the outage share one clutch. No progression state lives here.
let stopped = false;
let freight = false;
export const brake = (on: boolean): void => { stopped = on; };
export const freightBrake = (on: boolean): void => { freight = on; };
export const emergency = (): boolean => freight || stopped;
export const legTime = (t: number, dt: number): number => stopped ? t : t + dt;
export const hoistStopped = (): boolean => stopped;
