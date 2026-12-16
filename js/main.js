import { World } from "./world/world.js";
import { createCity } from "./world/city.js";
import { createBrain } from "./world/brain.js";
import { createApartment } from "./world/apartment.js";
import { createImagination } from "./world/imagination.js";
import { createFinale } from "./world/finale.js";
import { AudioEngine } from "./core/audio.js";
import { wait } from "./core/tween.js";
import { DialogueUI } from "./ui/dialogue.js";
import { ChoicesUI } from "./ui/choices.js";
import { StringMeter } from "./ui/stringMeter.js";
import { ComputerUI } from "./ui/computer.js";
import { OverlayUI } from "./ui/overlays.js";
import { FailSkipUI } from "./ui/skip.js";
import { PauseUI } from "./ui/pause.js";
import { Director } from "./game/director.js";
import { state, saveState } from "./game/state.js";

const canvas = document.querySelector("#stage");
const muteBtn = document.querySelector("#muteBtn");
const fullscreenBtn = document.querySelector("#fullscreenBtn");
const pauseBtn = document.querySelector("#pauseBtn");

const audio = new AudioEngine();
audio.setMuted(state.muted);

const world = new World(canvas);
world.register("city", createCity);
world.register("brain", createBrain);
world.register("apartment", () => createApartment(audio));
world.register("imagination", createImagination);
world.register("finale", createFinale);

const dialogue = new DialogueUI(document.querySelector("#dialogue"), audio);
const choices = new ChoicesUI(document.querySelector("#choices"), audio);
const stringMeter = new StringMeter(document.querySelector("#hud"), audio);
const computer = new ComputerUI(audio);
const overlays = new OverlayUI(audio);
const failSkip = new FailSkipUI(
  document.querySelector("#failSkip"),
  audio,
  () => director.skipToFailedChoice()
);
const pause = new PauseUI(audio, {
  canPause: () =>
    !overlays.titleVisible &&
    Boolean(document.querySelector("#card")?.classList.contains("is-hidden")),
  onReplay: () => director.replayLastChoice(),
  canReplay: () => Boolean(director.lastChoice),
});
const director = new Director({
  world,
  audio,
  dialogue,
  choices,
  stringMeter,
  computer,
  overlays,
  failSkip,
});

overlays.updateEndings(state.endings);
window.__loopGame = { world, audio, dialogue, choices, stringMeter, computer, overlays, failSkip, pause, director, state };

const titleCity = world.ensure("city");
world.setEnvironment("city", {
  pos: titleCity.titlePos,
  target: titleCity.titleTarget,
  fov: 42,
});
world.start();

function syncMute() {
  muteBtn.classList.toggle("muted", audio.muted);
  muteBtn.setAttribute("aria-pressed", String(audio.muted));
  muteBtn.title = audio.muted ? "Unmute (M)" : "Mute (M)";
}

async function toggleMute() {
  await audio.unlock();
  const muted = audio.toggleMuted();
  state.muted = muted;
  saveState();
  syncMute();
  if (!muted) audio.sfx("click");
}

muteBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleMute();
});

pauseBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  pause.show({ canReplay: Boolean(director.lastChoice) });
});

fullscreenBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleFullscreen();
});

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  } catch {
    /* fullscreen can be blocked by the browser; the game still runs */
  }
}

window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === "KeyM") {
    event.preventDefault();
    toggleMute();
  } else if (event.code === "KeyF") {
    event.preventDefault();
    toggleFullscreen();
  }
});

syncMute();

overlays.initTitle(async () => {
  await audio.unlock();
  audio.setMuted(state.muted);
  syncMute();
  audio.setMood("city", 2.5);
  audio.sfx("whoosh");
  await overlays.fadeOut(600);
  overlays.hideTitle();
  await wait(180);
  await director.startNewRun({ intro: true });
});

const checkpointRaw = sessionStorage.getItem("the-loop.checkpoint.v1");
if (checkpointRaw) {
  sessionStorage.removeItem("the-loop.checkpoint.v1");
  let checkpoint = null;
  try {
    checkpoint = JSON.parse(checkpointRaw);
  } catch {
    checkpoint = null;
  }
  overlays.hideTitle();
  audio.unlock().catch(() => {});
  setTimeout(() => {
    director.resumeCheckpoint(checkpoint).catch((error) => console.error(error));
  }, 180);
}

const restartMode = sessionStorage.getItem("the-loop.restart");
if (restartMode === "morning" || restartMode === "beginning") {
  sessionStorage.removeItem("the-loop.restart");
  overlays.hideTitle();
  overlays.fadeIn(20);
  audio.unlock().catch(() => {});
  setTimeout(() => {
    director.startNewRun({ intro: restartMode === "beginning" });
  }, 180);
}
