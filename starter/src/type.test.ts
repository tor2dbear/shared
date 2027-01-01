// Text sizes come from the type scale (tor2dbear/shared rules/design.md). A font-size – or the size
// in a font shorthand – is var(--step) with no fallback, or inherit; only the root may say 100%.
// Anything else is reported: a number in any unit, a keyword like small, a sum of a token. Every
// stylesheet under src/ is read. A habit is not a guard – this is.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const STEP = /^var\(--[\w-]+\)$/;
const ROOT = /^(html|:root)$/;
const SIZE_WORD = /^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|smaller|larger)$/i;
// A length (not an angle like oblique's 10deg, not a weight like 400).
const LENGTH = /^[+-]?(\d+\.?\d*|\.\d+)(px|rem|em|ex|rex|ch|rch|cap|rcap|ic|ric|lh|rlh|vw|vh|vi|vb|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|cqw|cqh|cqi|cqb|cqmin|cqmax|pt|pc|in|cm|mm|q|%)$/i;
const isSize = (w: string) => LENGTH.test(w) || SIZE_WORD.test(w);

// What in a declaration's value is a size that is not a step. A font-size is one value; in the font
// shorthand every word is looked at (outside quoted family names), since which word is the size
// cannot be told from names alone: a length, a size keyword, a var() whose fallback is one, or a
// function over tokens is loose wherever it stands; a weight (400, or var(--w, 400)), an angle
// (oblique 10deg), a line-height after "/" and the family are not sizes.
function looseIn(property: string, value: string, selector: string): boolean {
  if (property === "font-size") {
    if (STEP.test(value) || /^inherit$/i.test(value)) return false;
    return !(value === "100%" && ROOT.test(selector));
  }
  if (/^(inherit|initial|unset|revert)$/i.test(value)) return false;
  const size = (value.replace(/"[^"]*"|'[^']*'/g, "").split("/")[0] ?? "");
  const words = size.match(/[\w-]+\((?:[^()]|\([^()]*\))*\)|\S+/g) ?? [];
  return words.some((w) => {
    if (/^(calc|min|max|clamp)\(/i.test(w)) return true;
    const fallback = w.match(/^var\(--[\w-]+\s*,\s*(.*)\)$/i);
    if (fallback) return isSize((fallback[1] ?? "").trim());
    return isSize(w);
  });
}

// Declarations with the selector they stand under, nested blocks included: a rule's own declarations
// are kept when it also holds a nested rule or an at-rule.
function declarations(css: string): { selector: string; text: string }[] {
  const out: { selector: string; text: string }[] = [];
  const stack = [{ selector: "", text: "" }];
  let buf = "";
  let quote = "";
  let escaped = false;
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    // A brace inside a string (content: "{") is text, not a block.
    if (quote) {
      buf += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === "{") {
      const top = stack[stack.length - 1]!;
      const cut = buf.lastIndexOf(";");
      top.text += buf.slice(0, cut + 1);
      stack.push({ selector: buf.slice(cut + 1).trim(), text: "" });
      buf = "";
    } else if (ch === "}") {
      const block = stack.pop();
      if (block) out.push({ selector: block.selector, text: block.text + buf });
      if (!stack.length) stack.push({ selector: "", text: "" });
      buf = "";
    } else buf += ch;
  }
  return out;
}

export function looseSizes(css: string): string[] {
  const found: string[] = [];
  for (const { selector, text } of declarations(css)) {
    for (const d of text.matchAll(/(?<![-\w])(font-size|font)\s*:\s*([^;]+)/gi)) {
      const property = (d[1] ?? "").toLowerCase();
      const value = (d[2] ?? "").replace(/\s*!important\s*$/i, "").trim();
      if (looseIn(property, value, selector)) found.push(`${selector} { ${property}: ${value} }`);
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
      "p { font: var(--weight) 14px / 1.5 var(--font-ui) }",
      "p { font: bold small var(--font-ui) }",
      ".card { font-size: 14px; &:hover { color: red; } }",
      'p { font-size: 14px; content: "{"; }',
      "p { font: var(--weight, 400) var(--size, 14px) var(--font-ui) }",
      "@media (min-width: 40rem) { p { font-size: 1.1rem } }",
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
      "p { font: 600 var(--t-body) / 1.2 \"Iowan Old Style 2\", serif }",
      ".card { font-size: var(--t-body); &:hover { font-size: var(--t-small); } }",
      "p { font: var(--weight, 400) var(--t-body) var(--font-ui) }",
      "p { font: oblique 10deg var(--t-body) var(--font-ui) }",
      'p::before { content: "}"; font-size: var(--t-small) }',
    ];
    for (const css of fine) expect(looseSizes(css), css).toEqual([]);
  });
});
