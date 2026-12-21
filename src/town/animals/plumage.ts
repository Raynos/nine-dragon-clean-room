// Millimetres, looking along +Z. Each vertex has two rest positions, a folded
// and a flying one. The whole flock shares this one indexed mesh.
import * as THREE from 'three/webgpu';

type Point = [number, number, number];

export function plumage(small = false): THREE.InstancedBufferGeometry {
  const ribs = small ? 8 : 12,
    billSides = small ? 5 : 7,
    iris = small ? 5 : 8,
    shank = small ? 3 : 5,
    feathers = small ? 4 : 6,
    tail = small ? 2 : 4;
  const folded: number[] = [],
    flying: number[] = [],
    pigment: number[] = [],
    pose: number[] = [],
    faces: number[] = [];
  const ink = new THREE.Color();
  // Signed wing span, leg weight, neck weight, amount of pied plumage.
  function vertex(p: Point, color: number, pale = 1, leg = 0, neck = 0, spread = p, wing = 0) {
    const index = folded.length / 3;
    folded.push(p[0] * 0.001, p[1] * 0.001, p[2] * 0.001);
    flying.push(spread[0] * 0.001, spread[1] * 0.001, spread[2] * 0.001);
    pose.push(wing, leg, neck, pale);
    ink.set(color);
    pigment.push(ink.r, ink.g, ink.b);
    return index;
  }
  function quad(a: number, b: number, c: number, d: number, reverse = false) {
    if (reverse) faces.push(a, c, b, a, d, c);
    else faces.push(a, b, c, a, c, d);
  }
  function join(a: number, b: number, n: number) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, a + j, b + j, b + i);
    }
  }
  // Profile from the small of the back through the full breast to the crown.
  // The two narrow opaline bands catch different parts of the street light.
  function ring(y: number, z: number, xRadius: number, depth: number, clr: number, neck = 0) {
    const start = folded.length / 3;
    for (let j = 0; j < ribs; j++) {
      const a = (j * 2 * Math.PI) / ribs;
      vertex([xRadius * Math.sin(a), y, z + Math.cos(a) * depth], clr, neck > 0 ? 0.8 : 1, 0, neck);
    }
    if (start) join(start - ribs, start, ribs);
  }
  ring(46, 1, 3, 4, 0x565964);
  ring(52, -7, 29, 43, 0x848692);
  ring(67, -12, 45, 81, 0xa6a6af);
  ring(92, -12, 53, 101, 0xabafb8);
  ring(117, -6, 51, 103, 0x838ca0);
  ring(138, 21, 45, 79, 0x5e6984);
  ring(148, 56, 40, 44, 0x62486e, 0.15);
  ring(161, 67, 33, 32, 0x2b8072, 0.4);
  ring(170, 74, 29, 28, 0x386064, 0.68);
  ring(181, 81, 29, 29, 0x42475e, 0.9);
  ring(200, 87, 33, 36, 0x424c61, 1);
  ring(217, 86, 27, 28, 0x535f76, 1);
  ring(225, 85, 16, 16, 0x636d80, 1);
  ring(228, 84, 0, 0, 0x687180, 1);
  // Beak and powdery cere.
  function bill(z: number, y: number, xRadius: number, h: number, color: number) {
    const start = folded.length / 3;
    for (let i = 0; i < billSides; i++) {
      const a = (i * Math.PI * 2) / billSides;
      vertex([xRadius * Math.cos(a), y + h * Math.sin(a), z], color, 0, 0, 1);
    }
    if (z > 110) join(start - billSides, start, billSides);
  }
  bill(110, 194, 14, 12, 0xd5cbc3);
  bill(127, 193, 11, 10, 0xf2e6db);
  bill(131, 190, 9, 7, 0x6d5051);
  bill(157, 184, 4, 5, 0x403749);
  bill(163, 179, 0, 0, 0x221e2a);
  for (const side of [-1, 1]) {
    // Eye rim, iris and pupil are inset concentrically. Their normal is
    // angled slightly forward to make the pupil readable from three quarters.
    let prev = -1;
    for (const [r, x, color] of [
      [6.8, 30, 0xfbc6a3],
      [5.3, 31.8, 0xcf6c34],
      [3.4, 32.2, 0x140f1b],
      [0, 33, 0x121219],
    ]) {
      const start = folded.length / 3;
      for (let i = 0; i < iris; i++) {
        const angle = (i * 2 * Math.PI) / iris,
          y = r * Math.cos(angle),
          z = r * Math.sin(angle) * side;
        vertex([(x - z * 0.36 - y * 0.17) * side, 203 + y, 100 + z], color, 0, 0, 1);
      }
      if (prev >= 0) join(prev, start, iris);
      prev = start;
    }
    // Corneal glint just over the dark upper rim of each pupil.
    const glint = vertex([33.3 * side, 204, 101], 0xfff7d9, 0, 0, 1);
    vertex([33.3 * side, 206, 100], 0xfff7d9, 0, 0, 1);
    vertex([33.4 * side, 204, 98.5], 0xf0eef3, 0, 0, 1);
    faces.push(glint, glint + 1, glint + 2);
    // Thin shanks and three toes. Incline the ankle back, leave the toes planted.
    function leg(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, r: number, blend: number) {
      const a = new THREE.Vector3(ax * side, ay, az),
        b = new THREE.Vector3(bx * side, by, bz);
      const line = b.clone().sub(a).normalize(),
        u = line
          .clone()
          .cross(new THREE.Vector3(1, 0, 0))
          .normalize(),
        v = line.clone().cross(u);
      const start = folded.length / 3;
      for (const p of [a, b]) {
        const size = p === a ? w : r;
        for (let i = 0; i < shank; i++) {
          const angle = (i * 2 * Math.PI) / shank,
            q = p
              .clone()
              .addScaledVector(u, size * Math.cos(angle))
              .addScaledVector(v, size * Math.sin(angle));
          vertex([q.x, q.y, q.z], p === a ? 0xe57764 : 0x9d4350, 0, side * (p === a ? blend : 1));
        }
      }
      join(start, start + shank, shank);
    }
    leg(19, 69, 1, 21, 29, -10, 6, 3.7, 0.17);
    leg(21, 30, -10, 22, 6, 1, 3.8, 3.3, 1);
    leg(22, 6, 1, 36, 2, 19, 3.2, 1.7, 1);
    leg(22, 6, 1, 17, 2, 26, 3.2, 1.7, 1);
    leg(22, 6, 1, 21, 2, -12, 3, 1.7, 1);

    // The trailing tail opens into a fan. A charcoal band crosses each feather.
    for (let i = 0; i < tail; i++) {
      const tip = 189 - (i * 16) / tail;
      let last = -1;
      for (const [t, color] of [
        [0, 0x768399],
        [0.55, 0x828ca3],
        [0.6, 0x303346],
        [0.9, 0x303449],
        [1, 0x72758b],
      ]) {
        const start = folded.length / 3;
        for (const j of [(i * 4) / tail, ((i + 1) * 4) / tail]) {
          const y = 101 + 13 * t - i * 1.8,
            z = -82 - (tip - 82) * t;
          vertex([side * j * (6 + 3 * t), y, z], color, 0.64, 0, 0, [side * j * (6 + 14 * t), y - 15 * t, z]);
        }
        if (last >= 0) quad(last, last + 1, start + 1, start, side < 0);
        last = start;
      }
    }
    // Each wing rolls down around the rib cage when folded. Lay the two bars
    // across its coverts, with tapered, separated primary feathers at the tip.
    function wing(t: number, v: number, color: number, pale: number) {
      const round = Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 2)),
        h = Math.min(1, t * 7 + 0.48),
        s = Math.max(0, (t - 0.34) / 0.66);
      const x = (34 + 27 * round) * h * (1 - 0.4 * s) + 5 * Math.sin(t * 4.9);
      const y = 112 + (0.5 - v) * -84 * h * (1 - 0.8 * s) + 8 * Math.sin(t * 4);
      const z = 65 - 222 * t - 12 * v - 11 * (1 - round) + 5 * Math.sin(v * 5.5);
      const wx = 28 + 314 * t,
        wy = 139 + 12 * Math.sin(t * 3.3) - 10 * v;
      const wz = 71 + 29 * Math.sin(t * 4.9) - 91 * Math.pow(t, 4) - v * (135 + 32 * Math.sin(t * 3.1)) * (1 - Math.pow(t, 5));
      return vertex([side * x, y, z], color, pale, 0, 0, [side * wx, wy, wz], side * t);
    }
    let last = -1;
    for (const [t, color, fade] of [
      [0, 0x788396, 1],
      [0.075, 0x9ba4b8, 1],
      [0.135, 0xabb2bf, 1],
      [0.305, 0xb9bdc9, 1],
      [0.32, 0x3b425b, 0.68],
      [0.39, 0x394058, 0.68],
      [0.4, 0xa5b0c2, 1],
      [0.47, 0xb2b8c7, 1],
      [0.48, 0x383e57, 0.68],
      [0.56, 0x414760, 0.68],
      [0.57, 0x80869b, 0.85],
      [0.69, 0x5a647b, 0.8],
    ]) {
      const start = folded.length / 3;
      for (let j = 0; j <= feathers; j++) wing(t, j / feathers, color, fade);
      if (last >= 0) for (let j = 0; j < feathers; j++) quad(last + j, start + j, start + j + 1, last + j + 1, side < 0);
      last = start;
    }
    for (let i = 0; i < feathers; i++) {
      const tip = 0.99 - 0.205 * Math.pow(i / (feathers - 1), 2),
        base = i / feathers,
        fin = (i + 1) / feathers;
      const a = wing(tip, base + 0.009, 0x32394f, 0.65),
        b = wing(tip - 0.025, fin - 0.008, 0x485169, 0.69);
      quad(last + i, a, b, last + i + 1, side < 0);
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(flying, 3));
  geo.computeVertexNormals();
  geo.setAttribute('aFlight', geo.getAttribute('position'));
  geo.setAttribute('aFlightNormal', geo.getAttribute('normal'));
  geo.deleteAttribute('normal');
  geo.setAttribute('position', new THREE.Float32BufferAttribute(folded, 3));
  geo.computeVertexNormals();
  geo.setAttribute('aPigment', new THREE.Float32BufferAttribute(pigment, 3));
  geo.setAttribute('aPose', new THREE.Float32BufferAttribute(pose, 4));
  return geo;
}
