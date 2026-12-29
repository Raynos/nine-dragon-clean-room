// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('lamp-cellars', 'night-market', 14, 'Night Market', [1, 3], [
  ['lotus', 'route', 'through', 'night-market', [-29, 82, 92.115, -180], 3.2, 3.35],
  ['stems', 'route', 'through', 'night-market', [-29, 82, 112.15, -180], 3.2, 3.28],
  ['barrow', 'route', 'through', 'night-market', [-20.8495, 82, 84, -90], 3.2, 3.279],
  ['laden', 'route', 'through', 'night-market', [-21.435, 82, 93.5, -90], 3.2, 4.45],
  ['fire-pit', 'fight', 'rim', 'night-market', [-4, 100, 82.88, 0], 6.4, 5.6],
  ['cleaver', 'fight', 'rim', 'night-market', [6, 100, 82.88, 0], 6.4, 5.6],
  ['night-bell', 'fight', 'rim', 'night-market', [-30.12, 120, 89, 90], 6.4, 5.6],
  ['charcoal', 'fight', 'rim', 'night-market', [-30.12, 120, 99, 90], 6.4, 5.6],
  ['rookery', 'fight', 'rim', 'night-market', [-30.12, 120, 119, 90], 6.4, 5.6],
  ['singe', 'home', 'cut', 'night-market', [-21.382, 82, 114, -90], 4.4, 4],
  ['neighbours', 'home', 'cut', 'night-market', [18.565, 82, 94, -90], 4.4, 4],
  ['red-bean', 'home', 'cut', 'night-market', [18.618, 82, 114, -90], 4.4, 4],
  ['cards', 'home', 'cut', 'night-market', [-16.9, 82, 98.5, -90], 4.4, 4],
  ['tulip', 'home', 'cut', 'night-market', [-16.9, 82, 108.5, -90], 4.4, 4],
  ['float', 'home', 'cut', 'night-market', [-4.5, 82, 96.1, -180], 4.4, 4],
  ['wick', 'home', 'cut', 'night-market', [15.5, 81.98, 106.1, -180], 4.4, 4],
  ['glow', 'home', 'cut', 'night-market', [-16.9, 100, 98.5, -90], 4.4, 4],
  ['ginger', 'teahouse', 'cut', 'night-market', [-10.791, 82, 114, -90], 3.2, 3.1],
  ['pork-bun', 'grocer', 'cut', 'night-market', [1, 82, 85.777, 0], 3.2, 3.1],
  ['basket-maker', 'repair', 'cut', 'night-market', [-1.318, 82, 93.5, -90], 3.2, 3.1],
  ['iron-stove', 'noodles', 'cut', 'night-market', [1, 82, 102.209, -180], 3.2, 3.1],
  ['temple-penny', 'shrine', 'cut', 'night-market', [12.791, 82, 114, 90], 3.2, 3.1],
  ['salt-fish', 'fish', 'cut', 'night-market', [19.1505, 82, 84, -90], 3.2, 3.1],
  ['pepper', 'grocer', 'cut', 'night-market', [29.115, 82, 94, -90], 3.2, 3.1],
  ['fresh-water', 'teahouse', 'cut', 'night-market', [29.15, 82, 114, -90], 3.2, 3.1],
  ['lamps', 'secret', 'cut', 'night-market', [-21.2275, 100, 94, -90], 3.2, 3.1],
  ['penny-rice', 'secret', 'cut', 'night-market', [-21.179, 100, 114, -90], 3.2, 3.1],
  ['twins', 'secret', 'cut', 'night-market', [-1.1165, 100, 94, -90], 3.2, 3.1],
  ['forms', 'secret', 'cut', 'night-market', [18.7725, 100, 94, -90], 3.2, 3.1],
  ['fortune', 'secret', 'cut', 'night-market', [-16.9, 100, 108, -90], 3.2, 3.1],
  ['shell', 'secret', 'cut', 'night-market', [-5, 100, 96.1, -180], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
