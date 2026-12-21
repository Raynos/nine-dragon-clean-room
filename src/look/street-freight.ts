// The ropeway through S1. Two service cars on a continuous cable, entirely
// above the footbridge. The passenger railway runs outside this street.
import { streetSoffit } from './street-soffit';
import type * as THREE from 'three/webgpu';
import { Geo, S, V3, xform, type Look, type KitChunk } from './index';

const X = -82, LINE = 12.91, FLOOR = 10.29;
const IRON = 0x504b47, RUBBER = 0x242321, MINT = 0x246b68, OCHRE = 0xb87829;

function portals(look: Look, chunk: KitChunk, g: Geo, small: Geo, Y: number): void {
  for (const out of [1, -1]) {
    const z = out === 1 ? -33 : -24, yaw = out === 1 ? 0 : Math.PI;
    g.at(X, 10, z, yaw);
    // Tunnel reveals. The car is entirely behind the mouth before it cycles.
    g.hex(0x42382f).surf(S.concrete, true)
      .box(4.4, 0.25, 4, 0, -0.125, -2)
      .box(4.4, 0.21, 4, 0, 3.3, -2)
      .box(4.42, 3.2, 0.16, 0, 1.6, -4);
    for (const a of [-1, 1]) {
      g.hex(0x473f35).surf(S.concrete, true).box(0.18, 3.2, 4.1, a * 2.1, 1.6, -2);
      g.hex(IRON).surf(S.paintedMetal).box(0.22, 3.28, 0.36, a * 1.92, 1.5, 0);
      for (let i = 0; i < 6; i++) {
        g.hex(i % 2 ? 0xd4a840 : 0x242222).box(0.218, 0.28, 0.035, a * 1.92, i * 0.28 + 0.14, 0.185);
      }
      for (let k = 0; k < 3; k++) {
        const u = -k * 1.31;
        g.hex(IRON).surf(S.bareMetal).box(0.14, 3.2, 0.19, a * 1.81, 1.61, u);
        g.color(0.78, 1.9, 2.7).surf(S.emissive).box(0.09, 0.79, 0.09, a * 1.73, 1.63, u + 0.12);
      }
    }
    g.hex(IRON).surf(S.bareMetal).box(4.9, 0.22, 0.39, 0, 0, 0.078);
    g.pop();
    look.sign(chunk, 'freight', xform(X, Y + 9.52, z + out * 0.28, yaw), 0.6, { lamp: false });
    look.lamp({ x: X, y: Y + 11.15, z: z + out * 0.88, r: 0.26, g: 0.75, b: 1, radius: 6.1, power: 22 });
  }
  for (const side of [-1, 1]) {
    const x = X + side * 0.44;
    small.hex(0x74634e).surf(S.bareMetal).cyl(0.059, 0.059, 16.9, 7, x, LINE, -36.95, 'z', false);
    for (let z = -36.5; z < -20; z += 1.38) small.box(0.087, 0.23, 0.084, x, LINE + 0.19, z);
  }
}

