// Metres on the paving-slabs scan, shared by the stone cutter and the
// wet surface. The last slab runs into the next copy of the photograph.
export const REPEAT = 3;
export const ROWS = [
  { from: .03, to: 1.035, joints: [.207, 1.328, 2.11, 3.207] },
  { from: 1.035, to: 2.031, joints: [.258, 1.195, 2.18, 3.258] },
  { from: 2.031, to: 3.03, joints: [.02, 1.016, 1.887, 3.02] },
] as const;
