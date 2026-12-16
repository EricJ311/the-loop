import { tween, wait, easeInOutCubic } from "../core/tween.js";

export class ComputerUI {
  constructor(audio) {
    this.audio = audio;
    this.root = document.querySelector("#computer");
    this.docEl = document.querySelector("#osDoc");
    this.fileTitleEl = document.querySelector("#osFileTitle");
    this.timeEl = document.querySelector("#osTime");
    this.sysModal = document.querySelector("#systemModal");
    this.sysEyebrow = document.querySelector("#sysEyebrow");
    this.sysTitle = document.querySelector("#sysTitle");
    this.sysSub = document.querySelector("#sysSub");
    this.uploadBtn = document.querySelector("#uploadBtn");
    this.cursor = document.querySelector("#shearsCursor");
    this.wordsEl = document.querySelector("#osWords");
    this.cursorX = window.innerWidth / 2;
    this.cursorY = window.innerHeight / 2;
    this.visible = false;
    this._typingTimer = 0;
    this.moveCursorToPoint(this.cursorX, this.cursorY, 0);
  }

  show({ time = "09:00" } = {}) {
    this.visible = true;
    document.body.classList.add("computer-active");
    this.root.classList.remove("is-hidden");
    this.root.setAttribute("aria-hidden", "false");
    this.timeEl.textContent = time;
    this.cursorX = window.innerWidth * 0.58;
    this.cursorY = window.innerHeight * 0.48;
    this.moveCursorToPoint(this.cursorX, this.cursorY, 0);
  }

  hide() {
    this.visible = false;
    document.body.classList.remove("computer-active");
    this.root.classList.add("is-hidden");
    this.root.setAttribute("aria-hidden", "true");
    this.sysModal.classList.add("is-hidden");
    clearTimeout(this._typingTimer);
  }

  setTime(text) {
    this.timeEl.textContent = text;
  }

  setFileTitle(text) {
    this.fileTitleEl.textContent = text;
  }

  newDoc({ title = "untitled.snippet", heading = "SNIPPET / DRAFT 01" } = {}) {
    this.setFileTitle(title);
    this.docEl.innerHTML = "";
    const h = document.createElement("h3");
    h.textContent = heading;
    this.docEl.appendChild(h);
    this._updateWordCount();
  }

  _updateWordCount() {
    const words = this.docEl.textContent.trim().split(/\s+/).filter(Boolean).length;
    this.wordsEl.textContent = `${words} WORDS`;
  }

  addParagraph(text, { instant = false, cps = 46, className = "", caret = false } = {}) {
    const p = document.createElement("p");
    p.className = className;
    const span = document.createElement("span");
    span.className = "typed-text";
    p.appendChild(span);
    if (caret) {
      const c = document.createElement("span");
      c.className = "doc-caret";
      p.appendChild(c);
    }
    this.docEl.appendChild(p);
    this._scrollDoc();
    if (instant) {
      span.textContent = text;
      this._updateWordCount();
      return Promise.resolve(p);
    }
    return this._typeInto(span, text, cps).then(() => {
      this._updateWordCount();
      p.querySelector(".doc-caret")?.remove();
      return p;
    });
  }

  _typeInto(el, text, cps) {
    return new Promise((resolve) => {
      let i = 0;
      const tick = () => {
        if (!this.visible) {
          resolve();
          return;
        }
        i++;
        el.textContent = text.slice(0, i);
        this._scrollDoc();
        if (i >= text.length) {
          this._updateWordCount();
          resolve();
          return;
        }
        const ch = text[i - 1];
        if (i % 3 === 0 && /[a-z0-9]/i.test(ch)) this.audio?.sfx("key");
        let delay = 1000 / cps;
        if (ch === "." || ch === "!" || ch === "?") delay += 100;
        else if (ch === ",") delay += 50;
        this._typingTimer = setTimeout(tick, delay);
      };
      this._typingTimer = setTimeout(tick, 30);
    });
  }

  _scrollDoc() {
    this.docEl.scrollTop = this.docEl.scrollHeight;
  }

  async moveCursorTo(element, { duration = 700, offsetX = 0, offsetY = 0 } = {}) {
    if (!element) return;
    const r = element.getBoundingClientRect();
    return this.moveCursorToPoint(r.left + r.width / 2 + offsetX, r.top + r.height / 2 + offsetY, duration);
  }

  moveCursorToPoint(x, y, duration = 700) {
    const fromX = this.cursorX;
    const fromY = this.cursorY;
    this.cursorX = x;
    this.cursorY = y;
    if (!duration) {
      this.cursor.style.left = `${x}px`;
      this.cursor.style.top = `${y}px`;
      return Promise.resolve();
    }
    return tween({
      duration,
      ease: easeInOutCubic,
      onUpdate: (t) => {
        const cx = fromX + (x - fromX) * t;
        const cy = fromY + (y - fromY) * t;
        this.cursor.style.left = `${cx}px`;
        this.cursor.style.top = `${cy}px`;
      },
    });
  }

  cursorClick() {
    this.audio?.sfx("click");
    this.cursor.animate(
      [
        { transform: "translate(-50%, -50%) scale(1)" },
        { transform: "translate(-50%, -50%) scale(0.82)" },
        { transform: "translate(-50%, -50%) scale(1)" },
      ],
      { duration: 140, easing: "ease-out" }
    );
  }

  cursorSnip() {
    this.audio?.sfx("click");
    this.cursor.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0deg) scale(1)" },
        { transform: "translate(-50%, -50%) rotate(-32deg) scale(0.92)" },
        { transform: "translate(-50%, -50%) rotate(0deg) scale(1)" },
      ],
      { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" }
    );
  }

  async selectParagraphs(paragraphs) {
    paragraphs.forEach((p) => p.classList.add("selected-text"));
    this.audio?.sfx("click");
    await wait(420);
  }

  async deleteParagraphs(paragraphs, { withCursor = true } = {}) {
    if (withCursor && paragraphs.length) {
      await this.moveCursorTo(paragraphs[paragraphs.length - 1], { duration: 550 });
      await this.selectParagraphs(paragraphs);
      this.cursorSnip();
    }
    const animations = paragraphs.map((p) =>
      p.animate(
        [
          { opacity: 1, transform: "translateX(0)", filter: "blur(0px)" },
          { opacity: 0, transform: "translateX(-8px)", filter: "blur(3px)" },
        ],
        { duration: 380, easing: "ease-in", fill: "forwards" }
      ).finished
    );
    await Promise.all(animations);
    paragraphs.forEach((p) => p.remove());
    this._updateWordCount();
  }

  async systemFlash({ eyebrow = "SYSTEM", title, sub = "", kind = "warn", duration = 1750 } = {}) {
    this.sysEyebrow.textContent = eyebrow;
    this.sysTitle.textContent = title;
    this.sysSub.textContent = sub;
    this.sysModal.querySelector(".system-card").className = `system-card ${kind}`;
    this.sysModal.classList.remove("is-hidden");
    if (kind === "good") this.audio?.sfx("success");
    else this.audio?.sfx("error");
    await wait(duration);
    this.sysModal.classList.add("is-hidden");
    await wait(220);
  }

  pulseUpload() {
    this.uploadBtn.classList.remove("pulse");
    void this.uploadBtn.offsetWidth;
    this.uploadBtn.classList.add("pulse");
  }

  setUploadEnabled(enabled) {
    this.uploadBtn.style.opacity = enabled ? "1" : "0.35";
  }
}
