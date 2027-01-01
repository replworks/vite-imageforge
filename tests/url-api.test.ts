import { describe, expect, it } from "vitest";
import { imageForge as defaultImageForge } from "../src/runtime.js";
import {
  forgeSrcWithSettings,
  imageForgeWithSettings,
} from "../src/url-api.js";

const settings = { baseUrl: "https://img.repl.net", service: "filmo" };

describe("imageForge", () => {
  it("returns null for an empty path", () => {
    for (const path of [null, undefined, ""]) {
      expect(imageForgeWithSettings(path, { w: 480 }, settings)).toBeNull();
    }
  });

  it("returns absolute URLs unchanged", () => {
    for (const url of [
      "https://a.test/b.jpg",
      "http://a.test/b.jpg",
      "//a.test/b.jpg",
      "data:image/png;base64,AA",
      "blob:https://a.test/1",
    ]) {
      expect(imageForgeWithSettings(url, { w: 480 }, settings)).toBe(url);
    }
  });

  it("returns the root path without a width or a service", () => {
    expect(imageForgeWithSettings("cat.jpg", { h: 9 }, settings)).toBe(
      "/cat.jpg",
    );
    expect(
      imageForgeWithSettings("/cat.jpg", { w: 480 }, { baseUrl: "x" }),
    ).toBe("/cat.jpg");
    expect(defaultImageForge("/cat.jpg", { w: 480 })).toBe("/cat.jpg");
  });

  it("lists the given options in order without changing them", () => {
    expect(
      imageForgeWithSettings(
        "cat.jpg",
        { f: "webp", q: 999, fit: "fill", h: null, w: 5000 },
        settings,
      ),
    ).toBe("https://img.repl.net/filmo/cat.jpg?w=5000&fit=fill&q=999&f=webp");
  });

  it("keeps a query and drops a fragment", () => {
    expect(imageForgeWithSettings("/a.png?v=1#x", { w: 0 }, settings)).toBe(
      "https://img.repl.net/filmo/a.png?v=1&w=0",
    );
  });
});

describe("forgeSrc", () => {
  it("changes only a path with a single leading slash", () => {
    expect(forgeSrcWithSettings("/a.png", { w: 96 }, settings)).toBe(
      "https://img.repl.net/filmo/a.png?w=96",
    );
    const blob = new Blob();
    for (const value of [
      null,
      undefined,
      "",
      "a.png",
      "./a.png",
      "//b/a",
      blob,
    ]) {
      expect(forgeSrcWithSettings(value, { w: 96 }, settings)).toBe(value);
    }
  });
});
