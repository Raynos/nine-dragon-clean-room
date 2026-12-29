import { block } from '../../zone/rooms/street/block';

export const street = block('woven-steps', 'hanging-village', 16, 'Hanging Village', [13, 15], [
  ['spindle', 'fight', 'cut', 'gold-street', [-154.43209, 325.13, -124.00018, 89.976], 6.4, 5.6],
  ['warp', 'fight', 'cut', 'hanging-village', [-144.49476, 325, -108.54486, -0.551], 6.4, 5.6],
  ['weft', 'fight', 'cut', 'hanging-village', [-146.02669, 325, -101.91255, 178.594], 6.4, 5.6],
  ['dye-pot', 'tailor', 'cut', 'gold-street', [-153.875, 325.13, -134, 90], 3.2, 3.1],
  ['pot', 'noodles', 'cut', 'hanging-village', [-155.25919, 325.07999, -111.50697, 89.474], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
