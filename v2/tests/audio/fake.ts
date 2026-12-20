// A strict stand-in for Web Audio: it throws where real browsers throw (numbers that are not finite, times before
// zero, ramps to nothing, a second start) and counts connected nodes, so a leak shows.

export const count = { live: 0, created: 0, maxParamEvents: 0 };
/** every error the fake raised - the engine swallows them, so collect them here */
export const errors: string[] = [];
function fail(e: Error): never {
  errors.push(e.message);
  throw e;
}

class FakeParam {
  value: number;
  events = 0;
  constructor(v: number) {
    this.value = v;
  }
  private ev(v: number, t: number): this {
    if (!Number.isFinite(v)) fail(new TypeError(`non-finite param value ${v}`));
    if (!Number.isFinite(t) || t < 0) fail(new RangeError(`bad time ${t}`));
    this.events++;
    if (this.events > count.maxParamEvents) count.maxParamEvents = this.events;
    return this;
  }
  setValueAtTime(v: number, t: number) {
    return this.ev(v, t);
  }
  linearRampToValueAtTime(v: number, t: number) {
    return this.ev(v, t);
  }
  exponentialRampToValueAtTime(v: number, t: number) {
    if (v === 0 || !(Math.abs(v) > 0)) fail(new RangeError('exponential ramp to 0'));
    return this.ev(v, t);
  }
  /** where it was last sent */
  target: number | null = null;
  setTargetAtTime(v: number, t: number, tc: number) {
    if (!(tc > 0) || !Number.isFinite(tc)) fail(new RangeError(`bad timeConstant ${tc}`));
    this.target = v;
    return this.ev(v, t);
  }
  cancelScheduledValues(t: number) {
    if (!Number.isFinite(t) || t < 0) fail(new RangeError('bad cancel time'));
    return this;
  }
}

class FakeNode {
  private outs = 0;
  numberOfOutputs = 1;
  constructor(public context: FakeCtx) {
    count.created++;
  }
  connect(dest: unknown) {
    if (!dest) fail(new TypeError('connect to nothing'));
    if (this.outs === 0) count.live++;
    this.outs++;
    return dest;
  }
  disconnect() {
    if (this.outs > 0) count.live--;
    this.outs = 0;
  }
}

export class FakeSource extends FakeNode {
  started = false;
  stopped = false;
  from = 0;
  onended: (() => void) | null = null;
  start(t = 0, offset?: number) {
    if (this.started) fail(new Error('InvalidStateError: start twice'));
    if (!Number.isFinite(t) || t < 0) fail(new RangeError('bad start'));
    if (offset !== undefined && (!Number.isFinite(offset) || offset < 0)) fail(new RangeError('bad offset'));
    this.started = true;
    this.from = offset ?? 0;
    this.context.started.push(this);
  }
  stop(t = 0) {
    if (!this.started) fail(new Error('InvalidStateError: stop before start'));
    if (!Number.isFinite(t) || t < 0) fail(new RangeError('bad stop'));
    this.stopped = true;
  }
}

class FakeOsc extends FakeSource {
  type = 'sine';
  frequency = new FakeParam(440);
  detune = new FakeParam(0);
}
export class FakeBufSrc extends FakeSource {
  buffer: FakeBuffer | null = null;
  loop = false;
  playbackRate = new FakeParam(1);
}
export class FakeGain extends FakeNode {
  gain = new FakeParam(1);
}
class FakeFilter extends FakeNode {
  type = 'lowpass';
  frequency = new FakeParam(350);
  Q = new FakeParam(1);
  gain = new FakeParam(0);
  detune = new FakeParam(0);
}
class FakePanner extends FakeNode {
  pan = new FakeParam(0);
}
class FakeDelay extends FakeNode {
  delayTime = new FakeParam(0);
}
class FakeConvolver extends FakeNode {
  buffer: FakeBuffer | null = null;
  normalize = true;
}
class FakeShaper extends FakeNode {
  curve: Float32Array | null = null;
  oversample = 'none';
}
class FakeComp extends FakeNode {
  threshold = new FakeParam(-24);
  knee = new FakeParam(30);
  ratio = new FakeParam(12);
  attack = new FakeParam(0.003);
  release = new FakeParam(0.25);
}
export class FakeBuffer {
  private data: Float32Array[];
  constructor(public numberOfChannels: number, public length: number, public sampleRate: number) {
    if (length <= 0) fail(new Error('NotSupportedError: zero-length buffer'));
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration() {
    return this.length / this.sampleRate;
  }
  getChannelData(c: number) {
    return this.data[c];
  }
}

/** the context the engine made last, and every clip started on it */
export const made: { ctx: FakeCtx | null } = { ctx: null };

export class FakeCtx {
  currentTime = 0;
  started: FakeSource[] = [];
  sampleRate = 44100; // never assume 48 kHz
  state: string = 'suspended';
  destination: FakeNode;
  onstatechange: (() => void) | null = null;
  constructor() {
    this.destination = new FakeNode(this);
    made.ctx = this;
  }
  resume() {
    this.state = 'running';
    this.onstatechange?.();
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
  createGain() {
    return new FakeGain(this);
  }
  createOscillator() {
    return new FakeOsc(this);
  }
  createBufferSource() {
    return new FakeBufSrc(this);
  }
  createBiquadFilter() {
    return new FakeFilter(this);
  }
  createStereoPanner() {
    return new FakePanner(this);
  }
  createDelay() {
    return new FakeDelay(this);
  }
  createConvolver() {
    return new FakeConvolver(this);
  }
  createWaveShaper() {
    return new FakeShaper(this);
  }
  createDynamicsCompressor() {
    return new FakeComp(this);
  }
  createBuffer(ch: number, len: number, sr: number) {
    return new FakeBuffer(ch, len, sr);
  }
}
