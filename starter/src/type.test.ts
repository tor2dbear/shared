// Text sizes come from the type scale (tor2dbear/shared rules/design.md). A font-size is
// var(--step) with no fallback, or inherit; only the root may say 100%. The font shorthand carries no
// size – it is inherit or a system-font keyword – since which of its words is the size cannot be told
// reliably. Anything else is reported. Every stylesheet under src/ is read. A habit is not a guard.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const STEP = /^var\(\s*--[\w-]+\s*\)$/i;
// The root, qualified or not (html, :root, :root[data-theme="dark"], html.x), alone or in a list of roots.
const ROOT_ONE = /^(html|:root)(\[[^\]]*\]|\.[\w-]+|:not\([^()]*\))*$/i;
const isRoot = (selector: string) => selector.split(",").every((one) => ROOT_ONE.test(one.trim()));
const SHORTHAND_OK = /^(inherit|initial|unset|revert|caption|icon|menu|message-box|small-caption|status-bar)$/i;

function loose(property: string, value: string, selector: string): boolean {
  if (property === "font") return !SHORTHAND_OK.test(value);
  if (STEP.test(value) || /^inherit$/i.test(value)) return false;
  return !(value === "100%" && isRoot(selector));
}

// Declarations with the selector they stand under, nested blocks included, strings emptied and
// comments dropped in one pass: a brace, a "font-size:" or a "/*" inside content: "…" is text.
function declarations(css: string): { selector: string; text: string }[] {
  const out: { selector: string; text: string }[] = [];
  const stack = [{ selector: "", text: "" }];
  let buf = "";
  let quote = "";
  let escaped = false;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]!;
    if (!quote && ch === "/" && css[i + 1] === "*") {
      const close = css.indexOf("*/", i + 2);
      i = close < 0 ? css.length : close + 1;
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) {
        quote = "";
        buf += ch;
      }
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
      if (loose(property, value, selector)) found.push(`${selector} { ${property}: ${value} }`);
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

  it("reports what is not a step, in any spelling, and any size in the shorthand", () => {
    const loose = [
      "p { font-size: 14px }",
      "p { font-size:12PX }",
      "p { font-size: 1.2ch }",
      "p { font-size: 12 }",
      "p { font-size: small }",
      "p { font-size: var(--t-body, 14px) }",
      "p { font-size: var( --t-body , 14px ) }",
      "p { font-size: var(--t-body, var(--f, 14px)) }",
      "p { font-size: calc(var(--t-body) * 1.2) }",
      "p { font-size: max(16px, var(--t-body)) }",
      "p { font-size: 100% }",
      "html body { font-size: 100% }",
      "html, p { font-size: 100% }",
      "h1 { font: 600 2rem/1.1 serif }",
      "p { font: 400 var(--t-body) / 1.6 var(--font-ui) }",
      "p { font: var(--size, calc(14px)) var(--font-ui) }",
      ".card { font-size: 14px; &:hover { color: red; } }",
      'p { font-size: 14px; content: "{"; }',
      'p::before { content: "/*"; font-size: 14px; } p::after { content: "*/"; }',
      "@media (min-width: 40rem) { p { font-size: 1.1rem } }",
    ];
    for (const css of loose) expect(looseSizes(css), css).toHaveLength(1);
  });

  it("leaves the steps, inherit, the root's 100%, the scale's own definitions and strings alone", () => {
    const fine = [
      ":root { --t-body: 1rem; --t-display: clamp(2rem, 1.5rem + 2.5vw, 3.25rem) }",
      "p { font-size: var(--t-body) }",
      "p { font-size: var( --t-body ) }",
      "button { font: inherit }",
      "small { font-size: inherit }",
      "html { font-size: 100% }",
      "html, :root { font-size: 100% }",
      ':root[data-theme="dark"] { font-size: 100% }',
      "p { font-variant: small-caps; font-weight: 600; font-family: var(--font-ui) }",
      ".card { font-size: var(--t-body); &:hover { font-size: var(--t-small); } }",
      'p::before { content: "}"; font-size: var(--t-small) }',
      'p::before { content: "font-size: 14px"; font-size: var(--t-body); }',
      "p { /* font-size: 14px */ font-size: var(--t-body) }",
    ];
    for (const css of fine) expect(looseSizes(css), css).toEqual([]);
  });
});
