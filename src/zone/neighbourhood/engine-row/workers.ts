import type { Stands } from '../../people';

type Worker = Required<Pick<Stands, 'is' | 'name' | 'dye' | 'voice'>>;
export const OI: Worker = {
  is: 'oi', name: 'Fitter Oi', voice: 'bun',
  dye: { coat: [.094, .263, .192], trim: [.768, .46, .104], legs: [.048, .036, .029] },
};
export const MAN: Worker = {
  is: 'man', name: 'Man, cloth cutter', voice: 'porter',
  dye: { coat: [.122, .19, .371], trim: [.83, .68, .42], legs: [.054, .048, .077] },
};
