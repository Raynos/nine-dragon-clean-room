// How the picture was in each fight, and outside of any in each part of the city: seconds in which a man struck whom the picture did not show, seconds with something solid between the lens and him,
// seconds in which he was not drawn because the lens sat in his body, and the nearest the lens came to him. No mission is lost by any of it, so until 26 December 2026 no log said a word about it.
// It only reads what the game has worked out by then. The one thing it asks by itself is a ray from his shoulder to the lens, `asks` times a second. A film's pictures don't count: the lens isn't his there.
//   const l = lens(S); l.sees({ t, fights, room, at: { x, y, z }, shown, arm, unseen, between })  once a picture (t in s; between: true, false, or undefined where nobody has asked just now)
//   l.blow({ t, seen, by })  a blow has landed on him;  l.ends(): what is still open is over;  l.fights: each that is over;  l.rooms(): the same outside of fights, by the name of the place
export const LENS = { /** s without anybody after him: the fight is over */ calm: 3, /** rays a second */ asks: 4, /** m: a hit nearer to the lens than that is what the lens rests on */ near: 0.3, /** s: so long something may be between them, no fault yet */ blink: 0.2 };

/** (it goes into the page as text: it uses nothing from out here) */
export function lens(S) {
  const fresh = (q) => ({ from: q.t, to: q.t, at: q.at, room: q.room, secs: 0, unseen: 0, between: 0, longest: 0, where: null, gone: 0, nearest: Infinity, blows: 0, blind: 0, by: [] });
  const fights = [], rooms = new Map(); let now = null, was = null, shut = 0, /** blows that come before the first picture of their fight */ early = [];
  const lands = (n, b) => { n.blows++; if (!b.seen) { n.blind++; if (n.by.length < 6) n.by.push(b.by); } };
  const ends = () => { if (now) { now.secs = now.to - now.from; fights.push(now); } now = null; };
  return {
    fights, ends, rooms: () => [...rooms.values()],
    blow(b) { if (now) lands(now, b); else early.push(b); },
    sees(q) {
      const dt = was === null ? 0 : Math.min(0.25, Math.max(0, q.t - was)); was = q.t;
      if (now && !q.fights && q.t - now.to > S.calm) ends();
      if (q.fights) { now ??= fresh(q); now.to = q.t; for (const b of early.splice(0)) lands(now, b); } else if (early.length && q.t - early[0].t > S.calm) early = [];
      if (!q.fights && now) return; /* (the moment after it belongs to nobody) */
      let n = now; if (!n) { n = rooms.get(q.room); if (!n) rooms.set(q.room, n = fresh(q)); n.secs += dt; n.to = q.t; }
      if (q.unseen) n.unseen += dt; if (!q.shown) n.gone += dt; if (q.arm < n.nearest) n.nearest = q.arm;
      if (q.between === undefined) return; shut = q.between ? shut + 1 / S.asks : 0; if (q.between) n.between += 1 / S.asks; if (shut > S.blink && shut > n.longest) { n.longest = shut; n.where = q.at; }
    },
  };
}
/** one of them in words; `all`: also when there is nothing to complain of */
export const says = (n) => `${n.secs.toFixed(0)} s at ${[n.at.x, n.at.y, n.at.z].map((v) => v.toFixed(1)).join(' ')} (${n.room}): a striking man out of the picture ${n.unseen.toFixed(1)} s, ${n.blind} of ${n.blows} blows from out of it${n.by.length ? ` (${n.by.join(', ')})` : ''}, something between lens and him ${n.between.toFixed(1)} s${n.where ? `, at most ${n.longest.toFixed(1)} s on end at ${[n.where.x, n.where.y, n.where.z].map((v) => v.toFixed(1)).join(' ')}` : ''}, not drawn himself ${n.gone.toFixed(1)} s, nearest ${n.nearest === Infinity || n.nearest === null ? '?' : n.nearest.toFixed(1)} m`;

/** (it goes into the page as text) Is a man who stands there in the picture that is drawn: his belt, his head or his knees? `cam`: the camera itself (position, quaternion, fov, aspect).
 *  (The fight's own inView is an angle before HIM, from where he looks: for the first walk with this log it called all 17 of Zhen's blows unseen, and nobody could say whether the picture did. 26 December 2026) */
export function inPicture(cam, p) {
  const { x: qx, y: qy, z: qz, w } = cam.quaternion, up = Math.tan((cam.fov * Math.PI) / 360), out = up * cam.aspect;
  return [1, 1.6, 0.4].some((high) => {
    const x = p.x - cam.position.x, y = p.y + high - cam.position.y, z = p.z - cam.position.z, tx = 2 * (qz * y - qy * z), ty = 2 * (qx * z - qz * x), tz = 2 * (qy * x - qx * y); // (turned back by the camera's own turn)
    const a = x + w * tx + (qz * ty - qy * tz), b = y + w * ty + (qx * tz - qz * tx), c = z + w * tz + (qy * tx - qx * ty); return c < 0 && Math.abs(a) < -c * out && Math.abs(b) < -c * up;
  });
}
/** (in the page) from now on, in every picture: window.hisLens { fights, rooms, ends } */
export const watchesLens = `(() => { if (window.hisLens) return; const S = ${JSON.stringify(LENS)}, l = window.hisLens = (${lens})(S), inPicture = ${inPicture}; let heard = null, t = 0, next = 0;
  const looks = (ms) => { requestAnimationFrame(looks); t = ms / 1000; const o = window.one, g = o?.game, f = g?.fight, c = g?.cam, h = g?.hero?.pos; if (!h || !f || !c?.hub) return;
    if (heard !== f) { heard = f; f.on((e) => { if (e.type === 'hurt' && e.tell?.foe) l.blow({ t, seen: inPicture(window.one.game.camera, e.tell.foe.pos), by: String(e.tell.foe.name ?? e.tell.foe.kind?.name ?? '?') }); }); }
    if (g.filmed || o.veiled || o.words?.talking || f.fighter.down) return;
    let between; if (t >= next) { next = t + 1 / S.asks; const a = c.hub, b = c.eye, x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z), hit = d > 0.05 && g.phys.cast(a.x, a.y, a.z, x / d, y / d, z / d, d); between = !!hit && hit.t < d - S.near; }
    l.sees({ t, fights: !!f.fighting, room: String(o.mmo?.area?.name ?? '?'), at: { x: h.x, y: h.y, z: h.z }, shown: c.heroShown !== false, arm: c.arm, between, unseen: f.director.tells.some((q) => !q.struck && !q.cancelled && q.foe.alive && !inPicture(g.camera, q.foe.pos)) }); };
  requestAnimationFrame(looks); })()`;
