// Both the furniture and the emulsion on a print follow the same sag
// and turn, even at the distance of the darkroom lens.
export const cord = (wide: number, x: number): number => .27 - .05 * (1 - (x * 2 / wide) ** 2);

export function clips(wide: number, r: () => number) {
  const line = [];
  for (let x = -wide / 2 + .12; x < wide / 2 - .06; x += .19)
    line.push({ x, y: cord(wide, x), turn: r() * 20 - 10 });
  return line;
}

export interface Peg { x: number; y: number; z: number; yaw: number }
