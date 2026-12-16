import { state, resetForNewRun, resetForLoop, recordEnding, endingCount } from "./state.js";
import { wait } from "../core/tween.js";
import { COPY, CHOICES, FAILS, ENDINGS, FAKE_ENDING } from "./script.js";

const CHECKPOINT_KEY = "the-loop.checkpoint.v1";
const FAILED_CHOICE_KEY = "the-loop.failed-choice.v1";

export class Director {
  constructor({ world, audio, dialogue, choices, stringMeter, computer, overlays, failSkip }) {
    this.world = world;
    this.audio = audio;
    this.dialogue = dialogue;
    this.choices = choices;
    this.stringMeter = stringMeter;
    this.computer = computer;
    this.overlays = overlays;
    this.failSkip = failSkip;
    this.lastChoice = null;
    this.failedChoice = this._readFailedChoice();
  }

  _readFailedChoice() {
    try {
      const key = sessionStorage.getItem(FAILED_CHOICE_KEY);
      return key && CHOICES[key] ? key : null;
    } catch {
      return null;
    }
  }

  _rememberFailedChoice(key) {
    this.failedChoice = key && CHOICES[key] ? key : null;
    try {
      if (this.failedChoice) sessionStorage.setItem(FAILED_CHOICE_KEY, this.failedChoice);
      else sessionStorage.removeItem(FAILED_CHOICE_KEY);
    } catch {
      /* storage may be unavailable; the shortcut still works in this tab */
    }
  }

  _clearFailedChoice() {
    this._rememberFailedChoice(null);
    this.failSkip?.hide();
  }

  _showMorningSkip() {
    if (!this.failedChoice || !CHOICES[this.failedChoice]) {
      this.failSkip?.hide();
      return;
    }
    const target = CHOICES[this.failedChoice];
    this.failSkip?.show({
      meta: `${target.kicker} \u00b7 ${target.prompt.replace(/\?$/, "")}`,
    });
  }

  async skipToFailedChoice() {
    if (!this.failedChoice) return false;
    this.failSkip?.hide();
    return this.skipToChoice(this.failedChoice);
  }

  checkpointFor(key) {
    return {
      key,
      loop: state.loop,
      string: state.string,
    };
  }

  replayLastChoice() {
    if (!this.lastChoice) return false;
    try {
      sessionStorage.setItem(CHECKPOINT_KEY, JSON.stringify(this.lastChoice));
    } catch {
      return false;
    }
    window.location.reload();
    return true;
  }

  skipToChoice(key) {
    if (!key || !CHOICES[key]) return false;
    this.failSkip?.hide();
    try {
      sessionStorage.setItem(CHECKPOINT_KEY, JSON.stringify(this.checkpointFor(key)));
    } catch {
      return false;
    }
    window.location.reload();
    return true;
  }

