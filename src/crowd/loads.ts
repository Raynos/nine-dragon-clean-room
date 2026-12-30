// A rope hangs from each end of the bamboo. Simulate the horizontal
// displacement from each moving attachment in world space, so a turn,
// a sudden stop and the sway of a shoulder all reach the baskets.
import { Quaternion, Vector3 } from 'three/webgpu';

const LENGTH = .72, K = 9.81 / LENGTH, MAX = .17;
const attachment = new Vector3(), shift = new Vector3(), inverse = new Quaternion();

class Load {
  private ax = 0; private az = 0;
  private x = 0; private z = 0;
  private vx = 0; private vz = 0;
  private samples = 0;
  private readonly frequency: number;
  constructor(private readonly drag: number) {
    this.frequency = Math.sqrt(K - drag * drag);
  }

  private advance(ax: number, az: number, dt: number): void {
    if (dt <= 0) return;
    const dx = ax - this.ax, dz = az - this.az;
    this.ax = ax; this.az = az;
    if (!this.samples || dt > .2 || dx * dx + dz * dz > .5 ** 2) {
      this.samples = 1; this.vx = this.vz = this.x = this.z = 0;
      return;
    }
    // A carrier entering view is already moving at the observed speed.
    const ux = dx / dt, uz = dz / dt;
    if (this.samples === 1) {
      this.samples = 2; this.vx = ux; this.vz = uz;
      return;
    }
    // Exact damped oscillator over one frame of constant support velocity.
    // Keep absolute velocity across frames, including a change of direction.
    const { x, z, frequency: w, drag } = this, vx = this.vx - ux, vz = this.vz - uz;
    const decay = Math.exp(-drag * dt), a = Math.cos(w * dt) * decay, b = Math.sin(w * dt) * decay / w;
    this.x = (a + drag * b) * x + b * vx;
    this.z = (a + drag * b) * z + b * vz;
    this.vx = (a - drag * b) * vx - K * b * x + ux;
    this.vz = (a - drag * b) * vz - K * b * z + uz;
    // On a very sharp turn the straps go taut against the side of the load.
    const r = Math.hypot(this.x, this.z);
    if (r > MAX) {
      this.x *= MAX / r; this.z *= MAX / r;
      const out = Math.max(0, ((this.vx - ux) * this.x + (this.vz - uz) * this.z) / (MAX * MAX));
      this.vx -= this.x * out; this.vz -= this.z * out;
    }
  }

  at(p: Vector3, q: Quaternion, end: number, dt: number, out: number[], index: number): void {
    attachment.set(0, -.033, end).applyQuaternion(q).add(p);
    this.advance(attachment.x, attachment.z, dt);
    const drop = Math.sqrt(LENGTH * LENGTH - this.x * this.x - this.z * this.z);
    shift.set(this.x, -drop, this.z).applyQuaternion(inverse.copy(q).invert());
    out[index] = shift.x; out[index + 1] = shift.z;
  }
}

export class Baskets {
  private readonly greens = new Load(1.32);
  private readonly oranges = new Load(1.10);
  private readonly pair = [0, 0, 0, 0];
  offset(p: Vector3, q: Quaternion, dt: number): readonly number[] {
    this.greens.at(p, q, .74, dt, this.pair, 0);
    this.oranges.at(p, q, -.74, dt, this.pair, 2);
    return this.pair;
  }
}
