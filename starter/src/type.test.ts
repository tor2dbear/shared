// Text sizes come from the type scale (tor2dbear/shared rules/design.md): a font-size that is a
// number rather than a scale token is reported. A habit is not a guard – this is.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// From the project root, where vitest runs: under jsdom, import.meta.url is not a file URL.
const css = readFileSync("src/styles.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// Each font-size / font declaration outside the scale's own definitions (custom properties).
export function looseSizes(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(/(?<![-\w])(font-size|font)\s*:\s*([^;}]+)/g)) {
    const value = (m[2] ?? "").trim();
    const size = (m[1] === "font" ? value.split("/")[0] : value) ?? "";
    if (/\d(px|rem|em|pt|%|vw|vh)|clamp\(/.test(size.replace(/var\([^)]*\)/g, ""))) found.push(`${m[1]}: ${value}`);
  }
  return found;
}

describe("the type scale", () => {
  it("every font-size in the stylesheet is a step of the scale", () => {
    expect(looseSizes(css)).toEqual([]);
  });

  it("reports a loose size, and leaves a scale step and the scale's definitions alone", () => {
    expect(looseSizes("p { font-size: 14px } h1 { font: 600 2rem/1.1 serif }")).toEqual([
      "font-size: 14px",
      "font: 600 2rem/1.1 serif",
    ]);
    expect(looseSizes(":root { --t-body: 1rem } p { font-size: var(--t-body); font: 400 var(--t-body) / 1.6 var(--font-ui) }")).toEqual([]);
  });
});
