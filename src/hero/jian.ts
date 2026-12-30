// +Y runs from the middle of the grip to the point, down the scabbard.
export const SWORD = { blade: .74, grip: .17, guard: .085 };

/** Position along the scabbard axis with the guard resting at its mouth. */
export function seatedGrip(scale: number): number { return -SWORD.guard * scale - .004; }
