import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COLORS, TEXT_PAIRS } from "./tokens";

const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8").toLowerCase();

describe("tokens mirror globals.css", () => {
  it("has every colour of tokens.ts in globals.css (case-insensitive)", () => {
    for (const [name, hex] of Object.entries(COLORS)) {
      expect(css.includes(hex.toLowerCase()), `${name} ${hex}`).toBe(true);
    }
  });

  it("has every hex used in TEXT_PAIRS in globals.css", () => {
    for (const p of TEXT_PAIRS) {
      expect(css.includes(p.fg.toLowerCase()), `${p.name} fg ${p.fg}`).toBe(true);
      expect(css.includes(p.bg.toLowerCase()), `${p.name} bg ${p.bg}`).toBe(true);
    }
  });

  it("has every hex literal found in tokens.ts source in globals.css", () => {
    const source = readFileSync(join(process.cwd(), "src", "ui-logic", "tokens.ts"), "utf8");
    const hexes = source.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
    expect(hexes.length).toBeGreaterThan(0);
    for (const hex of hexes) {
      expect(css.includes(hex.toLowerCase()), hex).toBe(true);
    }
  });
});
