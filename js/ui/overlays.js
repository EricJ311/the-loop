import { wait } from "../core/tween.js";

const THREADS = {
  ending1:
    "M 42 36 C 42 14 160 14 210 36 C 260 58 378 58 378 36 C 378 16 286 12 250 28 C 220 40 226 56 260 55 C 292 54 310 38 290 26",
  ending2: "M 10 46 C 110 39 286 35 410 22",
  fail: "M 10 38 C 70 34 140 35 200 38 C 228 39 246 35 262 26 M 296 20 C 335 25 374 34 410 43",
};

export class OverlayUI {
  constructor(audio) {
    this.audio = audio;
    this.titleScreen = document.querySelector("#titleScreen");
    this.beginBtn = document.querySelector("#beginBtn");
    this.endingsDots = [...document.querySelectorAll(".tracker-dots i")];
    this.endingsCount = document.querySelector("#endingsCount");
    this.fadeEl = document.querySelector("#fade");
    this.flashEl = document.querySelector("#flash");
    this.dangerEl = document.querySelector("#dangerFlash");
    this.letterboxEl = document.querySelector("#letterbox");
    this.card = document.querySelector("#card");
    this.cardEyebrow = document.querySelector("#cardEyebrow");
    this.cardTitle = document.querySelector("#cardTitle");
    this.cardSub = document.querySelector("#cardSub");
    this.cardBody = document.querySelector("#cardBody");
    this.cardActions = document.querySelector("#cardActions");
    this.cardFoot = document.querySelector("#cardFoot");
    this.cardThreadPath = document.querySelector("#cardThreadPath");
    this.cardThreadPath2 = document.querySelector("#cardThreadPath2");
    this.tipEl = document.querySelector("#tip");

    this.titleVisible = true;
    this.titleLock = false;
    this.onBegin = null;

    this.beginBtn.addEventListener("click", () => this._begin());
    window.addEventListener("keydown", (event) => {
      if (!this.titleVisible) return;
      if (event.code !== "Enter" && event.code !== "Space") return;
      if (event.target.closest("button")) return;
      event.preventDefault();
      this._begin();
    });
    this._tipTimer = 0;
  }

  initTitle(onBegin) {
    this.onBegin = onBegin;
  }

  _begin() {
    if (this.titleLock || !this.titleVisible) return;
    this.titleLock = true;
    this.audio?.sfx("select");
    this.onBegin?.();
  }

  _refreshViewport() {
    requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }

  showTitle() {
    this.titleLock = false;
    this.titleVisible = true;
    this.hideLetterbox();
    document.body.classList.remove("in-game");
    this.titleScreen.classList.remove("is-hidden");
    this._refreshViewport();
  }

  hideTitle() {
    this.titleVisible = false;
    document.body.classList.add("in-game");
    this.titleScreen.classList.add("is-hidden");
    this._refreshViewport();
  }

  updateEndings(endings) {
    const found = new Set(
      [...endings].map(Number).filter((n) => n === 1 || n === 2)
    );
    this.endingsDots.forEach((dot) => {
      dot.classList.toggle("found", found.has(Number(dot.dataset.ending)));
    });
    this.endingsCount.textContent = `${found.size} / 2`;
  }

  async fadeOut(ms = 500) {
    this.fadeEl.style.transitionDuration = `${ms}ms`;
    this.fadeEl.style.opacity = "1";
    await wait(ms + 30);
  }

  async fadeIn(ms = 600) {
    this.fadeEl.style.transitionDuration = `${ms}ms`;
    this.fadeEl.style.opacity = "0";
    await wait(ms + 30);
  }

  async wakeFromBlack(ms = 2400) {
    this.fadeEl.style.transitionDuration = "0ms";
    this.fadeEl.style.opacity = "1";
    this.fadeEl.classList.remove("wake");
    void this.fadeEl.offsetWidth;
    this.fadeEl.classList.add("wake");
    await wait(ms);
    this.fadeEl.classList.remove("wake");
    this.fadeEl.style.transitionDuration = "0ms";
    this.fadeEl.style.opacity = "0";
  }

  async flash(ms = 260, { strong = false } = {}) {
    this.flashEl.style.transitionDuration = strong ? "90ms" : "150ms";
    this.flashEl.style.opacity = strong ? "1" : "0.72";
    this.audio?.sfx("whoosh");
    await wait(strong ? 110 : 150);
    this.flashEl.style.transitionDuration = `${ms}ms`;
    this.flashEl.style.opacity = "0";
    await wait(ms);
  }

  redFlash(duration = 950) {
    if (!this.dangerEl) return;
    this.dangerEl.classList.remove("strobe");
    void this.dangerEl.offsetWidth;
    this.dangerEl.classList.add("strobe");
    this.audio?.sfx("error");
    clearTimeout(this._dangerTimer);
    this._dangerTimer = setTimeout(() => this.dangerEl.classList.remove("strobe"), duration);
  }

  showLetterbox() {
    this.letterboxEl?.classList.add("active");
  }

  hideLetterbox() {
    this.letterboxEl?.classList.remove("active");
  }