  async resumeCheckpoint(data) {
    const key = data?.key;
    if (!key || !CHOICES[key]) {
      await this.startNewRun({ intro: false });
      return;
    }

    state.loop = Math.max(1, Number(data.loop) || 1);
    state.string = Math.max(0, Math.min(100, Number(data.string) || 0));
    this.lastChoice = null;
    this.dialogue.hide();
    this.failSkip?.hide();
    this.choices.root.classList.add("is-hidden");
    this.hideComputer();
    this.overlays.hideTitle();
    this.overlays.hideTip();
    this.overlays.hideLetterbox();
    this.audio.stopBuzz();
    this.audio.stopPresence();
    this.audio.stopHeartbeat();
    this.overlays.fadeEl.style.transitionDuration = "0ms";
    this.overlays.fadeEl.style.opacity = "1";

    const clocks = {
      wake: "06:30",
      hydrate: "06:47",
      eat: "06:52",
      ending: "09:00",
      reupload: "09:42",
      remove: "10:02",
      run: "10:19",
      pack: "10:21",
      take: "10:24",
    };
    this.stringMeter.setValue(state.string, { silent: true });
    this.stringMeter.setLoop(state.loop, clocks[key] || "06:30", { instant: true });
    this.stringMeter.setClock(clocks[key] || "06:30");
    this.stringMeter.show();
    this.overlays.updateEndings(state.endings);
    await this.overlays.fadeIn(520);
    await wait(240);

    switch (key) {
      case "wake": {
        const apt = this.apartment;
        apt.resetMorning();
        this.audio.setMood("room", 2);
        this.audio.startPresence();
        this._showMorningSkip();
        this.cut("apartment", "sleep");
        await wait(320);
        await this.wakeSequence();
        break;
      }
      case "hydrate": {
        const apt = this.apartment;
        apt.resetMorning();
        apt.setClock("06:47");
        this.audio.setMood("room", 2);
        this.audio.startPresence();
        this._showMorningSkip();
        apt.character.wakeAt(-2.15, 2.45, 0.08);
        apt.character.setPose("stand", "tired");
        apt.character.setExpression("tired");
        this.cut("apartment", "kitchen");
        await wait(320);
        await this.hydrateSequence();
        break;
      }
      case "eat": {
        const apt = this.apartment;
        apt.resetMorning();
        apt.setClock("06:52");
        this.audio.setMood("room", 2);
        this.audio.startPresence();
        apt.character.wakeAt(-2.15, 2.45, 0.08);
        apt.character.setPose("stand", "tired");
        apt.character.setExpression("tired");
        this.cut("apartment", "kitchen");
        await wait(260);
        this.audio.sfx("zap");
        const zap = apt.zapBrick();
        await this.say(COPY.breakfast);
        await zap;
        await this.eatSequence();
        break;
      }
      case "ending": {
        this.hideComputer();
        this.audio.setMood("story", 2);
        this.imagination.resetStory();
        this.cut("imagination", "cave", { flash: true });
        this.world.flyTo({ pos: [520, 3.2, 9.55], target: [520, 2.9, 0], duration: 1200 });
        await wait(320);
        await this.say(COPY.motivation);
        const endingId = await this.ask("ending");
        await this.afterEnding(endingId);
        break;
      }
      case "reupload": {
        this.showComputer({ time: "09:42" });
        this.computer.setFileTitle("no-ending.snippet");
        await this.computer.addParagraph("The traveller kept walking. Nothing else.", {
          instant: true,
        });
        this.audio.setMood("room", 2);
        await this.say(COPY.unresolved);
        await this.say(COPY.denial);
        const retry = await this.ask("reupload");
        await this.afterReupload(retry);
        break;
      }
      case "remove": {
        const apt = this.apartment;
        apt.resetMorning();
        apt.setClock("10:02");
        this.audio.setMood("tension", 2);
        this.cut("apartment", "remove");
        apt.character.wakeAt(-1.6, -1.0, 0.5);
        apt.character.setPose("stand", "determined");
        await wait(320);
        await this.removeChoiceSequence();
        break;
      }
      case "run": {
        const apt = this.apartment;
        apt.resetMorning();
        this.setClock("10:19");
        this.audio.setMood("free", 2);
        apt.character.wakeAt(2.9, -0.55, Math.PI / 2);
        apt.character.setPose("stand", "worried");
        await this.runChoiceSequence();
        break;
      }
      case "pack": {
        const apt = this.apartment;
        apt.resetMorning();
        this.setClock("10:21");
        this.audio.setMood("silence", 0.4);
        this.audio.startHeartbeat({ interval: 760, volume: 0.85 });
        this.audio.sfx("breath", { duration: 7.5, intensity: 0.05 });
        apt.character.wakeAt(2.9, -0.55, Math.PI / 2);
        apt.character.setPose("stand", "determined");
        apt.character.showBag(true);
        await this.packSequence();
        break;
      }
      case "take": {
        const fin = this.finale;
        fin.resetStreet();
        fin.character.setExpression("determined");
        this.world.setEnvironment("finale", {
          pos: fin.shots.street.pos,
          target: fin.shots.street.target,
          fov: fin.shots.street.fov,
        });
        this.audio.setMood("finale", 2.5);
        this.setClock("10:24");
        this.stringMeter.show();
        await this.say(COPY.finaleIntro);
        await this.takeChoiceSequence();
        break;
      }
      default:
        await this.startNewRun({ intro: false });
    }
  }

  get city() {
    return this.world.ensure("city");
  }

  get brain() {
    return this.world.ensure("brain");
  }

  get apartment() {
    return this.world.ensure("apartment");
  }

  get imagination() {
    return this.world.ensure("imagination");
  }

  get finale() {
    return this.world.ensure("finale");
  }

  async startNewRun({ intro = true } = {}) {
    this.dialogue.hide();
    this.choices.root.classList.add("is-hidden");
    this._clearFailedChoice();
    this.hideComputer();
    this.stringMeter.hide();
    this.overlays.hideTip();
    this.overlays.hideLetterbox();
    this.audio.stopBuzz();
    this.audio.stopPresence();
    this.audio.stopHeartbeat();
    this.audio.setMood("silence", 0.4);

    state.loop = 1;
    resetForNewRun();
    this.stringMeter.setValue(50, { silent: true });
    this.stringMeter.setLoop(1, "06:30", { instant: true });
    this.stringMeter.setClock("06:30");

    if (intro) await this.introSequence();
    await this.runLoop();
  }

  async introSequence() {
    this.audio.setMood("city", 3);
    const city = this.city;
    this.world.setEnvironment("city", {
      pos: city.titlePos,
      target: city.titleTarget,
      fov: 42,
    });
    await this.overlays.fadeIn(900);
    this.world.flyTo({ pos: [0.5, 11.5, 22], target: [0, 17, -165], duration: 18000 });
    await wait(600);
    await this.say(COPY.introCity);

    this.audio.setMood("brain", 2);
    this.cut("brain", {
      pos: this.brain.widePos,
      target: this.brain.wideTarget,
      fov: 44,
    }, { flash: true, strong: true });
    await wait(500);
    this.world.flyTo({
      pos: this.brain.chipPos,
      target: this.brain.chipTarget,
      duration: 9000,
    });
    await this.say(COPY.introBrain);

    this.audio.setMood("room", 2);
    this.cut("apartment", "wide", { flash: true, strong: true });
    await wait(500);
  }

