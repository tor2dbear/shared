// Text sizes come from the type scale (tor2dbear/shared rules/design.md). A font-size – or the size
// in a font shorthand – is var(--step) with no fallback, or inherit; only the root may say 100%.
// Anything else is reported: a number in any unit, a keyword like small, a sum of a token. Every
// stylesheet under src/ is read. A habit is not a guard – this is.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const STEP = /^var\(--[\w-]+\)$/;
const ROOT = /^(html|:root)$/;

function sizeOf(property: string, value: string): string {
  if (property === "font-size") return value;
  // The shorthand: the size is the last word before "/" or before the family.
  const before = (value.split("/")[0] ?? "").trim();
  if (/^(inherit|initial|unset|revert)$/i.test(before)) return before;
  const words = before.match(/var\([^()]*(?:\([^()]*\))?[^()]*\)|\S+/g) ?? [];
  return words.find((w) => /\d|^var\(/i.test(w) && !/^\d{3}$/.test(w)) ?? words[words.length - 1] ?? "";
}

export function looseSizes(css: string): string[] {
  const found: string[] = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (rule[1] ?? "").trim();
    for (const d of (rule[2] ?? "").matchAll(/(?<![-\w])(font-size|font)\s*:\s*([^;]+)/gi)) {
      const property = (d[1] ?? "").toLowerCase();
      const value = (d[2] ?? "").replace(/\s*!important\s*$/i, "").trim();
      const size = sizeOf(property, value).trim();
      if (STEP.test(size) || /^inherit$/i.test(size)) continue;
      if (size === "100%" && ROOT.test(selector)) continue;
      found.push(`${selector} { ${property}: ${value} }`);
    }
  }
  return found;
}

function stylesheets(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? stylesheets(join(dir, e.name)) : e.name.endsWith(".css") ? [join(dir, e.name)] : []
  );
}

describe("the type scale", () => {
  it("every font-size under src/ is a step of the scale", () => {
    // From the project root, where vitest runs: under jsdom, import.meta.url is not a file URL.
    const found = stylesheets("src").flatMap((f) => looseSizes(readFileSync(f, "utf8")).map((l) => `${f}: ${l}`));
    expect(found).toEqual([]);
  });

  it("reports what is not a step, in any spelling", () => {
    const loose = [
      "p { font-size: 14px }",
      "p { font-size:12PX }",
      "p { font-size: 1.2ch }",
      "p { font-size: 12 }",
      "p { font-size: small }",
      "p { font-size: var(--t-body, 14px) }",
      "p { font-size: calc(var(--t-body) * 1.2) }",
      "p { font-size: max(16px, var(--t-body)) }",
      "p { font-size: 100% }",
      "h1 { font: 600 2rem/1.1 serif }",
      "h1 { font: italic bold 12px/30px Georgia, serif }",
    ];
    for (const css of loose) expect(looseSizes(css), css).toHaveLength(1);
  });

  it("leaves the steps, inherit, the root's 100% and the scale's own definitions alone", () => {
    const fine = [
      ":root { --t-body: 1rem; --t-display: clamp(2rem, 1.5rem + 2.5vw, 3.25rem) }",
      "p { font-size: var(--t-body) }",
      "p { font: 400 var(--t-body) / 1.6 var(--font-ui) }",
      "p { font: 600 var(--t-body) var(--font-ui) }",
      "button { font: inherit }",
      "small { font-size: inherit }",
      "html { font-size: 100% }",
      "p { font-variant: small-caps; font-weight: 600 }",
    ];
    for (const css of fine) expect(looseSizes(css), css).toEqual([]);
  });
});