  tip(text, duration = 4200) {
    this.tipEl.textContent = text;
    this.tipEl.classList.remove("is-hidden");
    clearTimeout(this._tipTimer);
    this._tipTimer = setTimeout(() => this.tipEl.classList.add("is-hidden"), duration);
  }

  hideTip() {
    this.tipEl.classList.add("is-hidden");
  }

  _resetCardAnimation() {
    const inner = this.card.querySelector(".card-inner");
    inner.style.animation = "none";
    this.cardThreadPath.style.animation = "none";
    this.cardThreadPath2.style.animation = "none";
    void this.card.offsetWidth;
    inner.style.animation = "";
    this.cardThreadPath.style.animation = "";
    this.cardThreadPath2.style.animation = "";
  }

  _setThread(kind) {
    const d = THREADS[kind] || THREADS.ending2;
    this.cardThreadPath.setAttribute("d", d);
    this.cardThreadPath2.setAttribute("d", d);
  }

  async showFail({ title, sub, body }) {
    this.card.className = "card fail";
    this.cardEyebrow.textContent = "FAIL";
    this.cardTitle.textContent = title;
    this.cardSub.textContent = sub;
    this.cardBody.textContent = body;
    this.cardActions.innerHTML = `
      <button type="button" class="primary" data-fail-action="restart">RETRY THE LOOP</button>
    `;
    this.cardFoot.textContent = "THE SKIP TO YOUR FAILED CHOICE IS WAITING THIS MORNING";
    this._setThread("fail");
    this.card.classList.remove("is-hidden");
    this._resetCardAnimation();
    this.audio?.sfx("error");

    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.cardActions.removeEventListener("click", onClick);
        this._hideCard().then(() => resolve("continue"));
      };
      const onClick = (event) => {
        const button = event.target.closest("[data-fail-action]");
        if (!button) return;
        event.stopPropagation();
        this.audio?.sfx("select");
        finish();
      };
      this.cardActions.addEventListener("click", onClick);
      setTimeout(() => {
        this.cardActions.querySelector("[data-fail-action]")?.focus({ preventScroll: true });
      }, 380);
    });
  }

  async showEnding({ number, title, sub, body, foot = "" }) {
    this.card.className = `card ending ending${number}`;
    this.cardEyebrow.textContent = `ENDING ${number} FOUND`;
    this.cardTitle.textContent = title;
    this.cardSub.textContent = sub;
    this.cardBody.textContent = body;
    this.cardFoot.textContent = foot;
    this._setThread(`ending${number}`);
    this.cardActions.innerHTML = `
      <button type="button" class="primary" data-action="again">PLAY AGAIN</button>
      <button type="button" data-action="title">RETURN TO TITLE</button>
    `;
    this.card.classList.remove("is-hidden");
    this._resetCardAnimation();
    this.audio?.sfx("chime");

    return new Promise((resolve) => {
      const onClick = (event) => {
        const btn = event.target.closest("[data-action]");
        if (!btn) return;
        this.cardActions.removeEventListener("click", onClick);
        const action = btn.dataset.action;
        this.audio?.sfx("select");
        this._hideCard().then(() => resolve(action));
      };
      this.cardActions.addEventListener("click", onClick);
      setTimeout(() => {
        this.cardActions.querySelector('[data-action="again"]')?.focus({ preventScroll: true });
      }, 380);
    });
  }

  async showInterlude({
    eyebrow = "ENDING FOUND",
    title,
    sub,
    body,
    foot = "",
    autoMs = 5200,
    toBlack = false,
    disabledAction = null,
  }) {
    this.card.className = "card ending ending2 interlude fake-ending";
    this.cardEyebrow.textContent = eyebrow;
    this.cardTitle.textContent = title;
    this.cardSub.textContent = sub;
    this.cardBody.textContent = body;
    this.cardFoot.textContent = foot;
    this.cardActions.innerHTML = disabledAction
      ? `<button type="button" disabled aria-disabled="true">${disabledAction}</button>`
      : "";
    this._setThread("ending2");
    this.card.classList.remove("is-hidden");
    this._resetCardAnimation();
    this.audio?.sfx("chime");

    return new Promise((resolve) => {
      let done = false;
      let timer = 0;
      const finish = async () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.card.removeEventListener("pointerdown", onPointer);
        window.removeEventListener("keydown", onKey);
        if (toBlack) {
          await this.fadeOut(780);
          this.card.classList.add("is-hidden");
          await wait(420);
          resolve("continue");
          return;
        }
        this._hideCard().then(() => resolve("continue"));
      };
      const onPointer = (event) => {
        if (event.target.closest("button")) return;
        finish();
      };
      const onKey = (event) => {
        if (event.code === "Enter" || event.code === "Space" || event.code === "Escape") {
          event.preventDefault();
          finish();
        }
      };
      this.card.addEventListener("pointerdown", onPointer);
      window.addEventListener("keydown", onKey);
      timer = setTimeout(finish, autoMs);
    });
  }

  async _hideCard() {
    document.activeElement?.blur?.();
    this.card.classList.add("is-hidden");
    await wait(650);
  }
}
