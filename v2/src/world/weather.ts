// Local rain, on the gameplay clock. The Courier can linger in the Square
// with Shan and watch a squall pass. Pausing or reading never advances it.
const ease = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);

export function rainfall(seconds: number): number {
  const t = seconds % 900;
  // Two fronts in fifteen minutes. A few drops, two gusts, a long tail
  // of fine rain. The second is a shorter shower over the roofs.
  const first = ease((t-175)/18) * ease((272-t)/32);
  const second = ease((t-638)/12) * ease((711-t)/25);
  return (first * .91 + second * .63) * (.9 + .1 * Math.cos((t-202) * .2));
}
