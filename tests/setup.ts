import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";

Object.defineProperty(window, "speechSynthesis", {
  writable: true,
  value: {
    cancel: () => {},
    speak: () => {}
  }
});

Object.defineProperty(globalThis, "SpeechSynthesisUtterance", {
  writable: true,
  value: class SpeechSynthesisUtterance {
    lang = "";
    rate = 1;
    constructor(public text: string) {}
  }
});
