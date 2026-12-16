const MOODS = {
  silence: {
    notes: [55, 82.41, 110],
    pad: 0,
    air: 0,
    filter: 320,
    airFilter: 700,
    lfo: 0.05,
    lfoDepth: 0.02,
  },
  title: {
    notes: [55, 82.41, 110],
    pad: 0.042,
    air: 0,
    filter: 360,
    airFilter: 900,
    lfo: 0.07,
    lfoDepth: 0.08,
  },
  city: {
    notes: [49, 73.42, 98],
    pad: 0.048,
    air: 0.045,
    filter: 460,
    airFilter: 1300,
    lfo: 0.1,
    lfoDepth: 0.08,
  },
  brain: {
    notes: [58.27, 87.31, 116.54],
    pad: 0.05,
    air: 0.012,
    filter: 330,
    airFilter: 2200,
    lfo: 0.9,
    lfoDepth: 0.14,
  },
  room: {
    notes: [65.41, 98, 130.81],
    pad: 0.026,
    air: 0,
    filter: 420,
    airFilter: 1100,
    lfo: 0.08,
    lfoDepth: 0.05,
  },
  mind: {
    notes: [73.42, 110, 146.83],
    pad: 0.04,
    air: 0.022,
    filter: 950,
    airFilter: 2600,
    lfo: 0.06,
    lfoDepth: 0.09,
  },
  story: {
    notes: [65.41, 98, 164.81],
    pad: 0.045,
    air: 0.03,
    filter: 1050,
    airFilter: 2900,
    lfo: 0.18,
    lfoDepth: 0.12,
  },
  tension: {
    notes: [61.74, 92.5, 123.47],
    pad: 0.048,
    air: 0.032,
    filter: 1300,
    airFilter: 3400,
    lfo: 1.7,
    lfoDepth: 0.14,
  },
  finale: {
    notes: [65.41, 98, 164.81],
    pad: 0.042,
    air: 0,
    filter: 800,
    airFilter: 2400,
    lfo: 0.06,
    lfoDepth: 0.06,
  },
  ending: {
    notes: [55, 82.41, 130.81],
    pad: 0.036,
    air: 0,
    filter: 520,
    airFilter: 1300,
    lfo: 0.05,
    lfoDepth: 0.05,
  },
  fail: {
    notes: [46.25, 69.3, 92.5],
    pad: 0.044,
    air: 0,
    filter: 300,
    airFilter: 800,
    lfo: 0.16,
    lfoDepth: 0.12,
  },
  free: {
    notes: [73.42, 110, 164.81],
    pad: 0.02,
    // No noise layer after the implant is gone: the room should feel empty,
    // not hiss like a detuned television.
    air: 0,
    filter: 620,
    airFilter: 950,
    lfo: 0.05,
    lfoDepth: 0.02,
  },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.pads = [];
    this.padGain = null;
    this.padFilter = null;
    this.tremolo = null;
    this.airGain = null;
    this.airFilter = null;
    this.lfo = null;
    this.lfoDepth = null;
    this.currentMood = "silence";
    this.muted = false;
    this.volume = 0.7;
    this.noiseBuffer = null;
    this.buzzNodes = null;
    this.presenceNodes = null;
    this.heartbeatTimer = null;
    this.heartbeatTimeout = null;
    this.heartbeatInterval = 900;
    this.heartbeatVolume = 1;
    this.noiseSources = new Set();
    this.breathTimers = new Set();
  }

  async unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;

    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -20;
    this.compressor.knee.value = 20;
    this.compressor.ratio.value = 5;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.3;
    this.master.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    this.noiseBuffer = this._makeNoise(2);
    this._buildAmbient();
    this.setMood("silence", 0.1);
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  _makeNoise(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _buildAmbient() {
    const ctx = this.ctx;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.0001;
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 400;
    this.padFilter.Q.value = 0.7;
    this.tremolo = ctx.createGain();
    this.tremolo.gain.value = 0.9;

    this.padFilter.connect(this.tremolo);
    this.tremolo.connect(this.padGain);
    this.padGain.connect(this.master);

    const oscSpecs = [
      { type: "sine", gain: 0.5, detune: -4 },
      { type: "triangle", gain: 0.22, detune: 5 },
      { type: "sine", gain: 0.3, detune: 0 },
    ];
    const initial = MOODS.silence.notes;
    this.pads = oscSpecs.map((spec, i) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.value = initial[i];
      osc.detune.value = spec.detune;
      const gain = ctx.createGain();
      gain.gain.value = spec.gain;
      osc.connect(gain);
      gain.connect(this.padFilter);
      osc.start();
      return { osc, gain, spec };
    });

    this.lfo = ctx.createOscillator();
    this.lfo.type = "sine";
    this.lfo.frequency.value = 0.08;
    this.lfoDepth = ctx.createGain();
    this.lfoDepth.gain.value = 0.05;
    this.lfo.connect(this.lfoDepth);
    this.lfoDepth.connect(this.tremolo.gain);
    this.lfo.start();

    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer;
    air.loop = true;
    this.airFilter = ctx.createBiquadFilter();
    this.airFilter.type = "bandpass";
    this.airFilter.frequency.value = 900;
    this.airFilter.Q.value = 0.45;
    this.airGain = ctx.createGain();
    this.airGain.gain.value = 0.0001;
    air.connect(this.airFilter);
    this.airFilter.connect(this.airGain);
    this.airGain.connect(this.master);
    air.start();
  }

  setMood(name, fade = 2.2) {
    if (!this.ctx) return;
    if (name === "silence") {
      this.silenceAmbient(fade);
      return;
    }
    const mood = MOODS[name];
    if (!mood) return;
    this.currentMood = name;
    const t = this.ctx.currentTime;
    const ramp = Math.max(0.05, fade);

    this.pads.forEach(({ osc, gain, spec }, i) => {
      osc.frequency.setTargetAtTime(mood.notes[i] || mood.notes[0], t, ramp / 3);
      gain.gain.setTargetAtTime(spec.gain, t, ramp / 4);
    });
    this.padGain.gain.setTargetAtTime(mood.pad, t, ramp / 3);
    this.airGain.gain.setTargetAtTime(mood.air, t, ramp / 3);
    this.padFilter.frequency.setTargetAtTime(mood.filter, t, ramp / 3);
    this.airFilter.frequency.setTargetAtTime(mood.airFilter, t, ramp / 3);
    this.lfo.frequency.setTargetAtTime(mood.lfo, t, ramp / 3);
    this.lfoDepth.gain.setTargetAtTime(mood.lfoDepth, t, ramp / 3);
  }

  // Silence is not a mood that fades asymptotically toward a tiny value. It is
  // an exact cut to zero, so no residual air/noise layer can read as static.
  silenceAmbient(fade = 0.15) {
    if (!this.ctx || !this.padGain || !this.airGain) return;
    this.currentMood = "silence";
    const t = this.ctx.currentTime;
    const ramp = Math.max(0.03, fade);
    const toZero = (param) => {
      const value = param.value;
      param.cancelScheduledValues(t);
      param.setValueAtTime(value, t);
      param.linearRampToValueAtTime(0, t + ramp);
    };
    toZero(this.padGain.gain);
    toZero(this.airGain.gain);
  }

  // Stop every currently sounding noise burst and cancel breath cycles that
  // have not fired yet. Used when Atros is removed so nothing hisses after it.
  stopAllNoise({ fade = 0.04 } = {}) {
    if (!this.ctx) return;
    this._clearBreathTimers();
    const t = this.ctx.currentTime;
    const stopAt = t + Math.max(0.02, fade) + 0.03;
    for (const { src, g } of this.noiseSources) {
      try {
        const value = Math.max(0.0001, g.gain.value);
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(value, t);
        g.gain.exponentialRampToValueAtTime(0.0001, stopAt - 0.01);
        src.stop(stopAt);
      } catch {
        /* the source may already have ended */
      }
    }
    this.noiseSources.clear();
  }

  _scheduleBreath(fn, ms) {
    const id = setTimeout(() => {
      this.breathTimers.delete(id);
      fn();
    }, ms);
    this.breathTimers.add(id);
  }

  _clearBreathTimers() {
    this.breathTimers.forEach((id) => clearTimeout(id));
    this.breathTimers.clear();
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  _tone({
    freq = 440,
    endFreq = null,
    type = "sine",
    dur = 0.25,
    gain = 0.08,
    attack = 0.005,
    release = null,
    filterType = null,
    filterFreq = null,
    filterEnd = null,
    pan = 0,
  } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);

    let node = osc;
    if (filterType && filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(filterFreq, t);
      if (filterEnd) f.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
      node.connect(f);
      node = f;
    }
    node.connect(g);
    let out = g;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    out.connect(this.master);

    const rel = release ?? Math.min(0.35, dur * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    osc.start(t);
    osc.stop(t + dur + rel + 0.03);
  }

  _noise({
    dur = 0.25,
    gain = 0.06,
    type = "highpass",
    freq = 1200,
    endFreq = null,
    q = 0.7,
    attack = 0.005,
    pan = 0,
  } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    src.connect(f);
    f.connect(g);
    let out = g;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    out.connect(this.master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const entry = { src, g };
    this.noiseSources.add(entry);
    src.onended = () => this.noiseSources.delete(entry);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  sfx(name, opts = {}) {
    if (!this.ctx) return;
    switch (name) {
      case "click":
        this._tone({ freq: 1500, endFreq: 900, type: "sine", dur: 0.035, gain: 0.022 });
        break;
      case "select":
        this._tone({ freq: 420, endFreq: 760, type: "triangle", dur: 0.1, gain: 0.05 });
        this._tone({ freq: 840, endFreq: 1120, type: "sine", dur: 0.14, gain: 0.02, attack: 0.01 });
        break;
      case "grow":
        this._tone({ freq: 280, endFreq: 620, type: "sine", dur: 0.32, gain: 0.045, attack: 0.03 });
        this._tone({ freq: 560, endFreq: 1240, type: "triangle", dur: 0.28, gain: 0.018, attack: 0.05 });
        this._noise({ type: "bandpass", freq: 600, endFreq: 2400, dur: 0.42, gain: 0.012, q: 1.4 });
        break;
      case "shrink":
        this._tone({ freq: 560, endFreq: 210, type: "sine", dur: 0.38, gain: 0.05, attack: 0.02 });
        this._tone({ freq: 280, endFreq: 130, type: "triangle", dur: 0.34, gain: 0.016, attack: 0.03 });
        break;
      case "snip":
        this._noise({ type: "highpass", freq: 3400, endFreq: 1400, dur: 0.1, gain: 0.16 });
        this._tone({ freq: 2900, endFreq: 1300, type: "square", dur: 0.09, gain: 0.028, filterType: "highpass", filterFreq: 800 });
        this._tone({ freq: 105, endFreq: 48, type: "sine", dur: 0.32, gain: 0.09, attack: 0.005 });
        break;
      case "page":
        this._noise({ type: "bandpass", freq: 2100, endFreq: 850, dur: 0.2, gain: 0.014, q: 0.9 });
        break;
      case "key":
        this._noise({ type: "highpass", freq: 1900 + Math.random() * 900, dur: 0.028, gain: 0.012, attack: 0.002 });
        break;
      case "breath":
        this._breath(opts.duration ?? 4, opts.intensity ?? 0.032);
        break;
      case "gasp":
        this._noise({ type: "bandpass", freq: 820, endFreq: 420, dur: 0.34, gain: 0.05, q: 1.2, attack: 0.03 });
        this._tone({ freq: 210, endFreq: 130, type: "sine", dur: 0.34, gain: 0.024, attack: 0.02 });
        break;
      case "sheets":
        this._sheets(opts.duration ?? 1.1);
        break;
      case "footstep":
        this._footstep(opts.surface ?? "wood");
        break;
      case "footsteps":
        this._footsteps(opts.duration ?? 2.4, opts.interval ?? 0.48, opts.surface ?? "wood");
        break;
      case "door":
        this._door();
        break;
      case "drawer":
        this._noise({ type: "bandpass", freq: 420, endFreq: 720, dur: 0.42, gain: 0.028, q: 0.7, attack: 0.04 });
        this._tone({ freq: 96, endFreq: 78, type: "sine", dur: 0.24, gain: 0.04 });
        break;
      case "zip":
        this._noise({ type: "highpass", freq: 2600, endFreq: 1900, dur: 0.38, gain: 0.026, attack: 0.02 });
        break;
      case "glass":
        this._tone({ freq: 1760, endFreq: 1320, type: "sine", dur: 0.14, gain: 0.022, attack: 0.004 });
        break;
      case "pickup":
        this._tone({ freq: 330, endFreq: 190, type: "triangle", dur: 0.1, gain: 0.024, attack: 0.004 });
        this._noise({ type: "bandpass", freq: 900, endFreq: 420, dur: 0.12, gain: 0.012, q: 1.2 });
        break;
      case "drink":
        this._drink();
        break;
      case "eat":
        this._eat();
        break;
      case "crack":
        this._noise({ type: "highpass", freq: 4200, endFreq: 900, dur: 0.11, gain: 0.13 });
        this._tone({ freq: 145, endFreq: 52, type: "square", dur: 0.27, gain: 0.045, filterType: "lowpass", filterFreq: 700 });
        break;
      case "paralysis": {
        const dur = opts.duration ?? 2.2;
        this._tone({ freq: 64, endFreq: 41, type: "sawtooth", dur, gain: 0.035, filterType: "lowpass", filterFreq: 380, attack: 0.08 });
        // Keep the pressure low and dark; a bright noise sweep reads as static.
        this._noise({ type: "bandpass", freq: 1400, endFreq: 520, dur, gain: 0.012, q: 1.8, attack: 0.2 });
        for (let i = 0; i < 5; i++) {
          setTimeout(() => this._tone({
            freq: 900 + i * 130,
            endFreq: 120,
            type: "square",
            dur: 0.09,
            gain: 0.02,
            filterType: "lowpass",
            filterFreq: 1800,
          }), 220 + i * 260);
        }
        break;
      }
      case "engine":
        this._engine(opts.duration ?? 5.8);
        break;
      case "pedal":
        this._pedal(opts.duration ?? 5.5);
        break;
      case "upload":
        [523.25, 783.99].forEach((f, i) => {
          setTimeout(() => this._tone({ freq: f, type: "sine", dur: 0.32, gain: 0.04, attack: 0.012, release: 0.5 }), i * 130);
        });
        this._noise({ type: "bandpass", freq: 1800, endFreq: 600, dur: 0.45, gain: 0.012, q: 1.2 });
        break;
      case "success":
        [392, 523.25, 659.25].forEach((f, i) => {
          setTimeout(() => this._tone({ freq: f, type: "sine", dur: 0.55, gain: 0.035, attack: 0.02, release: 0.7 }), i * 150);
        });
        break;
      case "error":
        this._tone({ freq: 130, endFreq: 82, type: "sawtooth", dur: 0.5, gain: 0.045, filterType: "lowpass", filterFreq: 700 });
        this._tone({ freq: 262, endFreq: 196, type: "square", dur: 0.18, gain: 0.016 });
        setTimeout(() => this._tone({ freq: 196, endFreq: 147, type: "square", dur: 0.18, gain: 0.014 }), 150);
        break;
      case "zap":
        this._tone({ freq: 1400, endFreq: 120, type: "square", dur: 0.16, gain: 0.028, filterType: "lowpass", filterFreq: 2000 });
        this._noise({ type: "bandpass", freq: 2200, endFreq: 400, dur: 0.22, gain: 0.02, q: 2 });
        break;
      case "whoosh":
        this._noise({ type: "bandpass", freq: 240, endFreq: 1100, dur: 0.7, gain: 0.038, q: 0.8 });
        break;
      case "reverse-whoosh":
        this._noise({ type: "bandpass", freq: 2600, endFreq: 220, dur: 0.9, gain: 0.04, q: 1.1 });
        break;
      case "heartbeat":
        this._heartbeat();
        break;
      case "buzz": {
        const dur = opts.duration ?? 2.4;
        this.buzzNodes = this._startBuzz(dur);
        break;
      }
      case "siren":
        this._siren(opts.duration ?? 2.8);
        break;
      case "wind":
        this._noise({ type: "bandpass", freq: 500, endFreq: 900, dur: opts.duration ?? 3, gain: 0.025, q: 0.5, attack: 0.8 });
        break;
      case "chime":
        this._tone({ freq: 880, endFreq: 1760, type: "sine", dur: 0.6, gain: 0.025, attack: 0.02, release: 0.8 });
        break;
      default:
        break;
    }
  }

  _sheets(duration = 1.1) {
    const bursts = Math.max(2, Math.round(duration / 0.3));
    for (let i = 0; i < bursts; i++) {
      setTimeout(() => {
        this._noise({
          type: "bandpass",
          freq: 1850 + Math.random() * 800,
          endFreq: 500,
          dur: 0.18 + Math.random() * 0.12,
          gain: 0.018,
          q: 0.75,
          attack: 0.02,
        });
      }, i * 210 + Math.random() * 55);
    }
  }

  _footstep(surface = "wood") {
    if (surface === "asphalt" || surface === "street") {
      this._noise({ type: "lowpass", freq: 420, endFreq: 170, dur: 0.14, gain: 0.028, attack: 0.004 });
      this._tone({ freq: 74, endFreq: 46, type: "sine", dur: 0.12, gain: 0.025 });
      return;
    }
    if (surface === "sand") {
      this._noise({ type: "bandpass", freq: 720, endFreq: 420, dur: 0.2, gain: 0.014, q: 0.5, attack: 0.04 });
      return;
    }
    this._noise({ type: "bandpass", freq: 640, endFreq: 260, dur: 0.1, gain: 0.024, q: 1.1, attack: 0.003 });
    this._tone({ freq: 118, endFreq: 68, type: "sine", dur: 0.11, gain: 0.024 });
  }

  _footsteps(duration = 2.4, interval = 0.48, surface = "wood") {
    const count = Math.max(2, Math.floor(duration / interval));
    for (let i = 0; i < count; i++) {
      setTimeout(() => this._footstep(surface), 80 + i * interval * 1000);
    }
  }

  _door() {
    this._noise({ type: "bandpass", freq: 310, endFreq: 760, dur: 0.5, gain: 0.02, q: 1.5, attack: 0.1 });
    this._tone({ freq: 120, endFreq: 92, type: "sine", dur: 0.18, gain: 0.035 });
    setTimeout(() => {
      this._noise({ type: "lowpass", freq: 700, endFreq: 180, dur: 0.24, gain: 0.06, attack: 0.004 });
      this._tone({ freq: 82, endFreq: 48, type: "sine", dur: 0.3, gain: 0.06 });
    }, 310);
  }

  _drink() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        this._noise({ type: "bandpass", freq: 420, endFreq: 250, dur: 0.18, gain: 0.022, q: 1.2, attack: 0.02 });
        this._tone({ freq: 215 - i * 20, endFreq: 145, type: "sine", dur: 0.22, gain: 0.021, attack: 0.03 });
      }, 220 + i * 330);
    }
    setTimeout(() => this._tone({ freq: 1320, endFreq: 900, type: "sine", dur: 0.09, gain: 0.012 }), 980);
  }

  _eat() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        this._noise({ type: "bandpass", freq: 1500 + Math.random() * 900, endFreq: 460, dur: 0.09, gain: 0.024, q: 1.4, attack: 0.004 });
        this._tone({ freq: 180 + Math.random() * 45, endFreq: 110, type: "square", dur: 0.07, gain: 0.011, filterType: "lowpass", filterFreq: 800 });
      }, 280 + i * 300);
    }
  }

  _engine(duration = 5.8) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const end = t + duration;

    const out = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    const drive = ctx.createGain();
    const highpass = ctx.createBiquadFilter();
    const body = ctx.createBiquadFilter();
    const bite = ctx.createBiquadFilter();
    const lowpass = ctx.createBiquadFilter();
    const engineBus = ctx.createGain();

    // A car engine is a harmonically rich firing pulse, not a modulated
    // sub-bass tone. Saturation and stacked filters give the exhaust its hard
    // edge, while the noise layers supply intake and road detail.
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1;
      curve[i] = Math.tanh(x * 2.6);
    }
    shaper.curve = curve;
    shaper.oversample = "2x";

    highpass.type = "highpass";
    highpass.frequency.value = 55;
    highpass.Q.value = 0.8;

    body.type = "peaking";
    body.frequency.value = 480;
    body.Q.value = 0.85;
    body.gain.value = 8.5;

    bite.type = "peaking";
    bite.frequency.value = 1700;
    bite.Q.value = 1.15;
    bite.gain.value = 6.5;

    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(2200, t);
    lowpass.frequency.exponentialRampToValueAtTime(5200, t + 1.05);
    lowpass.frequency.setValueAtTime(5200, t + Math.max(1.2, duration - 0.9));
    lowpass.frequency.exponentialRampToValueAtTime(6000, t + duration * 0.92);
    lowpass.Q.value = 1.05;

    engineBus.gain.value = 0.42;
    drive.gain.value = 2;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.105, t + 0.2);
    out.gain.setValueAtTime(0.105, t + Math.max(0.45, duration - 0.7));
    out.gain.exponentialRampToValueAtTime(0.0001, end);

    engineBus.connect(drive);
    drive.connect(shaper);
    shaper.connect(highpass);
    highpass.connect(body);
    body.connect(bite);
    bite.connect(lowpass);
    lowpass.connect(out);
    out.connect(this.master);

    const real = new Float32Array(24);
    const imag = new Float32Array(24);
    const amps = [0, 0.8, 0.65, 0.58, 0.5, 0.44, 0.38, 0.33, 0.29, 0.25, 0.22, 0.19, 0.17, 0.15, 0.13, 0.115, 0.1, 0.09, 0.08, 0.07, 0.06, 0.05, 0.045, 0.04];
    amps.forEach((amp, i) => { imag[i] = amp; });
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });

    const makeEngineOsc = (freq, detune, gain) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.setPeriodicWave(wave);
      osc.detune.value = detune;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.74, t + 0.9);
      osc.frequency.setValueAtTime(freq * 1.74, t + Math.max(1.05, duration - 0.95));
      osc.frequency.exponentialRampToValueAtTime(freq * 2.18, t + duration * 0.93);
      g.gain.value = gain;
      osc.connect(g);
      g.connect(engineBus);
      return osc;
    };

    const oscillators = [
      makeEngineOsc(62, -3, 0.52),
      makeEngineOsc(62, 5, 0.36),
      makeEngineOsc(31, 0, 0.08),
    ];

    // A slow idle lope, not the fast flutter that made the old engine buzz.
    const lope = ctx.createOscillator();
    const lopeDepth = ctx.createGain();
    lope.type = "sine";
    lope.frequency.value = 3.2;
    lopeDepth.gain.value = 1.4;
    lope.connect(lopeDepth);
    oscillators.slice(0, 2).forEach((osc) => lopeDepth.connect(osc.frequency));

    // Ignition catch: a short starter whine and compression chuff before the
    // engine settles into its idle.
    const starter = ctx.createOscillator();
    const starterGain = ctx.createGain();
    starter.type = "sawtooth";
    starter.frequency.setValueAtTime(240, t);
    starter.frequency.exponentialRampToValueAtTime(150, t + 0.34);
    starterGain.gain.setValueAtTime(0.0001, t);
    starterGain.gain.exponentialRampToValueAtTime(0.02, t + 0.05);
    starterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    starter.connect(starterGain);
    starterGain.connect(highpass);

    const catchNoise = ctx.createBufferSource();
    catchNoise.buffer = this.noiseBuffer;
    const catchFilter = ctx.createBiquadFilter();
    catchFilter.type = "bandpass";
    catchFilter.frequency.value = 1700;
    catchFilter.Q.value = 0.8;
    const catchGain = ctx.createGain();
    catchGain.gain.setValueAtTime(0.0001, t);
    catchGain.gain.exponentialRampToValueAtTime(0.026, t + 0.06);
    catchGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    catchNoise.connect(catchFilter);
    catchFilter.connect(catchGain);
    catchGain.connect(highpass);

    const exhaust = ctx.createBufferSource();
    exhaust.buffer = this.noiseBuffer;
    exhaust.loop = true;
    const exhaustFilter = ctx.createBiquadFilter();
    exhaustFilter.type = "bandpass";
    exhaustFilter.frequency.setValueAtTime(600, t);
    exhaustFilter.frequency.exponentialRampToValueAtTime(1400, t + 1.15);
    exhaustFilter.Q.value = 0.8;
    const exhaustGain = ctx.createGain();
    exhaustGain.gain.setValueAtTime(0.0001, t);
    exhaustGain.gain.exponentialRampToValueAtTime(0.06, t + 0.28);
    exhaustGain.gain.setValueAtTime(0.06, t + Math.max(0.5, duration - 0.6));
    exhaustGain.gain.exponentialRampToValueAtTime(0.0001, end);
    exhaust.connect(exhaustFilter);
    exhaustFilter.connect(exhaustGain);
    exhaustGain.connect(highpass);

    const intake = ctx.createBufferSource();
    intake.buffer = this.noiseBuffer;
    intake.loop = true;
    const intakeFilter = ctx.createBiquadFilter();
    intakeFilter.type = "bandpass";
    intakeFilter.frequency.setValueAtTime(1400, t);
    intakeFilter.frequency.exponentialRampToValueAtTime(2600, t + 1.1);
    intakeFilter.Q.value = 1.15;
    const intakeGain = ctx.createGain();
    intakeGain.gain.value = 0.022;
    intake.connect(intakeFilter);
    intakeFilter.connect(intakeGain);
    intakeGain.connect(highpass);

    const road = ctx.createBufferSource();
    road.buffer = this.noiseBuffer;
    road.loop = true;
    const roadFilter = ctx.createBiquadFilter();
    roadFilter.type = "bandpass";
    roadFilter.frequency.value = 620;
    roadFilter.Q.value = 0.5;
    const roadGain = ctx.createGain();
    roadGain.gain.value = 0.01;
    road.connect(roadFilter);
    roadFilter.connect(roadGain);
    roadGain.connect(out);

    oscillators.forEach((osc) => osc.start(t));
    lope.start(t);
    starter.start(t);
    catchNoise.start(t);
    exhaust.start(t);
    intake.start(t);
    road.start(t);
    oscillators.forEach((osc) => osc.stop(end + 0.05));
    lope.stop(end + 0.05);
    starter.stop(t + 0.42);
    catchNoise.stop(t + 0.36);
    exhaust.stop(end + 0.05);
    intake.stop(end + 0.05);
    road.stop(end + 0.05);
  }

  _pedal(duration = 5.5) {
    const interval = 0.42;
    const count = Math.floor(duration / interval);
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        this._noise({ type: "highpass", freq: 2500 + (i % 3) * 160, dur: 0.038, gain: 0.014, attack: 0.002 });
        this._tone({ freq: 390 - (i % 2) * 35, endFreq: 230, type: "triangle", dur: 0.06, gain: 0.009 });
      }, 120 + i * interval * 1000);
    }
  }

  _startBuzz(duration) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = "sawtooth";
    osc.frequency.value = 62;
    mod.frequency.value = 17;
    modGain.gain.value = 18;
    mod.connect(modGain);
    modGain.connect(osc.frequency);
    filter.type = "lowpass";
    filter.frequency.value = 450;
    g.gain.value = 0.0001;
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    g.gain.exponentialRampToValueAtTime(0.012, t + 0.25);
    g.gain.setValueAtTime(0.012, t + duration - 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.start(t);
    mod.start(t);
    osc.stop(t + duration + 0.05);
    mod.stop(t + duration + 0.05);
    return { osc, mod, g };
  }

  startPresence() {
    if (!this.ctx || this.presenceNodes) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 58;
    mod.frequency.value = 13;
    modGain.gain.value = 11;
    mod.connect(modGain);
    modGain.connect(osc.frequency);
    filter.type = "lowpass";
    filter.frequency.value = 320;
    g.gain.value = 0.0001;
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    g.gain.exponentialRampToValueAtTime(0.0055, t + 2.4);
    osc.start(t);
    mod.start(t);
    this.presenceNodes = { osc, mod, g };
  }

  stopPresence({ immediate = false } = {}) {
    if (!this.ctx || !this.presenceNodes) return;
    const { osc, mod, g } = this.presenceNodes;
    const t = this.ctx.currentTime;
    const fade = immediate ? 0.035 : 0.45;
    const stopAfter = immediate ? 0.2 : 1.8;
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0.0001, t, fade);
      osc.stop(t + stopAfter);
      mod.stop(t + stopAfter);
    } catch {
      /* the nodes may already have finished */
    }
    this.presenceNodes = null;
  }

  stopBuzz({ immediate = false } = {}) {
    if (!this.ctx || !this.buzzNodes) return;
    const { osc, mod, g } = this.buzzNodes;
    const t = this.ctx.currentTime;
    const fade = immediate ? 0.012 : 0.08;
    const stopAfter = immediate ? 0.06 : 0.5;
    try {
      const value = Math.max(0.0001, g.gain.value);
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
      osc.stop(t + stopAfter);
      mod.stop(t + stopAfter);
    } catch {
      /* the nodes may already have finished */
    }
    this.buzzNodes = null;
  }

  startHeartbeat({ interval = 900, volume = 1 } = {}) {
    if (!this.ctx) return;
    this.heartbeatVolume = volume;
    if (this.heartbeatTimer) {
      this.setHeartbeatInterval(interval);
      return;
    }
    this.heartbeatInterval = Math.max(320, interval);
    const beat = () => this._heartbeat(this.heartbeatVolume);
    beat();
    this.heartbeatTimer = setInterval(beat, this.heartbeatInterval);
  }

  setHeartbeatInterval(interval) {
    this.heartbeatInterval = Math.max(320, interval);
    if (!this.heartbeatTimer) return;
    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(
      () => this._heartbeat(this.heartbeatVolume),
      this.heartbeatInterval
    );
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.heartbeatTimeout) clearTimeout(this.heartbeatTimeout);
    this.heartbeatTimer = null;
    this.heartbeatTimeout = null;
  }

  _heartbeat(volume = 1) {
    this._tone({
      freq: 56,
      endFreq: 34,
      type: "sine",
      dur: 0.2,
      gain: 0.13 * volume,
      attack: 0.006,
    });
    this._tone({
      freq: 112,
      endFreq: 58,
      type: "triangle",
      dur: 0.09,
      gain: 0.018 * volume,
      attack: 0.004,
    });
    this.heartbeatTimeout = setTimeout(() => {
      this.heartbeatTimeout = null;
      this._tone({
        freq: 49,
        endFreq: 31,
        type: "sine",
        dur: 0.24,
        gain: 0.085 * volume,
        attack: 0.006,
      });
      this._tone({
        freq: 96,
        endFreq: 48,
        type: "triangle",
        dur: 0.1,
        gain: 0.011 * volume,
        attack: 0.004,
      });
    }, 170);
  }

  _breath(duration = 4, intensity = 0.032) {
    if (!this.ctx) return;
    const cycles = Math.max(1, Math.round(duration / 2.4));
    for (let i = 0; i < cycles; i++) {
      this._scheduleBreath(() => {
        // Inhale: low, narrow air through the nose rather than a bright hiss.
        this._noise({
          type: "bandpass",
          freq: 620,
          endFreq: 400,
          dur: 0.42,
          gain: intensity * 0.5,
          q: 1.5,
          attack: 0.13,
        });
        // Exhale: darker and heavier, with a little chest resonance.
        this._scheduleBreath(() => {
          this._noise({
            type: "lowpass",
            freq: 430,
            endFreq: 210,
            dur: 0.82,
            gain: intensity * 0.9,
            q: 0.6,
            attack: 0.16,
          });
          this._tone({
            freq: 120,
            endFreq: 72,
            type: "sine",
            dur: 0.55,
            gain: intensity * 0.18,
            attack: 0.1,
            release: 0.25,
          });
        }, 700);
      }, i * 2400);
    }
  }

  _siren(duration) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = "triangle";
    filter.type = "lowpass";
    filter.frequency.value = 1800;
    g.gain.value = 0.0001;
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    g.gain.exponentialRampToValueAtTime(0.028, t + 0.2);
    g.gain.setValueAtTime(0.028, t + duration - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    const steps = Math.floor(duration / 0.55);
    for (let i = 0; i < steps; i++) {
      osc.frequency.setValueAtTime(i % 2 ? 640 : 880, t + i * 0.55);
    }
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }
}