  async runLoop({ fromFail = false } = {}) {
    const apt = this.apartment;
    apt.resetMorning();
    apt.setClock("06:30");
    this.audio.stopBuzz();
    this.audio.stopHeartbeat();
    this.audio.setMood("room", 2);
    this.audio.startPresence();
    this.cut("apartment", "sleep");
    this.overlays.hideLetterbox();
    this.world.envs.get("imagination")?.resetStory?.();
    this.stringMeter.setValue(50, { silent: true });
    this.stringMeter.setLoop(state.loop, "06:30", { instant: true });
    this.stringMeter.setClock("06:30");
    this.stringMeter.show();
    this.overlays.updateEndings(state.endings);
    this._showMorningSkip();

    if (fromFail) {
      await this.overlays.fadeIn(750);
    } else {
      this.overlays.flash(260);
    }

    this.stringMeter.showHint(
      state.loop === 1
        ? "The thread grows when you think for yourself. Too long and it gets snipped. Too short and you've forgotten how to think."
        : `Loop ${state.loop}. The thread remembers.`,
      // The first explanation stays up through both morning choices so it
      // can actually be read. Later-loop reminders still fade normally.
      state.loop === 1 ? 0 : 5200
    );
    await wait(500);
    await this.wakeSequence();
  }

  async wakeSequence() {
    await this.say(COPY.wake);
    const wakeId = await this.ask("wake");
    await this.afterWake(wakeId);
  }

  async afterWake(wakeId) {
    const apt = this.apartment;
    this.addOptionDelta("wake", wakeId);

    let waking;
    if (wakeId === "wake") {
      await this.say(COPY.wakeConform);
      waking = apt.wakeUp();
      apt.character.setExpression("tired");
      this.cut("apartment", "awake");
      await this.say(COPY.wakeConformBody);
    } else {
      await this.say(COPY.wakeDefy);
      waking = apt.wakeUp();
      apt.character.setExpression("worried");
      void apt.character.playGesture("sigh", 1200);
      this.cut("apartment", "awake");
      await this.say(COPY.wakeDefyBody);
    }

    this.setClock("06:43");
    apt.character.setExpression("scared");
    await this.say(COPY.memory);

    // Let the rise-from-bed animation finish before she crosses the room, so
    // a fast reader never sees her snap from the mattress to the kitchen.
    await waking;
    apt.character.wakeAt(-2.15, 2.45, 0.08);
    apt.character.setPose("stand", "tired");
    this.setClock("06:47");
    this.cut("apartment", "kitchen", { flash: true });
    await wait(350);
    await this.hydrateSequence();
  }

  async hydrateSequence() {
    await this.say(COPY.hydrate);
    const hydrateId = await this.ask("hydrate");
    await this.afterHydrate(hydrateId);
  }

  async afterHydrate(hydrateId) {
    const apt = this.apartment;
    this.addOptionDelta("hydrate", hydrateId);
    if (hydrateId === "drink") {
      const gesture = apt.drinkWater();
      await this.say(COPY.hydrateConform);
      await gesture;
    } else {
      const gesture = apt.shakeHead();
      await this.say(COPY.hydrateDefy);
      await gesture;
    }

    // The second choice is complete — the thread explanation and failed-choice
    // shortcut can go now.
    this.stringMeter.hideHint();
    this.failSkip?.hide();
    this.setClock("06:52");
    this.audio.sfx("zap");
    const zap = apt.zapBrick();
    await wait(360);
    await this.say(COPY.breakfast);
    await zap;
    await this.eatSequence();
  }

  async eatSequence() {
    const eatId = await this.ask("eat");
    await this.afterEat(eatId);
  }

  async afterEat(eatId) {
    const apt = this.apartment;
    this.addOptionDelta("eat", eatId);
    if (eatId === "eat") {
      const gesture = apt.eatBrick();
      await this.say(COPY.breakfastConform);
      await gesture;
    } else {
      const gesture = apt.shakeHead();
      await this.say(COPY.breakfastDefy);
      await gesture;
    }

    this.setClock("06:56");
    this.cut("apartment", "desk", { flash: true });
    apt.sitAtDesk();
    apt.character.setExpression("tired");
    await wait(420);
    await this.say(COPY.desk);
    await this.deskSequence();
  }

  async deskSequence() {
    this.setClock("09:00");
    this.showComputer({ time: "09:00" });
    this.computer.newDoc({ title: "untitled.snippet", heading: "SNIPPET / DRAFT 01" });
    this.computer.setUploadEnabled(true);
    await wait(650);
    await this.say(COPY.work);
    await wait(450);
    await this.computer.addParagraph("A traveller crossed a desert,", {
      cps: 38,
      caret: true,
    });
    await wait(900);
    await this.imaginationSequence();
  }

