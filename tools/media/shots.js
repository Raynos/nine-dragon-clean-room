// What all shot lists of docs/media share. The lists themselves are in shots/,
// a file for each section (lists.mjs puts them behind this one), staged through
// adapter.js; the conventions (axes, facings, camera holds) are written at its
// top. Captions: what is in the frame, where it is, and why it is there.
const MEDIA_SHOTS = [];
const MEDIA_SECTIONS = {};

/** staging helpers for shots/*.js and clips.js. Every lens may carry overrides under p, l and d */
const MS = {
  /** he stands at `to` (a place by name, or [x, y, z, degrees]) and the game's own lens looks over his shoulder. o: turn (degrees the lens looks off his facing), pitch (degrees), zoom, rise, fov;
   *  look: he and the lens face that way (degrees), whatever way the place faces */
  async behind(M, A, to, o = {}) {
    const m = { ...A.mark(to) }; if (o.look !== undefined) m.facing = (o.look * Math.PI) / 180;
    const hold = MS.own(m.facing, o);
    M.cam(hold); await A.go(m, M, o); M.cam(hold); await M.secs(o.secs ?? 1);
    return m;
  },
  /** a fixed lens from pos to at; he stands at o.him (a place), or out of the picture near the lens when it is left out */
  async lens(M, A, pos, at, o = {}) {
    const { him, face, flies, stays, secs, still, most, ...rest } = o, hold = { pos, at, ...rest };
    // (without him in the picture he hangs under the lens, so that the city that comes in round him is the one it sees)
    const m = him ? { ...A.mark(him) } : { at: { x: pos[0], y: pos[1] - 3, z: pos[2] }, facing: Math.atan2(at[0] - pos[0], at[2] - pos[2]) };
    if (face !== undefined) m.facing = A.deg(face);
    if (!him) hold.hero = false;
    // stays: he is kept there on his feet, on a slope where he would slide
    M.cam(hold); await A.go(m, M, { flies: flies ?? !him, stays, still, most }); M.cam(hold); await M.secs(secs ?? 1);
    return m;
  },
  /** a point `far` m from pos along a facing and a pitch in degrees: for a lens given by its angles */
  along(pos, facing, pitch, far = 20) {
    const f = (facing * Math.PI) / 180, p = (pitch * Math.PI) / 180;
    return [pos[0] + Math.sin(f) * Math.cos(p) * far, pos[1] + Math.sin(p) * far, pos[2] + Math.cos(f) * Math.cos(p) * far];
  },
  /** degrees of a lens behind him as a hold */
  own(facing, o) {
    const of = ({ turn, pitch, zoom, rise, side, fov }) => ({ ...(turn === undefined ? {} : { yaw: facing + (turn * Math.PI) / 180 }), ...(pitch === undefined ? {} : { pitch: (pitch * Math.PI) / 180 }), ...Object.fromEntries(Object.entries({ zoom, rise, side, fov }).filter(([, v]) => v !== undefined)) });
    const hold = { yaw: facing, pitch: -0.1, ...of(o) };
    for (const v of ['p', 'l', 'd']) if (o[v]) hold[v] = of(o[v]);
    return hold;
  },
};