function car(look: Look, cab: boolean): THREE.Group {
  const g = new Geo(), moving = look.kit.chunk(), paint = cab ? MINT : OCHRE;
  // Local +Z is the direction of travel. Rounded chamfers on the cab's
  // shoulders, raised belt, rubber isolation buffers and a ribbed undertray.
  g.hex(IRON).surf(S.bareMetal).box(1.69, 0.17, 3.12, 0, 0.09, 0);
  g.hex(paint).surf(S.paintedMetal).box(1.92, 0.68, 3.06, 0, 0.54, 0)
    .box(1.86, 1.16, 3.01, 0, 1.42, 0);
  g.hex(0x302f2a).surf(S.rubber).box(2, 0.081, 3.19, 0, 0.27, 0);
  g.hex(0xe0c08c).surf(S.paintedMetal).box(1.96, 0.115, 3.15, 0, 0.7, 0);
  g.hex(IRON).surf(S.bareMetal).box(1.98, 0.088, 3.09, 0, 1.976, 0);
  for (let z = -1.38; z < 1.46; z += 0.35) g.box(1.55, 0.055, 0.052, 0, -0.015, z);
  for (const side of [-1, 1]) {
    const yaw = side * Math.PI / 2;
    g.at(side * 0.93, 0, 0, yaw);
    g.hex(0xa19b88).surf(S.corrugated).at(0, 2.05, -0.07, 0, -0.76).box(3.02, 0.091, 0.29).pop();
    // Sliding door and the glazed part of the cab, or a shuttered parcel bay.
    for (const u of [-0.73, 0.73]) {
      g.hex(RUBBER).surf(S.rubber).box(1.31, 0.87, 0.045, u, 1.372, 0.016);
      if (cab) {
        g.color(2.15, 1.32, 0.53).surf(S.emissive).box(1.23, 0.76, 0.042, u, 1.372, 0.029);
        g.hex(IRON).surf(S.bareMetal).box(0.04, 0.76, 0.05, u, 1.372, 0.071).box(1.24, 0.043, 0.04, u, 1.598, 0.07);
        // The driver's silhouette and shoulder harness against the lit cab.
        if (u * side < 0) {
          g.hex(0x312e27).surf(S.rubber).sphere(0.13, u - 0.25, 1.348, 0.095, 7, 4, 1.09, 0.89, 0.49);
          g.cyl(0.19, 0.126, 0.262, 7, u - 0.235, 0.979, 0.096);
        }
      } else {
        g.hex(0x9d6731).surf(S.corrugated).box(1.24, 0.8, 0.054, u, 1.37, 0.035);
        g.hex(0xe1c58f).surf(S.paper).box(0.22, 0.16, 0.045, u + 0.37, 1.55, 0.069);
        for (const k of [-1, 1]) g.hex(IRON).surf(S.bareMetal).box(0.046, 0.95, 0.051, u + k * 0.44, 1.35, 0.085);
      }
      g.hex(0xb7935c).surf(S.gold).box(0.16, 0.061, 0.042, u * 0.36, 0.84, 0.067);
    }
    g.color(0.52, 2.18, 2.6).surf(S.emissive).box(2.73, 0.05, 0.04, 0, 0.616, 0.057);
    g.pop();
    for (const z of [-1, 1]) {
      const x = side * 0.64;
      g.hex(RUBBER).surf(S.rubber).box(0.27, 0.19, 0.139, x, 0.48, z * 1.525);
      g.color(z === 1 ? 3.5 : 1.86, z === 1 ? 2.61 : 0.08, z === 1 ? 1.18 : 0.04).surf(S.emissive)
        .box(0.219, 0.112, 0.066, x, 0.49, z * 1.58);
      g.hex(IRON).surf(S.bareMetal).tube([V3(0, 2.1, z * 0.56), V3(side * 0.438, 2.54, z * 0.75)], 0.077, 5);
      g.cyl(0.128, 0.128, 0.159, 8, side * 0.437 - 0.077, 2.51, z * 0.75, 'x');
    }
    if (cab) {
      g.hex(RUBBER).surf(S.rubber).box(1.64, 0.92, 0.05, 0, 1.37, 1.516 * side);
      g.color(1.7, 1.12, 0.62).surf(S.emissive).box(1.54, 0.79, 0.05, 0, 1.37, 1.534 * side);
      g.hex(IRON).surf(S.bareMetal).box(0.065, 0.83, 0.058, 0, 1.37, 1.552 * side);
    }
  }
  g.hex(0x7f7264).surf(S.bareMetal).box(1.63, 0.2, 3, 0, 2.042, 0);
  moving.addGeo(g);
  const object = moving.build();
  object.name = cab ? 'ropeway-driver' : 'ropeway-freight';
  object.traverse(o => {
    o.userData.moving = true;
    o.castShadow = false;
    if (look.tier.name !== 'phone') o.layers.enable(3);
  });
  return object;
}

/** A loop of service cars running at 3.2 m/s behind both tunnel mouths. */
export function freight(look: Look, chunk: KitChunk, g: Geo, small: Geo, Y: number, root: THREE.Group) {
  portals(look, chunk, g, small, Y);
  const fan = streetSoffit(look, g, small, Y, root);
  const cars = [car(look, true), car(look, false)];
  root.add(...cars);
  return (time: number) => {
    fan(time);
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i], u = ((time * 3.2 - i * 3.6 + 20.7) % 47) - 23.5;
      c.visible = Math.abs(u) < 6.23;
      c.position.set(X, FLOOR, -28.5 + u);
      c.rotation.z = Math.sin(time * 1.41 + 0.26 * i) * 0.009;
    }
  };
}