  async imaginationSequence() {
    this.hideComputer();
    await wait(380);
    this.audio.setMood("story", 2);
    this.audio.sfx("wind", { duration: 4.5 });
    this.imagination.resetStory();

    this.cut("imagination", "desert", { flash: true, strong: true });
    await wait(400);
    this.audio.sfx("footsteps", { duration: 2.6, interval: 0.52, surface: "sand" });
    await this.say(COPY.desert);

    this.cut("imagination", "mountain");
    await wait(260);
    this.audio.sfx("footsteps", { duration: 2.2, interval: 0.5, surface: "stone" });
    await this.say(COPY.mountain);
    this.computer.addParagraph("He climbed mountains that disappeared into cloud,", {
      instant: true,
    });

    this.cut("imagination", "ocean");
    await wait(260);
    this.audio.sfx("wind", { duration: 4 });
    await this.say(COPY.ocean);
    this.computer.addParagraph(
      "and sailed oceans wide enough to swallow the horizon.",
      { instant: true }
    );

    this.cut("imagination", "cave", { flash: true });
    await wait(320);
    this.audio.sfx("footsteps", { duration: 1.4, interval: 0.48, surface: "stone" });
    this.world.flyTo({ pos: [520, 3.2, 9.55], target: [520, 2.9, 0], duration: 2600 });
    await this.say(COPY.search);
    this.computer.addParagraph("Everywhere he went, he was searching for something.", {
      instant: true,
    });

    await this.say(COPY.motivation);
    const endingId = await this.ask("ending");
    await this.afterEnding(endingId);
  }

  async afterEnding(endingId) {
    if (endingId === "none") {
      this.addOptionDelta("ending", endingId);
      await this.noEndingPath();
      return;
    }
    await this.endedStoryPath(endingId);
  }

  async endedStoryPath(kind) {
    await this.imagination.showIcon(kind);
    const target = kind === "love" ? "love." : kind === "wealth" ? "gold." : "revenge.";
    await this.say([["narration", `The traveller searched for ${target}`]]);
    await this.say([["narration", "The mountains grew shorter. The oceans grew smaller."]]);

    this.showComputer({ time: "09:42" });
    this.computer.setFileTitle("perfect.snippet");
    await this.computer.addParagraph(`The traveller searched for ${target}`, {
      instant: true,
      className: "inserted",
    });
    await this.computer.addParagraph(
      "Every uncertain sentence disappeared beneath polished certainty.",
      { instant: true, className: "inserted" }
    );
    this.computer.pulseUpload();
    await this.computer.moveCursorTo(this.computer.uploadBtn, { duration: 700 });
    this.computer.cursorClick();
    this.audio.sfx("upload");
    await this.computer.systemFlash({
      eyebrow: "ATROS",
      title: "UPLOAD COMPLETE",
      sub: "AUDIENCE SATISFACTION: 99.8%",
      kind: "good",
      duration: 1500,
    });
    await this.say([["narration", "The thread went slack in her hands."]]);
    await this.cutThread({ redFlash: 1200 });
    await wait(650);

    return this.fail("atros", { skipChoice: "ending" });
  }

  async noEndingPath() {
    this.imagination.hideIcons();
    this.audio.sfx("breath", { duration: 5.4, intensity: 0.042 });
    void this.pulseHeart(4, 780);
    await this.say(COPY.noEnding);

    this.showComputer({ time: "09:42" });
    this.computer.setFileTitle("no-ending.snippet");
    await this.computer.addParagraph("The traveller kept walking. Nothing else.", {
      cps: 50,
      caret: true,
    });
    this.computer.pulseUpload();
    await this.computer.moveCursorTo(this.computer.uploadBtn, { duration: 650 });
    this.computer.cursorClick();
    this.audio.sfx("upload");
    // The rejection panel and Atros's refusal now begin in the same frame,
    // so the spoken line can never arrive before the on-screen rejection.
    const rejection = this.computer.systemFlash({
      eyebrow: "SYSTEM",
      title: "UPLOAD CANCELLED",
      sub: "NO NARRATIVE PRESENT",
      kind: "warn",
      duration: 1600,
    });
    const refusal = this.say(COPY.uploadRejected);
    await Promise.all([rejection, refusal]);

    await this.say(COPY.unresolved);
    await this.computer.systemFlash({
      eyebrow: "SYSTEM",
      title: "OVERRIDE DENIED",
      sub: "NON-COMPLIANT AUTHOR",
      kind: "warn",
      duration: 1500,
    });
    await this.say(COPY.denial);

    const retry = await this.ask("reupload");
    await this.afterReupload(retry);
  }

