// The lamps of the last street flicker, each for itself. Which two hang on one wire is said in where.ts (`PAIRS`), for whoever wants to join them one day.
/** how much of its light a lamp gives at a time (s): mostly all of it, now and then a dip or two close together, never quite out */
export function light(lamp: number, t: number): number {
  const long = 5.3 + (lamp * 1.7) % 4.1, n = Math.floor(t / long + lamp * .37), u = (t / long + lamp * .37 - n) * long, h = Math.abs(Math.sin(n * 91.7 + lamp * 13.3)), at = h * (long - .8), d = u - at;
  const dip = (from: number, secs: number, deep: number): number => (d > from && d < from + secs ? deep : 0); return (1 - Math.max(dip(0, .07, .7), dip(.13, .05, .45), h > .5 ? dip(.3, .16, .8) : 0)) * (.96 + .04 * Math.sin(t * 7.1 + lamp));
}
