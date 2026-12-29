// Real half-metre street links and the district bodies added to that grid.
// Use the same local marks on both tiers and on both sides of the change.
import { withCity } from '../survey/v3/input.mjs';

const dir = process.argv[2];
if (!dir) throw Error('Pass a scratch directory for the packed city.');
const show = p => p && [p.x, p.y, p.z].map(n => n.toFixed(3)).join('/');
const gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
function distance(p, b) {
  const dx = p.x - b.x, dz = p.z - b.z, a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0;
  return Math.hypot(Math.max(0, Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - b.hx),
    Math.max(0, Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - b.hz));
}
const parts = ['red-door', 'painters-yard', 'mask-yard', 'stair-below-red-door', 'station-road-north'];
await withCity(dir, async ({ load, cards, nav, city }) => {
  const [{ settle }, { stops, station, terrace, p }, { ROAD }, { EDGES }, { RED_DOOR }, { HALL }, {shifts}] = await Promise.all([
    'zone/city/district', 'zone/neighbourhood/red-door/stops', 'districts/stair-to-red-door/where',
    'districts/station-road-north/plan', 'districts/red-door/doorway', 'look/terrace/hall', 'zone/neighbourhood/red-door/crew',
  ].map(q => load('src/' + q + '.ts')));
  const fail = new Set();
  const post = EDGES.PIECES.find(q => Math.hypot(q.at[0] - station.at.x, q.at[2] - station.at.z) < .01);
  if (!post || Math.abs(post.turn-station.face)>.001 || Math.abs(post.wide-2.307)>.001 ||
    Math.abs(post.at[1]+.1-station.at.y)>.001 || gap(RED_DOOR.to(HALL.box.x, 0, HALL.box.z), stops.hall) > .01)
    throw Error('Lost the receiving rail or ledger');
  const cast = shifts({o:{visit:{quests:{}}}});
  const road = p(ROAD.x, 250.22, ROAD.z - .53);
  const links = [
    [stops.flats, stops.flap, stops.wicket],
    [stops.bench, stops.case, stops.slit],
    [stops.dye, stops.sea, stops.trees, stops.trunk],
    [cards.find(c => c.id === parts[3]).spots.head.at, stops.ledge, stops.board],
    [cards.find(c => c.id === parts[4]).spots.view.at, stops.rail, road],
  ];
  let routes = 0;
  function route(p, q) {
    const a = nav.nearest(p, .64), b = nav.nearest(q, .64);
    const end = a && b && nav.path(a, b, 84000, true)?.at(-1);
    if (!end || Math.abs(a.y - p.y) > .2 || Math.abs(b.y - q.y) > .2 || gap(b, end) > .55)
      fail.add('No street from ' + show(p) + ' to ' + show(q) + ' (got ' + show(end) + ')');
    else routes++;
  }
  for (const chain of links) for (let i = 1; i < chain.length; i++) {
    route(chain[i - 1], chain[i]); route(chain[i], chain[i - 1]);
  }
  const positions = {
    'red-door': ['flats','flap','wicket'], 'mask-yard': ['bench','case','slit'],
    'painters-yard': ['sea','trunk','trees','dye'], 'stair-below-red-door': ['ledge','board'],
    'station-road-north': ['rail'],
  };
  for (const after of [false, true]) {
    const done = id => after || id === 'm2';
    settle(done);
    for (const phone of [false, true]) {
      let nearest = Infinity, walker = Infinity, passing = Infinity, reach=Infinity, tested = 0;
      for (const id of parts) {
        if ((id === 'red-door' && after) || (id === 'station-road-north' && !after)) continue;
        const { shapes } = await load('src/districts/' + id + '/shapes.ts');
        const { people } = await load('src/districts/' + id + '/people.ts');
        const { ground: { solids } } = await shapes({ phone, done });
        const space = q => Math.min(...solids.filter(b => b.y + b.hy > q.y + .16 && b.y - b.hy < q.y + 1.72).map(b => distance(q, b)));
        for (const key of positions[id]) {
          const q = stops[key], d = space(q);
          if (d < .4) fail.add('Player by ' + key + ' at ' + show(q) + ' has ' + d);
          if (!nav.nearest(q, .61)) fail.add('No nav at ' + key);
          nearest = Math.min(nearest, d);
          tested++;
        }
        const locals=people.stands.map(q=>q.at);
        if(id==='red-door')locals.push(terrace(7.75,1.35));
        for(const trip of people.rounds??[])for(const [i,a] of trip.along.entries()) {
          const b=trip.along[i+1];
          if(!b)continue;
          const n=Math.ceil(gap(a,b)/.07);
          for(let j=0;j<=n;j++)locals.push(p(a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n,a.z+(b.z-a.z)*j/n));
        }
        for (const actor of cast.find(q=>q.district===id)?.specs??[])for (const [j,stop] of actor.path.entries()) {
          const a=stop.at,b=actor.path[(j+1)%actor.path.length].at;
          for(let i=0;i<=24;i++) {
            const q = p(a.x + (b.x - a.x)*i/24, a.y, a.z + (b.z - a.z)*i/24);
            const d = space(q), near = Math.min(...locals.map(at => gap(at, q)));
            const use = Math.min(...positions[id].filter(k=>k!=='board').map(key=>gap(stops[key],q)));
            if (d < .38 || !nav.nearest(q,.59) || near < .75 || use < .75)
              fail.add(id+' '+actor.id+' at '+show(q)+' solid/person/player '+[d,near,use].map(v=>v.toFixed(3)).join('/'));
            walker = Math.min(walker, d);
            passing = Math.min(passing, near);
            reach=Math.min(reach,use);
          }
        }
      }
      console.log({city, after, phone, tested, nearest, walker, passing, reach});
    }
  }
  console.log({routes, rail:post});
  if (fail.size) throw Error([...fail].join('\n'));
});