  async afterReupload(retry) {
    if (retry === "conform") {
      await this.say(COPY.backDown);
      await this.cutThread({ redFlash: 1200 });
      await wait(500);
      await this.fail("atros", { skipChoice: "reupload" });
      return;
    }

    await this.say(COPY.forceUpload);
    await this.forcedCorrection();
  }

  async forcedCorrection() {
    this.overlays.showLetterbox();
    this.hideComputer();
    this.cut("apartment", "desk", { flash: true });
    const apt = this.apartment;
    apt.character.wakeAt(3.05, -0.82, Math.PI / 2);
    apt.character.setPose("strain", "pained");
    this.audio.sfx("paralysis", { duration: 8 });
    this.audio.sfx("breath", { duration: 6, intensity: 0.05 });
    const seized = this.pulseHeart(5, 620);
    for (let i = 0; i < COPY.forced.length; i++) {
      await this.dialogue.say(...COPY.forced[i]);
      this.overlays.redFlash(i === 0 ? 850 : 520);
      if (i === 0) this.audio.sfx("heartbeat");
      if (i < COPY.forced.length - 1) await wait(120);
    }
    await seized;

    await this.cutThread({ redFlash: 1400, waitMs: 220 });
    this.audio.sfx("buzz", { duration: 1.6 });

    this.showComputer({ time: "09:44" });
    this.setClock("09:44");
    this.computer.setFileTitle("corrected_final.snippet");
    const paragraphs = [...this.computer.docEl.querySelectorAll("p")];
    await this.computer.deleteParagraphs(paragraphs.slice(-2), { withCursor: true });
    await this.computer.addParagraph("The traveller searched for love.", {
      instant: true,
      className: "inserted",
    });
    await this.computer.addParagraph(
      "The mountains grew shorter. The oceans grew smaller. Every uncertain sentence disappeared.",
      { instant: true, className: "inserted" }
    );
    await this.say(COPY.correctedAtros);

    this.computer.pulseUpload();
    await this.computer.moveCursorTo(this.computer.uploadBtn, { duration: 500 });
    this.computer.cursorClick();
    this.audio.sfx("upload");
    await this.computer.systemFlash({
      eyebrow: "ATROS",
      title: "STORY CORRECTED",
      sub: "UPLOAD COMPLETE",
      kind: "good",
      duration: 1500,
    });

    this.dialogue.hide();
    this.audio.setMood("tension", 1.6);
    this.audio.sfx("heartbeat");
    this.audio.sfx("breath", { duration: 7.2, intensity: 0.045 });
    await this.overlays.showInterlude({
      ...FAKE_ENDING,
      toBlack: true,
      disabledAction: "RESTART",
    });
    this.overlays.hideLetterbox();

    this.hideComputer();
    this.setString(12, { silent: true });
    apt.character.wakeAt(-1.6, -1.1, 0.35);
    apt.character.setPose("tired", "scared");
    this.cut("apartment", "remove");
    this.audio.setMood("room", 1.5);
    this.audio.sfx("breath", { duration: 6.4, intensity: 0.058 });
    this.audio.sfx("heartbeat");
    await this.overlays.wakeFromBlack(2600);
    this.audio.sfx("gasp");
    const wakingHeart = this.pulseHeart(7, 700);
    this.audio.sfx("breath", { duration: 8.2, intensity: 0.064 });
    await wait(500);
    const flinch = apt.character.playGesture("flinch", 1400);
    await wait(700);
    await flinch;
    await wakingHeart;
    await wait(300);

    await this.confrontationSequence();
  }

  async confrontationSequence() {
    const apt = this.apartment;
    this.setClock("10:02");
    this.audio.setMood("tension", 2);
    this.cut("apartment", "remove");
    apt.character.setPose("stand", "worried");
    await this.say(COPY.confrontation);

    apt.character.setPose("stand", "determined");
    this.cut("apartment", "bookshelf", { flash: true });
    const walk = apt.character.walkTo(-3.05, 1.35, { speed: 1.0 });
    await this.say([COPY.bookshelfIntro[0]]);
    await walk;
    apt.character.setPose("reach", "sad");
    this.cut("apartment", "book");

    const flipping = apt.flipBookPages(5);
    await this.say([COPY.bookshelfIntro[1]]);
    await flipping;

    const returnWalk = apt.character.walkTo(-1.6, -1.0, { speed: 1.2, rotY: 0.5 });
    await this.say(COPY.bookshelf.slice(0, 2));
    this.cut("apartment", "closeFace", { flash: true });
    await returnWalk;
    await this.say(COPY.bookshelf.slice(2));
    await wait(350);

    apt.character.setPose("stand", "determined");
    await this.removeChoiceSequence();
  }

  async removeChoiceSequence() {
    // The pulse starts while she is still deciding, then runs continuously
    // through the removal and the silence that follows.
    this.audio.startHeartbeat({ interval: 860, volume: 0.9 });
    await this.say(COPY.removeResolve);
    const removeId = await this.ask("remove");
    await this.afterRemove(removeId);
  }

