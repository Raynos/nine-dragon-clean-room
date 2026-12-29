import { block } from '../../zone/rooms/street/block';

export const street = block('door-stock', 'new-tower', 21, 'The New Tower', [17, 19], [
  ['blank', 'hardware', 'cut', 'hanging-galleries', [149.01178, 267.10999, 105.5949, 140.625], 4.4, 4, [1.36, 0.92]],
  ['glaze', 'repair', 'cut', 'letter-walk', [154.60633, 259.5, 111.23342, 129.375], 4.4, 4, [-1.36, 0.92]],
  ['parcel', 'secret', 'cut', 'hanging-galleries', [154.15991, 270.92001, 110.68945, 129.375], 4.4, 4, [0, 3.17]],
  ['cloth', 'tailor', 'cut', 'hanging-galleries', [162.8385, 267.10999, 126.20066, 106.875], 4.4, 4, [-1.36, 0.92]],
  ['shoes', 'hardware', 'cut', 'hanging-galleries', [163.29731, 270.92001, 127.71316, 106.875], 4.4, 4, [1.36, 0.92]],
]);
export const { card, rooms, work } = street;
