import { Quaternion, Vector3, type Object3D } from 'three/webgpu';

/** A short, taut handle with a heavy load. Length is from the glove to
 * the centre of mass. The hand can turn about the wire freely. */
export function suspended(grip: Object3D, load: Object3D, length: number): (dt: number) => void {
  const gravity = 9.81 / length, drag = 1.6, frequency = Math.sqrt(gravity - drag * drag);
  const reach = length * Math.sin(.13), down = new Vector3(0, -1, 0), turn = new Quaternion();
  const now = new Vector3(), was = new Vector3(), axis = new Vector3();
  let here = false, x = 0, z = 0, vx = 0, vz = 0;
  return (dt = 0) => {
    grip.getWorldPosition(now);
    grip.getWorldQuaternion(load.quaternion).invert();
    if (!here || dt > .18 || now.distanceToSquared(was) > .16) {
      here = true; x = z = vx = vz = 0;
    } else if (dt > 0) {
      // Solve the damped pendulum at small angles for a linear hand path
      // over this picture. Keep the load's velocity in world coordinates
      // so that a sudden stop sends the mass past the hand.
      const ax = (now.x - was.x) / dt, az = (now.z - was.z) / dt;
      const u = vx - ax, v = vz - az, decay = Math.exp(-drag * dt);
      const c = decay * Math.cos(frequency * dt), s = decay * Math.sin(frequency * dt) / frequency;
      vx = ax + (c - drag * s) * u - gravity * s * x;
      vz = az + (c - drag * s) * v - gravity * s * z;
      x = (c + drag * s) * x + s * u;
      z = (c + drag * s) * z + s * v;
      // The closed fingers check a large swing, especially when he
      // lowers the pail at the end of the exchange.
      const distance = Math.hypot(x, z);
      if (distance > reach) {
        x *= reach / distance; z *= reach / distance;
        const outward = Math.max(0, (vx - ax) * x + (vz - az) * z) / (reach * reach);
        vx -= outward * x; vz -= outward * z;
      }
    }
    was.copy(now);
    axis.set(x, -Math.sqrt(length * length - x * x - z * z), z).multiplyScalar(1 / length);
    load.quaternion.multiply(turn.setFromUnitVectors(down, axis));
  };
}