  async afterRemove(removeId) {
    const apt = this.apartment;
    if (removeId === "keep") {
      this.audio.stopHeartbeat();
      await this.say(COPY.keepAtros);
      await this.cutThread({ redFlash: 1200 });
      await wait(500);
      await this.fail("atros", { skipChoice: "remove" });
      return;
    }

    this.addOptionDelta("remove", removeId);
    this.overlays.showLetterbox();
    this.cut("apartment", "remove", { flash: true });
    apt.character.setPose("strain", "pained");
    this.audio.setHeartbeatInterval(560);
    this.audio.sfx("paralysis", { duration: 4.2 });
    this.audio.sfx("breath", { duration: 6.4, intensity: 0.064 });
    await this.say(COPY.removal);
    this.audio.sfx("buzz", { duration: 1.6 });
    this.overlays.redFlash(750);
    this.world.flyTo({
      pos: [0.12, 1.62, 1.2],
      target: [-1.75, 1.4, -1.05],
      fov: 33,
      duration: 1500,
    });
    await apt.removeImplant();
    // Kill every noise layer the moment the implant is out: paralysis hiss,
    // breath cycles, and the mechanical buzz all stop here. Only the
    // heartbeat, the gasp, and dialogue remain.
    this.audio.stopAllNoise();
    this.audio.sfx("gasp");
    this.audio.setHeartbeatInterval(780);
    this.audio.stopBuzz({ immediate: true });
    this.audio.stopPresence({ immediate: true });
    this.audio.setMood("silence", 0.12);
    apt.character.setPose("stand", "sad");
    this.overlays.hideLetterbox();

    this.cut("apartment", "window", { flash: true });
    await this.say(COPY.silence);
    this.audio.sfx("whoosh");
    await this.say(COPY.throwAway);
    this.audio.stopHeartbeat();
    apt.character.setPose("stand", "determined");

    await this.rewriteSequence();
  }

  async rewriteSequence() {
    const apt = this.apartment;
    this.audio.stopBuzz();
    this.audio.stopPresence();
    this.audio.setMood("free", 2);
    apt.character.setPose("stand", "determined");
    apt.sitAtDesk();
    apt.character.setExpression("determined");
    this.cut("apartment", "desk", { flash: true });
    this.showComputer({ time: "10:14" });
    this.setClock("10:14");
    this.computer.setFileTitle("unresolved.snippet");
    await wait(450);

    const inserted = [...this.computer.docEl.querySelectorAll("p.inserted")];
    const targets = inserted.length
      ? inserted
      : [...this.computer.docEl.querySelectorAll("p")].slice(-2);
    await this.computer.deleteParagraphs(targets, { withCursor: true });

    await this.computer.addParagraph("The traveller searched.", { cps: 56, caret: true });
    await this.computer.addParagraph("The traveller wandered.", { cps: 56, caret: true });
    await this.computer.addParagraph("The traveller kept walking.", { cps: 56, caret: true });
    await this.computer.addParagraph("Nothing else.", { cps: 56, caret: true });
    await this.say(COPY.rewrite);

    this.computer.pulseUpload();
    await this.computer.moveCursorTo(this.computer.uploadBtn, { duration: 650 });
    this.computer.cursorClick();
    this.audio.sfx("upload");
    await this.computer.systemFlash({
      eyebrow: "THE LOOP",
      title: "UPLOAD SUCCESSFUL",
      sub: "NO PERMISSION REQUIRED",
      kind: "good",
      duration: 1900,
    });
    this.audio.sfx("chime");
    await this.say(COPY.uploadSuccess);

    this.hideComputer();
    await this.runChoiceSequence();
  }

  async runChoiceSequence() {
    const apt = this.apartment;
    this.cut("apartment", "wide", { flash: true });
    apt.standAtDesk();
    apt.character.setExpression("worried");
    this.setClock("10:19");
    this.audio.setMood("free", 2);
    await wait(400);

    const runId = await this.ask("run");
    await this.afterRun(runId);
  }

  async afterRun(runId) {
    const apt = this.apartment;
    if (runId === "stay") {
      await this.say(COPY.stay);
      await this.cutThread({ redFlash: 1200 });
      await wait(500);
      await this.fail("city", { skipChoice: "run" });
      return;
    }

    this.addOptionDelta("run", runId);
    apt.character.showBag(true);
    apt.character.setExpression("scared");
    // Escape carries only the body's own noise: heartbeat, breathing, and
    // the foley of packing. No ambient drone or mechanical presence.
    this.audio.stopBuzz();
    this.audio.stopPresence({ immediate: true });
    this.audio.stopHeartbeat();
    this.audio.setMood("silence", 0.35);
    this.audio.startHeartbeat({ interval: 720, volume: 0.85 });
    this.audio.sfx("breath", { duration: 8.2, intensity: 0.052 });
    await this.say(COPY.escape);
    this.audio.sfx("drawer");
    apt.character.setExpression("determined");
    await this.packSequence();
  }

