import { service } from '../neighbourhood/kitchen-line/service';
import type { Part } from '../open';

export default {
  id: 'empty-stop', places: ['city'],
  begin(o) { if (!o.inside) return service(o); },
} satisfies Part;
