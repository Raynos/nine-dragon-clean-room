// The real rooms of the city's fronts: shops one walks into or buys from over a counter, and homes behind an open door. Loaded by itself, in a worker: no page and no picture in here.
import { roomIn } from '../../zone/rooms/open/bays';
import { fills } from '../form';

fills('shop', roomIn);
fills('door', (b, fill, bay, here) => (fill.home ? roomIn(b, fill, bay, here) : undefined));