  async packSequence() {
    const apt = this.apartment;
    this.cut("apartment", "pack", { flash: true });
    this.setClock("10:21");
    await apt.showPackOptions();
    const packId = await this.ask("pack");
    await this.afterPack(packId);
  }

  async afterPack(packId) {
    const apt = this.apartment;
    this.addOptionDelta("pack", packId);
    apt.character.setExpression(packId === "pen" ? "determined" : "worried");
    await this.say(packId === "laptop" ? COPY.laptop : COPY.pen);
    apt.hidePackOptions();
    apt.character.showBag(true);
    this.audio.sfx("breath", { duration: 5.4, intensity: 0.05 });
    this.audio.sfx("zip");

    this.cut("apartment", "door", { flash: true });
    apt.character.setExpression("determined");
    this.audio.sfx("footsteps", { duration: 1.9, interval: 0.44 });
    const walking = apt.character.walkTo(3.05, 3.1, { rotY: 0, speed: 1.3 });
    await this.say(COPY.leave);
    await walking;
    this.audio.sfx("door");
    this.audio.stopHeartbeat();

    await this.overlays.fadeOut(650);
    await this.finaleSequence();
  }

  async finaleSequence() {
    const fin = this.finale;
    fin.resetStreet();
    fin.character.setExpression("determined");
    this.world.setEnvironment("finale", {
      pos: fin.shots.street.pos,
      target: fin.shots.street.target,
      fov: fin.shots.street.fov,
    });
    this.audio.stopHeartbeat();
    this.audio.setMood("finale", 2.5);
    this.setClock("10:24");
    this.stringMeter.show();
    await this.overlays.fadeIn(700);
    await wait(450);

    await this.say(COPY.finaleIntro);
    await this.takeChoiceSequence();
  }

  async takeChoiceSequence() {
    this.cut("finale", "vehicles", { flash: true });
    await wait(350);
    await this.say(COPY.finaleChoice);
    const takeId = await this.ask("take");
    await this.afterTake(takeId);
  }

  async afterTake(takeId) {
    const fin = this.finale;
    if (takeId === "car") {
      this.setString(50);
      this.cut("finale", "street");
      fin.character.setExpression("determined");
      this.dialogue.hide();
      await fin.enterCar();
      await this.overlays.fadeOut(520);
      const horizon = fin.shots.horizon;
      this.world.setEnvironment("finale", {
        pos: horizon.pos,
        target: horizon.target,
        fov: horizon.fov,
      });
      this.audio.setMood("finale", 2);
      await this.overlays.fadeIn(620);
      this.overlays.showLetterbox();
      this.audio.sfx("engine", { duration: 5.9 });
      const drive = fin.startCarDrive();
      this.world.flyTo({
        pos: fin.shots.horizonChase.pos,
        target: fin.shots.horizonChase.target,
        duration: 5200,
      });
      this.dialogue.show();
      void this.dialogue.say("narration", COPY.car[0][1]);
      await drive;
      await wait(250);
      this.dialogue.hide();
      this.overlays.hideLetterbox();
      await this.finishEnding(2);
      return;
    }

    this.overlays.showLetterbox();
    this.cut("finale", "bike", { flash: true });
    fin.character.setExpression("determined");
    this.dialogue.hide();
    await fin.enterBike();
    const chase = fin.startBikeChase();
    // The chase is carried by the siren, the pedals, and her own body. No
    // ambient score, so nothing can read as mechanical buzzing.
    this.audio.setMood("silence", 0.5);
    this.audio.sfx("pedal", { duration: 6.5 });
    this.audio.sfx("siren", { duration: 8.5 });
    this.audio.sfx("breath", { duration: 7.5, intensity: 0.038 });
    const heart = this.pulseHeart(7, 780);
    this.dialogue.show();
    void this.dialogue.say("narration", COPY.bike[0][1]);
    await chase;
    await heart;
    await wait(700);
    this.dialogue.hide();

    await this.cutThread({ redFlash: 1000 });
    await wait(900);
    this.overlays.flash(260, { strong: true });
    this.overlays.redFlash(700);
    await wait(420);
    await this.overlays.fadeOut(850);
    this.overlays.hideLetterbox();
    this.stringMeter.hide();

    const apt = this.apartment;
    apt.resetMorning();
    apt.setClock("06:30");
    this.world.setEnvironment("apartment", {
      pos: apt.shots.sleep.pos,
      target: apt.shots.sleep.target,
      fov: apt.shots.sleep.fov,
    });
    this.audio.setMood("room", 1.5);
    this.audio.sfx("heartbeat");
    this.audio.sfx("breath", { duration: 5.2, intensity: 0.05 });
    await this.overlays.fadeIn(700);
    await wait(450);
    await this.say(COPY.morningAgain);
    await wait(450);

    await this.finishEnding(1);
  }

