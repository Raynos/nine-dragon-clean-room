// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('switch-houses', 'hum-street', 6, 'Hum Street', [4, 6], [
  ['birdstone', 'home', 'cut', 'hum-street', [-3.626, 199.75, -113.04292, 172.5], 4.4, 4],
  ['receipts', 'home', 'cut', 'hum-street', [-16.72816, 155.67, -118.55105, 142.5], 4.4, 4],
  ['whistler', 'home', 'cut', 'hum-street', [-26.96593, 159.5, -143.56134, 82.5], 4.4, 4],
  ['left-ear', 'home', 'cut', 'hum-street', [-3.56125, 164.28999, -166.96526, 7.5], 4.4, 4],
  ['screen', 'home', 'cut', 'hum-street', [-11.31282, 200.71001, -115.24479, 157.5], 3.2, 3.1],
  ['plug', 'home', 'cut', 'hum-street', [-24.82865, 160.46001, -151.13613, 67.5], 3.2, 3.1],
  ['cassette', 'barber', 'cut', 'hum-street', [24.75525, 169.08, -151.31283, -67.5], 3.2, 3.1],
  ['copper', 'repair', 'rim', 'hum-street', [16.56369, 171, -139.55744, 82.5], 3.2, 3.1],
  ['key', 'noodles', 'rim', 'hum-street', [16.56369, 194, -139.55744, 82.5], 3.2, 3.1],
  ['ribbon', 'secret', 'rim', 'hum-street', [3.94763, 175.792, -123.89776, 7.5], 3.2, 3.1],
  ['drum', 'secret', 'rim', 'hum-street', [3.94763, 198.792, -123.89776, 7.5], 3.2, 3.1],
  ['rain-voice', 'secret', 'rim', 'hum-street', [-16.11076, 158.542, -136.11707, -82.5], 3.2, 3.1],
  ['relay', 'secret', 'rim', 'hum-street', [-16.11076, 181.542, -136.11707, -82.5], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
