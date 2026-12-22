import { describe, expect, it } from "bun:test";

import { needsRestock, stockLevel, stockShare } from "./stock";

describe("stock bands", () => {
  it("is critical with nothing on the shelf, even with no ideal set", () => {
    expect(stockLevel({ stock: 0, ideal: 0, alertPct: 15 })).toBe("crit");
  });
  it("follows the product's own alert percentage", () => {
    expect(stockLevel({ stock: 3, ideal: 10, alertPct: 30 })).toBe("crit");
    expect(stockLevel({ stock: 3, ideal: 10, alertPct: 15 })).toBe("low");
  });
  it("walks the bands up to full", () => {
    expect(stockLevel({ stock: 6, ideal: 10, alertPct: 15 })).toBe("mid");
    expect(stockLevel({ stock: 8, ideal: 10, alertPct: 15 })).toBe("good");
    expect(stockLevel({ stock: 12, ideal: 10, alertPct: 15 })).toBe("full");
  });
  it("lists low and critical products for restocking", () => {
    expect(needsRestock({ stock: 4, ideal: 10, alertPct: 15 })).toBe(true);
    expect(needsRestock({ stock: 9, ideal: 10, alertPct: 15 })).toBe(false);
    expect(stockShare({ stock: 15, ideal: 10 })).toBe(1);
  });
});
