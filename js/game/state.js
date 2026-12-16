const SAVE_KEY = "the-loop.save.v1";
const VALID_ENDINGS = [1, 2];

function normalizeEndings(value) {
  if (!Array.isArray(value)) return [];
  // Older saves could contain the same ending as both "1" and 1.
  // Normalize before building the Set so the tracker can never count it twice.
  return [...new Set(value.map(Number).filter((n) => VALID_ENDINGS.includes(n)))];
}

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { endings: [], muted: false };
    const parsed = JSON.parse(raw);
    return {
      endings: normalizeEndings(parsed.endings),
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { endings: [], muted: false };
  }
}

const saved = readSave();
const initialEndings = normalizeEndings(saved.endings);

export const state = {
  string: 50,
  loop: 1,
  flags: {},
  endings: new Set(initialEndings),
  muted: saved.muted,
  running: false,
};

export function resetForLoop() {
  state.string = 50;
  state.flags = {};
}

export function resetForNewRun() {
  state.loop = 1;
  resetForLoop();
}

export function saveState() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ endings: [...state.endings], muted: state.muted })
    );
  } catch {
    /* storage may be unavailable; the game still works */
  }
}

export function recordEnding(number) {
  const value = Number(number);
  if (!VALID_ENDINGS.includes(value)) return;
  state.endings.add(value);
  saveState();
}

export function hasEnding(number) {
  return state.endings.has(Number(number));
}

export function endingCount() {
  return [...state.endings].filter((n) => VALID_ENDINGS.includes(Number(n))).length;
}
