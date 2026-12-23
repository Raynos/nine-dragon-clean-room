// The fourth mission's beats in their order: where each plays, and which step of the quest is over with it. By day a woman he can see only in the water; by night a door that he
// minds for an old man (missions/m01-m05.md, M4).
export type Where = 'roof' | 'ring' | 'hall' | 'door' | 'store' | 'house';
export const M4 = [
  { id: 'addresses', place: 'roof' }, { id: 'glide', place: 'roof', step: 'glide' }, { id: 'queue', place: 'ring', step: 'hall' }, { id: 'left-boot', place: 'hall' }, { id: 'rain', place: 'hall', step: 'rain' }, { id: 'list', place: 'hall' }, { id: 'leaves', place: 'hall' },
  { id: 'home', place: 'door', step: 'home', night: true }, { id: 'favour', place: 'door', night: true }, { id: 'coat-off', place: 'door', night: true }, { id: 'regulars', place: 'door', night: true }, { id: 'stream', place: 'door', night: true }, { id: 'late', place: 'door', night: true }, { id: 'squad', place: 'door', step: 'in', night: true }, { id: 'passage', place: 'door', night: true },
  { id: 'backstage', place: 'store', step: 'stage', night: true }, { id: 'coat', place: 'door', night: true }, { id: 'knock', place: 'door', night: true }, { id: 'count-out', place: 'door', night: true }, { id: 'seat', place: 'house', night: true }, { id: 'eighty-eight', place: 'door', night: true }, { id: 'last', place: 'door', step: 'out', night: true },
] as const satisfies readonly { id: string; place: Where; step?: string; night?: true }[];
export type M4Beat = (typeof M4)[number]['id'];
