const SPEAKERS = {
  atros: { name: "ATROS", kind: "atros", color: "#7bd8ff" },
  colette: { name: "COLETTE", kind: "colette", color: "#e2ded3" },
  narration: { name: "", kind: "narration", color: "#69747a" },
  thought: { name: "", kind: "narration", color: "#9aa3a5" },
  system: { name: "SYSTEM", kind: "system", color: "#ff9b45" },
};

export class DialogueUI {
  constructor(root, audio) {
    this.root = root;
    this.audio = audio;
    this.inner = root.querySelector(".dialogue-inner");
    this.speakerEl = root.querySelector("#speaker");
    this.lineEl = root.querySelector("#line");
    this.continueEl = root.querySelector("#continueHint");

    this.text = "";
    this.charIndex = 0;
    this.typing = false;
    this.active = false;
    this.typeTimer = 0;
    this.resolveCurrent = null;
    this.cps = 42;

    this._onPointer = this._onPointer.bind(this);
    this._onKey = this._onKey.bind(this);
    window.addEventListener("pointerdown", this._onPointer);
    window.addEventListener("keydown", this._onKey);
  }

  _onPointer(event) {
    if (!this.active || document.body.classList.contains("is-paused")) return;
    if (event.target?.closest?.("button, a, input, select, textarea, .choices, .card, .title-screen, .topbar, .pause-menu")) {
      return;
    }
    this.advance();
  }

  _onKey(event) {
    if (!this.active || document.body.classList.contains("is-paused")) return;
    if (event.code !== "Space" && event.code !== "Enter" && event.code !== "NumpadEnter") return;
    if (event.target?.closest?.("button, a, input, select, textarea")) return;
    event.preventDefault();
    this.advance();
  }

  show() {
    document.body.classList.add("dialogue-active");
    this.root.classList.remove("is-hidden");
  }

  hide() {
    document.body.classList.remove("dialogue-active");
    this.root.classList.add("is-hidden");
    this.active = false;
    this.typing = false;
    clearTimeout(this.typeTimer);
    this.continueEl.classList.remove("show");
    if (this.resolveCurrent) {
      const resolve = this.resolveCurrent;
      this.resolveCurrent = null;
      resolve();
    }
  }

  say(speaker, text, { instant = false } = {}) {
    const info = SPEAKERS[speaker] || SPEAKERS.narration;
    document.body.classList.add("dialogue-active");
    this.root.classList.remove("is-hidden");
    this.root.dataset.kind = info.kind;
    this.root.className = `dialogue ${info.kind}`;
    this.root.style.setProperty("--speaker-color", info.color);
    this.speakerEl.textContent = info.name;
    this.speakerEl.style.display = info.name ? "" : "none";
    this.text = text;
    this.charIndex = 0;
    this.typing = true;
    this.active = true;
    this.lineEl.textContent = "";
    this.lineEl.classList.add("typing");
    this.continueEl.classList.remove("show");
    clearTimeout(this.typeTimer);

    if (instant) {
      this.finishTyping();
      return this._makePromise();
    }

    const promise = this._makePromise();
    this._typeNext();
    return promise;
  }

  _makePromise() {
    return new Promise((resolve) => {
      this.resolveCurrent = resolve;
    });
  }

  _typeNext() {
    if (!this.typing || !this.active) return;
    this.charIndex++;
    this.lineEl.textContent = this.text.slice(0, this.charIndex);
    if (this.charIndex >= this.text.length) {
      this.finishTyping();
      return;
    }
    const ch = this.text[this.charIndex - 1];
    let delay = 1000 / this.cps;
    if (ch === "." || ch === "?" || ch === "!") delay += 105;
    else if (ch === "," || ch === ";" || ch === ":") delay += 55;
    else if (ch === "\u2014") delay += 90;
    this.typeTimer = setTimeout(() => this._typeNext(), delay);
  }

  finishTyping() {
    clearTimeout(this.typeTimer);
    this.typing = false;
    this.charIndex = this.text.length;
    this.lineEl.textContent = this.text;
    this.lineEl.classList.remove("typing");
    this.continueEl.classList.add("show");
  }

  advance() {
    if (!this.active) return;
    if (this.typing) {
      this.audio?.sfx("click");
      this.finishTyping();
      return;
    }
    this.audio?.sfx("click");
    this.continueEl.classList.remove("show");
    this.active = false;
    const resolve = this.resolveCurrent;
    this.resolveCurrent = null;
    if (resolve) resolve();
  }
}
