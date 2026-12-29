import { block } from '../../zone/rooms/street/block';

export const street = block('tile-post', 'riverside', 10, 'Riverside', [7, 9], [
  ['soap-stair', 'route', 'through', 'wash-steps', [-25.42777, 64.01, -121.43909, -52.5], 3.2, 3.852],
  ['belay', 'route', 'through', 'sail-yard', [-4.39014, 64.03, -171.16556, -172.5], 3.2, 3.852],
  ['cleat', 'route', 'through', 'sail-yard', [18.56091, 64.03, -165.42777, 142.5], 3.2, 3.852],
  ['collar', 'home', 'cut', 'riverside', [-64.5, 64, -121.6155, -180], 4.4, 4],
  ['pitch', 'repair', 'cut', 'boat-yards', [-73.65316, 64, -209.83934, 24.291], 3.2, 3.1],
  ['pearl', 'noodles', 'cut', 'noodle-yard', [46.02986, 64, -115.13396, -178.025], 3.2, 3.1],
  ['splice', 'tailor', 'cut', 'sail-yard', [28.359, 64, -189.5, 90], 3.2, 3.1],
  ['reed', 'secret', 'cut', 'shadow-yard', [8.29615, 64.03, -92.38852, 99], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
