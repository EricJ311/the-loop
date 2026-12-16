import { wait } from "../core/tween.js";

export class ChoicesUI {
  constructor(root, audio) {
    this.root = root;
    this.audio = audio;
    this.promptEl = root.querySelector("#choicePrompt");
    this.subEl = root.querySelector("#choiceSub");
    this.kickerEl = root.querySelector("#choiceKicker");
    this.gridEl = root.querySelector("#choiceGrid");
    this.rangeEl = root.querySelector("#choiceRange");
    this.locked = true;
    this.resolve = null;
    this.options = [];

    this._onKey = this._onKey.bind(this);
    window.addEventListener("keydown", this._onKey);
  }

  _onKey(event) {
    if (this.locked || this.root.classList.contains("is-hidden")) return;
    if (document.body.classList.contains("is-paused")) return;
    if (performance.now() < this.openedAt + 180) return;
    const idx = Number(event.key) - 1;
    if (idx >= 0 && idx < this.options.length) {
      event.preventDefault();
      this._select(this.options[idx].id);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      // Only confirm a choice that the player deliberately focused.
      // Never treat a stray Space/Enter (for example, the one used to
      // advance the dialogue that preceded this prompt) as a selection.
      const focused = document.activeElement?.closest?.(".choice");
      if (focused) {
        event.preventDefault();
        focused.click();
      }
      return;
    }
    if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const choices = [...this.gridEl.querySelectorAll(".choice")];
      if (!choices.length) return;
      const current = choices.indexOf(document.activeElement);
      let next = current;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % choices.length;
      else next = (current - 1 + choices.length) % choices.length;
      choices[next]?.focus();
    }
  }

  ask(prompt, options, { kicker = "DECISION", sub = "" } = {}) {
    this.options = options;
    this.locked = true;
    this.openedAt = performance.now();
    this.promptEl.textContent = prompt;
    this.subEl.textContent = sub;
    this.kickerEl.textContent = kicker;
    this.gridEl.innerHTML = "";
    this.gridEl.className = `choice-grid${options.length === 3 ? " three" : options.length === 1 ? " one" : ""}`;
    if (this.rangeEl) this.rangeEl.textContent = `1\u2013${options.length}`;

    let conformLevel = 0;
    options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      const label = String(opt.label || "").trim();
      if (/^conform/i.test(label)) {
        this.root.dataset.conform = label;
        if (label.includes("!")) {
          conformLevel = Math.max(conformLevel, label === label.toUpperCase() ? 3 : 2);
        } else {
          conformLevel = Math.max(conformLevel, 1);
        }
        btn.classList.add(`conform-${conformLevel}`);
      }
      btn.dataset.id = opt.id;
      btn.style.setProperty("--i", i);
      btn.innerHTML = `<span class="choice-num">${i + 1}</span><span><span class="choice-label"></span>${opt.hint ? `<span class="choice-hint">${opt.hint}</span>` : ""}</span>`;
      btn.querySelector(".choice-label").textContent = opt.label;
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (this.locked) return;
        this._select(opt.id);
      });
      this.gridEl.appendChild(btn);
    });
    if (conformLevel) {
      this.gridEl.classList.add(`has-conform-${conformLevel}`);
      this.root.dataset.conformLevel = String(conformLevel);
    } else {
      delete this.root.dataset.conform;
      delete this.root.dataset.conformLevel;
    }

    this.root.classList.toggle(
      "over-computer",
      !document.querySelector("#computer")?.classList.contains("is-hidden")
    );
    this.root.classList.remove("is-hidden");
    this.locked = false;
    this.audio?.sfx("click");
    document.activeElement?.blur?.();

    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }

  async _select(id) {
    if (this.locked) return;
    this.locked = true;
    this.audio?.sfx("select");
    const selected = this.gridEl.querySelector(`.choice[data-id="${id}"]`);
    selected?.classList.add("selected");
    await wait(240);
    document.activeElement?.blur?.();
    this.root.classList.add("is-hidden");
    await wait(260);
    const resolve = this.resolve;
    this.resolve = null;
    this.locked = true;
    if (resolve) resolve(id);
  }
}
