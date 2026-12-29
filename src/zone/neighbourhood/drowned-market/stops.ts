import { hall, banks, ports } from './boat';
import { prepare } from './eel';

export const posts=[hall(-8,19.94),hall(-15,20.65),hall(-22,19.84)];
export const stops={
  screen:prepare.at,
  shoe:hall(-3,17.82), reed:posts[0], iron:posts[1], tile:posts[2],
  east:banks[0],cross:ports[0],tie:banks[1],
  hatch:hall(-163,24.42),counter:hall(-169,25.54),fare:hall(-29,25.15),
};
