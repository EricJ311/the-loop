const SPOOL_X = 18;
const SHEAR_X = 956;
const MID_Y = 52;

export class StringMeter {
  constructor(root, audio) {
    this.root = root;
    this.audio = audio;
    this.lineEl = root.querySelector("#stringLine");
    this.glowEl = root.querySelector("#stringGlow");
    this.guideEl = root.querySelector("#stringGuide");
    this.shadowEl = root.querySelector("#stringShadow");
    this.twistEl = root.querySelector("#stringTwist");
    this.fiberEl = root.querySelector("#stringFiber");
    this.cutLeftEl = root.querySelector("#stringCutLeft");
    this.cutRightEl = root.querySelector("#stringCutRight");
    this.cutMarkEl = root.querySelector("#stringCutMark");
    this.alertEl = root.querySelector("#threadAlert");
    this.endEl = root.querySelector("#stringEnd");
    this.scissorsEl = root.querySelector("#scissors");
    this.deltaEl = root.querySelector("#stringDelta");
    this.valueEl = root.querySelector("#stringValue");
    this.loopEl = root.querySelector("#loopLabel");
    this.hintEl = root.querySelector("#hudHint");
    this.wrapEl = root.querySelector("#stringWrap");

    this.value = 50;
    this.target = 50;
    this.display = 50;
    this.loopN = 1;
    this.clockText = "06:30";
    this.visible = false;
    this.firstChange = true;
    this.last = performance.now();
    this.animating = false;
    this.snipping = false;

    this._updatePath(50, 0);
    this._raf = this._raf.bind(this);
    requestAnimationFrame(this._raf);

    this._idleTimer = setInterval(() => {
      if (!this.visible || this.snipping) return;
      this._playScissorIdle();
    }, 7000);
  }

  _raf(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const diff = this.target - this.display;
    if (Math.abs(diff) > 0.05) {
      this.display += diff * (1 - Math.exp(-7 * dt));
      this._updatePath(this.display, now / 1000);
      this.animating = true;
    } else if (this.animating) {
      this.display = this.target;
      this._updatePath(this.display, now / 1000);
      this.animating = false;
    } else if (this.visible) {
      this._updatePath(this.display, now / 1000);
    }
    requestAnimationFrame(this._raf);
  }

  _threadPath(x, time = 0) {
    const span = Math.max(16, x - SPOOL_X);
    const slack = 1 - this.display / 100;
    const sway = (Math.sin(time * 0.72) * 1.8 + Math.sin(time * 1.31) * 0.9) * (0.55 + slack);
    const sag = 6 + slack * 11;
    const mid = SPOOL_X + span * 0.5;
    return `M ${SPOOL_X} ${MID_Y} C ${SPOOL_X + span * 0.2} ${MID_Y + sag + sway}, ${mid + span * 0.08} ${MID_Y + sag * 1.25 - sway}, ${x} ${MID_Y}`;
  }

  _updatePath(value, time = 0) {
    const x = SPOOL_X + (value / 100) * (SHEAR_X - SPOOL_X);
    const d = this._threadPath(x, time);
    this.lineEl.setAttribute("d", d);
    this.shadowEl.setAttribute("d", d);
    this.glowEl.setAttribute("d", d);
    this.twistEl.setAttribute("d", d);
    this.fiberEl.setAttribute("d", d);
    this.guideEl.setAttribute("d", this._threadPath(SHEAR_X, time * 0.35));
    this.endEl.setAttribute("cx", String(x));
    this.endEl.setAttribute("cy", String(MID_Y));
    this.valueEl.textContent = String(Math.round(value));
  }

  _playScissorIdle() {
    this.scissorsEl.classList.add("snip");
    setTimeout(() => this.scissorsEl.classList.remove("snip"), 600);
  }

  _flashDelta(delta) {
    if (!delta) return;
    const positive = delta > 0;
    this.deltaEl.textContent = `${positive ? "+" : "\u2212"}${Math.abs(Math.round(delta))}`;
    this.deltaEl.style.color = positive ? "var(--blue)" : "var(--orange)";
    this.deltaEl.classList.remove("show");
    void this.deltaEl.offsetWidth;
    this.deltaEl.classList.add("show");
    setTimeout(() => this.deltaEl.classList.remove("show"), 1450);
  }

