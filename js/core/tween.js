export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (v - a) / (b - a || 1);

export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInCubic = (t) => t * t * t;
export const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
export const easeInOutQuart = (t) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
export const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const smoothstep = (t) => t * t * (3 - 2 * t);

/**
 * Promise-based RAF tween.
 * Returns a promise that resolves with {cancelled}.
 */
export function tween({
  duration = 800,
  delay = 0,
  ease = easeInOutCubic,
  onUpdate = () => {},
  onComplete = () => {},
} = {}) {
  let cancelled = false;
  let raf = 0;
  let timer = 0;

  const promise = new Promise((resolve) => {
    const start = performance.now() + delay;

    const finish = () => {
      if (cancelled) return;
      onComplete();
      resolve({ cancelled: false });
    };

    const frame = (now) => {
      if (cancelled) return;
      const elapsed = now - start;
      if (elapsed < 0) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const t = duration <= 0 ? 1 : clamp(elapsed / duration);
      onUpdate(ease(t), t);
      if (t >= 1) finish();
      else raf = requestAnimationFrame(frame);
    };

    timer = setTimeout(() => {
      if (!cancelled) raf = requestAnimationFrame(frame);
    }, Math.max(0, delay));
  });

  promise.cancel = () => {
    cancelled = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
  };

  return promise;
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function damp(current, target, smoothing, dt) {
  return lerp(current, target, 1 - Math.exp(-smoothing * dt));
}

export function randomRange(a, b) {
  return a + Math.random() * (b - a);
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
