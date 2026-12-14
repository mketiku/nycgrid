import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { afterEach, vi } from "vitest";

// Bind happy-dom's localStorage/sessionStorage to globalThis to bypass Node 24+ experimental native storage warnings/errors
if (typeof window !== "undefined") {
  const win = window as Window & { Storage?: new () => Storage };
  // If native Node web storage shadowed or broke happy-dom's window storage, instantiate clean fallbacks
  if (!win.localStorage && win.Storage) {
    Object.defineProperty(win, "localStorage", {
      value: new win.Storage(),
      writable: true,
      configurable: true,
    });
  }
  if (!win.sessionStorage && win.Storage) {
    Object.defineProperty(win, "sessionStorage", {
      value: new win.Storage(),
      writable: true,
      configurable: true,
    });
  }

  Object.defineProperty(globalThis, "localStorage", {
    value: window.localStorage,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    value: window.sessionStorage,
    writable: true,
    configurable: true,
  });
}

// happy-dom 21 rejects Animation.finished on cancel() without marking the promise as
// handled, unlike browsers (the Web Animations spec marks it handled). Motion cancels
// running animations on unmount and never awaits `finished`, so each cancel surfaced as
// an unhandled AbortError that failed the run. Mark the promise handled before cancelling.
if (typeof window !== "undefined" && typeof window.Animation === "function") {
  const animationProto = window.Animation.prototype;
  const originalCancel = animationProto.cancel;
  animationProto.cancel = function cancel(this: Animation) {
    this.finished.catch(() => {});
    return originalCancel.call(this);
  };
}

// happy-dom's Web Animations support is incomplete: cancel() leaves a rejected `finished` promise in place,
// so interrupted motion animations surface as unhandled AbortErrors and exits never complete.
// Component tests assert behaviour, not animation, so skip animations entirely.
MotionGlobalConfig.skipAnimations = true;

vi.mock("@vercel/analytics/next", () => ({
  Analytics: () => null,
}));

afterEach(() => {
  cleanup();
});
