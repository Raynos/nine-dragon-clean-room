import { block } from '../../zone/rooms/street/block';

export const street = block('tea-knots', 'hanging-village', 16, 'Hanging Village', [13, 15], [
  ['plums', 'grocer', 'rim', 'gold-street', [-134.51712, 300, -115.49278, -90.421], 3.2, 3.1],
  ['sugar', 'secret', 'rim', 'gold-street', [-134.89583, 306.25, -114.99189, -90.421], 3.2, 3.1],
  ['late-supper', 'roast', 'rim', 'gold-street', [-135.26715, 312.5, -115.49462, -90.421], 3.2, 3.1],
  ['knot-tea', 'teahouse', 'cut', 'gold-street', [-136.22272, 300, -116.64547, 89.579], 3.2, 3.1],
  // Stand in front of the right stool, where the cook actually serves.
  ['broth', 'noodles', 'cut', 'gold-street', [-136.59772, 306.25, -116.64821, 89.579], 3.2, 3.1, [.4, 1.08]],
]);
export const { card, rooms, work } = street;
