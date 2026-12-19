// Places the city still gets wrong. This list may only shrink: the suite fails when something new goes wrong,
// and when something here comes right, until its line is struck off. Nothing in the first slice may be added.
// (From the full sweep in the 'fallen' state. The other four have had the full sweep on the first slice alone.)
export const KNOWN: { readonly ground: readonly string[]; readonly streets: readonly string[]; readonly hooks: readonly string[]; readonly landings: readonly string[] } = {
  ground: [],
  streets: [
    'temple-street/bell-stair', 'coffin-row/back-7', 'black-lotus/theatre-walk', 'black-lotus/back-4', 'ghost-station/track-bed', 'pile-forest/ossuary-loop',
  ],
  hooks: ['ledge 3,77,427/step-1/hook', 'ledge 115,75,231/hook'],
  // unsteady, so not in the list: hanging-wall/scaffold-street/over-4-1/hook, whose neighbour is as good a pick. It missed in
  // the full sweep and lands in this sample.
  landings: [],
};
