import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { contrastRatio, readTokens } from "./contrast";

const css = readFileSync("src/app/globals.css", "utf8");

const themes = {
  dark: readTokens(css, ":root {"),
  light: readTokens(css, ':root[data-theme="light"] {'),
  print: readTokens(css, ":root[data-theme] {"),
};

// [foreground, background, minimum ratio]. 4.5 is the WCAG AA level for text; 3 is for symbols.
const rules: [string, string, number][] = [
  ["ink", "base", 7],
  ["ink", "panel", 7],
  ["muted", "base", 4.5],
  ["muted", "panel", 4.5],
  ["signal", "base", 4.5],
  ["signal", "panel", 4.5],
  ["mark-ink", "mark", 7],
  ["mark-fg", "base", 3],
  ["mark-fg", "panel", 3],
  ["ok", "panel", 3],
];

describe("theme colours", () => {
  it("defines every token in every theme", () => {
    for (const tokens of Object.values(themes)) {
      for (const name of [
        "base",
        "panel",
        "line",
        "ink",
        "muted",
        "signal",
        "mark",
        "mark-fg",
        "mark-ink",
        "ok",
      ]) {
        expect(tokens[name], name).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  for (const [theme, tokens] of Object.entries(themes)) {
    for (const [fg, bg, minimum] of rules) {
      it(`${theme}: ${fg} on ${bg} is at least ${minimum}:1`, () => {
        expect(contrastRatio(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(minimum);
      });
    }
  }

  it("measures contrast correctly", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });
});