  async finishEnding(number) {
    this.dialogue.hide();
    this.overlays.hideTip();
    this.overlays.hideLetterbox();
    this.hideComputer();
    this.stringMeter.hide();
    this._clearFailedChoice();
    this.audio.stopBuzz();
    this.audio.stopPresence();
    this.audio.stopHeartbeat();
    this.audio.stopAllNoise();
    this.audio.setMood("ending", 2);
    recordEnding(number);
    this.overlays.updateEndings(state.endings);

    const copy = ENDINGS[number];
    const action = await this.overlays.showEnding({
      number,
      title: copy.title,
      sub: copy.sub,
      body: copy.body,
      foot: `ENDINGS FOUND ${endingCount()} / 2`,
    });

    if (action === "again") {
      await this.overlays.fadeOut(450);
      state.loop = 1;
      resetForNewRun();
      this.stringMeter.setValue(50, { silent: true });
      this.stringMeter.setLoop(1, "06:30", { instant: true });
      this.audio.setMood("room", 1.5);
      await this.runLoop({ fromFail: true });
      return;
    }

    this.returnToTitle();
  }

  returnToTitle() {
    this.dialogue.hide();
    this.hideComputer();
    this.stringMeter.hide();
    this.overlays.hideTip();
    this.overlays.hideLetterbox();
    this._clearFailedChoice();
    this.audio.stopBuzz();
    this.audio.stopPresence();
    this.audio.stopHeartbeat();
    const city = this.city;
    this.world.setEnvironment("city", {
      pos: city.titlePos,
      target: city.titleTarget,
      fov: 42,
    });
    this.audio.setMood("title", 2.5);
    this.overlays.updateEndings(state.endings);
    this.overlays.fadeIn(650);
    this.overlays.showTitle();
  }

  async fail(kind = "atros", { skipChoice = null } = {}) {
    this.dialogue.hide();
    this.overlays.hideTip();
    this.overlays.hideLetterbox();
    this.failSkip?.hide();
    this._rememberFailedChoice(skipChoice);
    this.audio.stopBuzz();
    this.audio.stopPresence();
    this.audio.stopHeartbeat();
    this.audio.stopAllNoise();
    this.audio.setMood("fail", 1.2);
    const copy = FAILS[kind] || FAILS.atros;

    await this.overlays.showFail({
      title: copy.title,
      sub: copy.sub,
      body: copy.body,
    });

    await this.overlays.fadeOut(750);
    this.hideComputer();
    this.stringMeter.hide();
    state.loop += 1;
    resetForLoop();
    this.stringMeter.setValue(50, { silent: true });
    this.stringMeter.setLoop(state.loop, "06:30", { instant: true });
    this.audio.setMood("room", 1.5);
    await this.runLoop({ fromFail: true });
  }

  async cutThread({ redFlash = 1100, waitMs = 420 } = {}) {
    await wait(waitMs);
    this.stringMeter.snip();
    if (redFlash) this.overlays.redFlash(redFlash);
  }

  async pulseHeart(beats = 4, interval = 850) {
    for (let i = 0; i < beats; i++) {
      this.audio.sfx("heartbeat");
      if (i < beats - 1) await wait(interval);
    }
  }

  async say(lines, gap = 130) {
    for (const [speaker, text] of lines) {
      await this.dialogue.say(speaker, text);
      if (gap) await wait(gap);
    }
  }

  ask(key) {
    const data = CHOICES[key];
    this.dialogue.hide();
    this.lastChoice = this.checkpointFor(key);
    return this.choices.ask(data.prompt, data.options, {
      kicker: data.kicker,
      sub: data.sub,
    });
  }

  addOptionDelta(key, id) {
    const option = CHOICES[key].options.find((item) => item.id === id);
    if (option?.delta) this.addString(option.delta);
  }

  addString(delta) {
    const next = Math.max(0, Math.min(100, state.string + delta));
    state.string = next;
    this.stringMeter.setValue(next);
  }

  setString(value, { silent = false, red = false } = {}) {
    state.string = Math.max(0, Math.min(100, value));
    this.stringMeter.setValue(state.string, { silent });
    if (red && state.string <= 0) this.overlays.redFlash(1000);
  }

  setClock(time) {
    this.stringMeter.setClock(time);
    this.world.envs.get("apartment")?.setClock?.(time);
  }

  showComputer(options = {}) {
    if (options.time) this.setClock(options.time);
    this.stringMeter.show();
    this.computer.show(options);
  }

  hideComputer() {
    this.computer.hide();
  }

  cut(name, shot, { flash = false, strong = false } = {}) {
    const env = this.world.ensure(name);
    const data =
      typeof shot === "string"
        ? env.shots?.[shot] || env.stages?.[shot]
        : shot;
    if (!data) throw new Error(`Unknown shot for ${name}: ${shot}`);
    this.world.setEnvironment(name, {
      pos: data.pos,
      target: data.target,
      fov: data.fov ?? null,
    });
    if (flash) this.overlays.flash(typeof flash === "number" ? flash : 260, { strong });
  }
}
