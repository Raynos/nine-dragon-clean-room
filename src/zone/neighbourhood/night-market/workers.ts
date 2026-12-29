import type { Stands } from '../../people';

// The same apron and sleeve among the stalls, at the workbench and down on the quay.
type Worker = Required<Pick<Stands, 'is' | 'name' | 'dye' | 'voice'>>;
export const DYER: Worker = {
  is: 'wai-ling', name: 'Wai-ling, dyer', voice: 'bun',
  dye: { coat: [.076, .16, .318], trim: [.83, .613, .21], legs: [.238, .267, .352] },
};
export const MENDER: Worker = {
  is: 'kit-ling', name: 'Kit-ling, mender', voice: 'shop',
  dye: { coat: [.491, .074, .043], trim: [.723, .572, .42], legs: [.072, .092, .137] },
};
export const BOATMAN: Worker = {
  is: 'kin-on', name: 'Boatman Kin-on', voice: 'skewer',
  dye: { coat: [.313, .421, .237], trim: [.752, .304, .082], legs: [.093, .136, .111] },
};
