// Fixed panes of the boarding car, shared by the shell and its reflection.
// In the local plane of a long side x runs towards the next four seats.
export const panes = {
  sill: .98, top: 2.24, inset: .02, depth: .2, bar: .28, thickness: .03,
  row: { first: 1.52, last: -6.9, count: 4, width: 1.18, gap: .2 },
  door: { from: .012, to: 1.25, trim: .2, inset: .09 },
  front: { from: .914, width: 1.16 },
  rear: { from: -2.06, width: 1.26, gap: .17 },
} as const;