  _resetCut() {
    this.wrapEl.classList.remove("cut");
    this.root.classList.remove("cut");
    this.alertEl.classList.remove("show");
    this.cutLeftEl.setAttribute("d", "");
    this.cutRightEl.setAttribute("d", "");
    this.snipping = false;
  }

  _samplePath(path, from, to) {
    const total = path.getTotalLength();
    const start = Math.max(0, Math.min(total, from));
    const end = Math.max(start + 0.01, Math.min(total, to));
    const steps = Math.max(6, Math.ceil((end - start) / 16));
    let d = "";
    for (let i = 0; i <= steps; i++) {
      const p = path.getPointAtLength(start + ((end - start) * i) / steps);
      d += `${i === 0 ? "M" : " L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    }
    return d;
  }

  setValue(value, { delta = null, silent = false } = {}) {
    const next = Math.max(0, Math.min(100, value));
    if (this.snipping && next > 0) this._resetCut();
    const change = delta ?? next - this.target;
    this.target = next;
    this.value = next;
    this.root.classList.toggle("danger", next <= 22);
    this.root.classList.toggle("strained", next >= 78);

    if (silent) {
      this._resetCut();
      this.display = next;
      this._updatePath(next, performance.now() / 1000);
      this.valueEl.textContent = String(Math.round(next));
      this.deltaEl.classList.remove("show");
      this.deltaEl.textContent = "";
      return;
    }

    if (change !== 0) {
      if (change > 0) {
        this.wrapEl.classList.remove("decrease");
        void this.wrapEl.offsetWidth;
        this.wrapEl.classList.add("increase");
        if (!this.snipping) this.audio?.sfx("grow");
      } else {
        this.wrapEl.classList.remove("increase");
        void this.wrapEl.offsetWidth;
        this.wrapEl.classList.add("decrease");
        if (!this.snipping) this.audio?.sfx("shrink");
      }
      setTimeout(() => {
        this.wrapEl.classList.remove("increase", "decrease");
      }, 900);
      this._flashDelta(change);
    }
  }

  add(delta, options = {}) {
    this.setValue(Math.max(0, Math.min(100, this.target + delta)), { delta, ...options });
  }

  showHint(text, duration = 5000) {
    this.hintEl.textContent = text;
    this.hintEl.classList.add("show");
    clearTimeout(this._hintTimer);
    if (duration > 0) {
      this._hintTimer = setTimeout(() => this.hintEl.classList.remove("show"), duration);
    }
  }

  hideHint() {
    clearTimeout(this._hintTimer);
    this.hintEl.classList.remove("show");
  }

  show() {
    this.visible = true;
    this.root.classList.remove("is-hidden");
    this.root.setAttribute("aria-hidden", "false");
  }

  hide() {
    this.visible = false;
    this.root.classList.add("is-hidden");
    this.root.setAttribute("aria-hidden", "true");
    this.hintEl.classList.remove("show");
  }

  setLoop(n, time = null, { instant = false } = {}) {
    this.loopN = n;
    if (time) {
      this.clockText = time;
    } else if (instant) {
      this.clockText = "06:30";
    }
    this.loopEl.textContent = `${this.clockText} \u00b7 LOOP ${n}`;
  }

  setClock(time) {
    this.clockText = time;
    this.loopEl.textContent = `${time} \u00b7 LOOP ${this.loopN}`;
  }

  snip() {
    if (this.snipping) return;
    this.snipping = true;
    this.audio?.sfx("snip");

    const path = this.lineEl;
    const total = path.getTotalLength();
    const cutAt = total * 0.9;
    this.cutLeftEl.setAttribute("d", this._samplePath(path, 0, cutAt));
    this.cutRightEl.setAttribute("d", this._samplePath(path, cutAt, total));

    const point = path.getPointAtLength(cutAt);
    this.cutMarkEl.style.left = `${(point.x / 1000) * 100}%`;
    this.cutMarkEl.style.top = `${(point.y / 100) * 100}%`;

    this.root.classList.add("cut");
    this.wrapEl.classList.add("cut");
    this.scissorsEl.classList.add("snip");
    this.alertEl.classList.remove("show");
    void this.alertEl.offsetWidth;
    this.alertEl.classList.add("show");

    setTimeout(() => this.scissorsEl.classList.remove("snip"), 900);
  }
}
