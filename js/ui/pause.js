export class PauseUI {
  constructor(audio, { canPause = () => true, onReplay = null, canReplay = () => false } = {}) {
    this.audio = audio;
    this.canPause = canPause;
    this.onReplay = onReplay;
    this.canReplay = canReplay;
    this.root = document.querySelector("#pauseMenu");
    this.actions = this.root?.querySelector(".pause-actions");
    this.replayBtn = this.root?.querySelector('[data-pause-action="replay"]');
    this.open = false;

    this.actions?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-pause-action]");
      if (!button || button.disabled) return;
      event.stopPropagation();
      const action = button.dataset.pauseAction;
      this.audio?.sfx("select");
      if (action === "resume") {
        this.hide();
        return;
      }
      if (action === "replay") {
        this.hide();
        this.onReplay?.();
        return;
      }
      if (action === "morning" || action === "beginning") {
        sessionStorage.setItem("the-loop.restart", action);
      } else {
        sessionStorage.removeItem("the-loop.restart");
      }
      window.location.reload();
    });

    window.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const toggleKey = event.code === "Escape" || event.code === "KeyP";
      if (!toggleKey) return;
      if (this.open) {
        event.preventDefault();
        this.hide();
        return;
      }
      if (!this.canPause()) return;
      event.preventDefault();
      this.show();
    });
  }

  show({ canReplay = null } = {}) {
    if (this.open || !this.root) return;
    this.open = true;
    document.body.classList.add("is-paused");
    this.root.classList.remove("is-hidden");
    const available = canReplay ?? this.canReplay();
    if (this.replayBtn) {
      this.replayBtn.disabled = !available;
      this.replayBtn.title = available ? "Return to your most recent choice" : "No choice to replay yet";
    }
    this.audio?.sfx("click");
    setTimeout(() => {
      this.actions?.querySelector(".pause-primary")?.focus({ preventScroll: true });
    }, 60);
  }

  hide() {
    if (!this.open || !this.root) return;
    this.open = false;
    document.body.classList.remove("is-paused");
    document.activeElement?.blur?.();
    this.root.classList.add("is-hidden");
    this.audio?.sfx("click");
  }
}
