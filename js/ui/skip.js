export class FailSkipUI {
  constructor(root, audio, onSkip) {
    this.root = root;
    this.audio = audio;
    this.onSkip = onSkip;
    this.metaEl = root?.querySelector("#failSkipMeta") || null;
    this.visible = false;

    this._onClick = this._onClick.bind(this);
    this.root?.addEventListener("click", this._onClick);
  }

  _onClick(event) {
    if (!this.visible) return;
    event.preventDefault();
    event.stopPropagation();
    this.audio?.sfx("select");
    this.onSkip?.();
  }

  show({ meta = "RETRY FROM THE MORNING" } = {}) {
    if (!this.root) return;
    this.visible = true;
    if (this.metaEl) this.metaEl.textContent = meta;
    this.root.disabled = false;
    this.root.classList.remove("is-hidden");
    this.root.setAttribute("aria-hidden", "false");
  }

  hide() {
    if (!this.root) return;
    this.visible = false;
    this.root.classList.add("is-hidden");
    this.root.setAttribute("aria-hidden", "true");
    this.root.disabled = true;
    if (document.activeElement === this.root) this.root.blur();
  }
}
