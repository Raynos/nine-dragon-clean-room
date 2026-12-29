// Local access from a piece of nearby floor. This says nothing about the
// journey to the district or a story gate. Always try both directions with
// one body, including braking before and after the look.
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const xyz = ({ x, y, z }) => [x, y, z];

export function approach({ Hands, place, nav }, { p: seat, from, to }) {
  const facing = (from + to) / 2, phys = place.phys;
  const choices = [], at = nav.nearest(seat, 1.5);
  // Start looking up the intended approach where possible. Ring coordinates
  // are suggestions. The floor, capsule and the return decide what works.
  for (const span of [3.6, 2.65]) {
    for (let i = 0; i < 16; i++) {
      const a = facing + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 8;
      const p = { x: seat.x - Math.sin(a) * span, y: seat.y, z: seat.z - Math.cos(a) * span };
      const q = nav.nearest(p, .6);
      if (q && flat(q, seat) > 2.1 && !choices.some(c => flat(c.p, q) < .2)) choices.push({ p: q, source: 'floor' });
      const h = phys.below(p.x, p.y + .55, p.z, 1.3);
      if (h?.ny > .85) {
        const r = { x: p.x, y: p.y + .55 - h.t, z: p.z };
        if (!choices.some(c => flat(c.p, r) < .22)) choices.push({ p: r, source: 'collision' });
      }
    }
  }

  function travel(h, p) {
    const body = h.hero;
    for (let k = 0; k < 150; k++) {
      const d = flat(p, body.pos);
      if (d < .28) break;
      if (body.dead || Math.abs(body.pos.y - seat.y) > 1.25) return false;
      const r = Math.max(d, .82);
      h.stick((p.x - body.pos.x) / r, (p.z - body.pos.z) / r);
      h.tick();
    }
    h.stick(0, 0);
    h.run(.4);
    return !body.dead && body.grounded && distance(body.pos, p) < .6;
  }

  const rejected = { start: 0, approach: 0, exit: 0 };
  for (const { p, source } of choices) {
    const start = { ...p, y: p.y + .05 }, turn = Math.atan2(seat.x - p.x, seat.z - p.z);
    if ([.35, .87, 1.39].some(dy => phys.holds(.32, { ...p, y: p.y + dy }))) { rejected.start++; continue; }
    const h = new Hands(place, start, undefined, turn);
    try {
      h.look.yaw = turn + Math.PI;
      if (!h.hero.grounded || distance(h.hero.pos, start) > .15) { rejected.start++; continue; }
      if (!travel(h, seat)) { rejected.approach++; continue; }
      const reached = xyz(h.hero.pos);
      if (!travel(h, p)) { rejected.exit++; continue; }
      const path = at && source === 'floor' && nav.path(at, p, 1000, true) && nav.path(p, at, 1000, true);
      return { at, start: [...xyz(start), turn], reached, returned: xyz(h.hero.pos), source,
        navBothWays: !!path, rejected };
    } finally { h.remove(); }
  }
  return { at, start: null, rejected };
}
