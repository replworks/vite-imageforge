import { describe, expect, it } from "vitest";
import { transformJsx } from "../src/jsx-transformer.js";

const IMPORT =
  '\nimport { forgeSrc as __imageForgeSrc } from "@replworks/vite-imageforge/runtime";\n';

function transform(source: string, prefix = "if-"): string {
  const output = transformJsx(source, "a.tsx", prefix);
  expect(output).not.toBeNull();
  expect(output!.endsWith(IMPORT)).toBe(true);
  return output!.slice(0, -IMPORT.length);
}

function options(tokens: string): unknown {
  const output = transform(`<img src={a} className="${tokens}" />`);
  return JSON.parse(/\(a, (.*)\)\}/.exec(output)![1]);
}

describe("tokens", () => {
  it.each([
    ["if-w-480", { w: 480 }],
    ["if-w-9999 if-h--5 if-q-0", { w: 2000, h: 0, q: 1 }],
    ["if-w-1 if-fit", { w: 1, fit: "fit" }],
    ["if-w-1 if-fill", { w: 1, fit: "fill" }],
    ["if-w-1 if-crop", { w: 1, fit: "fill" }],
    ["if-w-1 if-fit-auto", { w: 1, fit: "auto" }],
    ["if-w-1 if-webp", { w: 1, f: "webp" }],
    ["if-w-1 if-avif", { w: 1, f: "avif" }],
    ["if-w-1 if-jpeg", { w: 1, f: "jpeg" }],
    ["if-w-1 if-png", { w: 1, f: "png" }],
    ["if-w-1 if-png if-auto", { w: 1 }],
    ["if-w-1 if-w-2", { w: 2 }],
    ["if-webp", { f: "webp", w: 0 }],
  ])("%s", (tokens, expected) => {
    expect(options(tokens)).toEqual(expected);
  });
});

describe("transformJsx", () => {
  it("wraps an expression and keeps other words", () => {
    expect(
      transform('<img src={a.b ?? c} className="rounded  if-w-480 if-x" />'),
    ).toBe(
      '<img src={__imageForgeSrc(a.b ?? c, {"w":480})} className="rounded if-x" />',
    );
  });

  it("wraps a literal and removes an empty className", () => {
    expect(transform('<img src="/a&amp;b.png" className="if-w-4" />')).toBe(
      '<img src={__imageForgeSrc("/a&b.png", {"w":4})}  />',
    );
    expect(transform('<img src="/a.png" className={"if-w-4"} />')).toBe(
      '<img src={__imageForgeSrc("/a.png", {"w":4})}  />',
    );
  });

  it("reads the direct string arguments of class helpers together", () => {
    for (const helper of ["cn", "clsx", "twMerge"]) {
      expect(
        transform(
          `<img src={a} className={${helper}('if-w-4 b', on && 'if-w-8', 'if-w-6')} />`,
        ),
      ).toBe(
        `<img src={__imageForgeSrc(a, {"w":6})} className={${helper}('b', on && 'if-w-8', '')} />`,
      );
    }
  });

  it("ignores strings that are not class literals", () => {
    for (const value of [
      "{on && 'if-w-4'}",
      "{on ? 'if-w-4' : ''}",
      "{`if-w-4`}",
      "{name}",
      "{cn(on && 'if-w-4', ['if-w-4'], { 'if-w-4': on })}",
      "{other('if-w-4')}",
      '"if-unknown"',
    ]) {
      expect(
        transformJsx(
          `const name = 'if-w-4'; <img src={a} className=${value} />`,
          "a.tsx",
          "if-",
        ),
      ).toBeNull();
    }
  });

  it("removes tokens from an element without src and changes nothing else", () => {
    expect(transform('<Pic {...p} srcSet="x" className="a if-w-4" />')).toBe(
      '<Pic {...p} srcSet="x" className="a" />',
    );
  });

  it("uses a custom prefix", () => {
    expect(transform('<img src={a} className="if-w-4 m-w-8" />', "m-")).toBe(
      '<img src={__imageForgeSrc(a, {"w":8})} className="if-w-4" />',
    );
  });

  it("keeps the line of every later statement", () => {
    const source = `"use client";
const x = (
  <img
    className="
      if-w-4
      if-crop
    "
    src={
      a // why
    }
  />
);
export const last = 1;
`;
    const output = transform(source);
    const line = (text: string) =>
      text.split("\n").indexOf("export const last = 1;");
    expect(line(output)).toBe(line(source));
    expect(output.startsWith('"use client";')).toBe(true);
    expect(() =>
      transformJsx(output + ' <b className="if-w-1" />', "a.tsx", "if-"),
    ).not.toThrow();
  });

  it("avoids a name the file already uses", () => {
    const output = transformJsx(
      'const __imageForgeSrc = 1; <img src={a} className="if-w-4" />',
      "a.jsx",
      "if-",
    );
    expect(output).toContain("forgeSrc as __imageForgeSrc_ ");
  });

  it("fails on a file it cannot parse and skips one without the prefix", () => {
    expect(() =>
      transformJsx('<img className="if-w-4"', "a.tsx", "if-"),
    ).toThrow();
    expect(transformJsx("<img", "a.tsx", "if-")).toBeNull();
  });
});
