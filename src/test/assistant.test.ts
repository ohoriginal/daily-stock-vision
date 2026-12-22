import { describe, expect, it } from "vitest";

import { resolveIntent, type Intent } from "@/lib/assistant";
import { toProducts, toRecentSales } from "@/lib/mobile-store";

const products = [{ id: "p1", name: "Capa", category: "Capas", price: 25.5, cost: 10, stock: 3 }];
const customers = [{ id: "c1", name: "Ana" }];
const intent = (patch: Partial<Intent>): Intent => ({
  action: "venda", message: "", items: [{ productId: "p1", qty: 2 }], customerId: null, payment: "pix",
  name: null, phone: null, work: null, customerName: null, deadline: null, price: null, technician: null, notes: null,
  ...patch,
});

describe("sale rules", () => {
  it("totals a sale from the registered price", () => {
    expect(resolveIntent(intent({}), products, customers).proposal?.total).toBe(51);
  });
  it("refuses to sell more than the stock", () => {
    expect(() => resolveIntent(intent({ items: [{ productId: "p1", qty: 4 }] }), products, customers)).toThrow(/Estoque insuficiente/);
  });
  it("requires a payment method", () => {
    expect(() => resolveIntent(intent({ payment: null }), products, customers)).toThrow(/forma de pagamento/);
  });
  it("refuses a customer that is not registered", () => {
    expect(() => resolveIntent(intent({ customerId: "x" }), products, customers)).toThrow(/Cliente não encontrado/);
  });
  it("lets a restock request exceed the stock", () => {
    expect(resolveIntent(intent({ action: "pedido", payment: null, items: [{ productId: "p1", qty: 10 }] }), products, customers).proposal?.items[0]?.qty).toBe(10);
  });
});

describe("phone data", () => {
  it("reads products saved with text numbers and drops broken rows", () => {
    expect(toProducts([{ id: "a", name: "Cabo", price: "12.5", stock: 4 }, { name: "sem id" }, null])).toEqual([
      { id: "a", name: "Cabo", category: "", price: 12.5, cost: 0, stock: 4, ideal: 0, alertPct: 15 },
    ]);
  });
  it("keeps only the last week's sales, newest first", () => {
    const now = new Date("2026-12-22T12:00:00Z");
    const sales = toRecentSales(
      [
        { id: "old", date: "2026-12-01T10:00:00Z", total: 5 },
        { id: "a", date: "2026-12-20T10:00:00Z", total: 5 },
        { id: "b", date: "2026-12-22T09:00:00Z", total: 7, items: [{ name: "Capa", qty: 1 }] },
      ],
      now,
    );
    expect(sales.map((s) => s.id)).toEqual(["b", "a"]);
  });
});
