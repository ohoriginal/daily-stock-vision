// Reads the account's saved lists for the phone app. Values come from app_state JSON, so every field is checked.
type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter(isRec) : []);
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

export function toProducts(value: unknown) {
  return list(value)
    .filter((p) => str(p["id"]) && str(p["name"]))
    .map((p) => ({
      id: str(p["id"]),
      name: str(p["name"]),
      category: str(p["category"]),
      price: num(p["price"]),
      cost: num(p["cost"]),
      stock: num(p["stock"]),
      ideal: num(p["ideal"]),
      alertPct: num(p["alertPct"], 15),
    }));
}

export function toCustomers(value: unknown) {
  return list(value)
    .filter((c) => str(c["id"]) && str(c["name"]))
    .map((c) => ({ id: str(c["id"]), name: str(c["name"]) }));
}

export function toRestock(value: unknown) {
  return list(value)
    .filter((r) => str(r["id"]) && str(r["name"]))
    .map((r) => ({
      id: str(r["id"]),
      productId: str(r["productId"]),
      name: str(r["name"]),
      category: str(r["category"]) || "Sem categoria",
      qty: num(r["qty"]),
    }));
}

/** Sales from the last `days` days, newest first, capped so the phone never downloads the whole history. */
export function toRecentSales(value: unknown, now: Date, days = 7, cap = 200) {
  const since = now.getTime() - days * 86_400_000;
  return list(value)
    .filter((s) => str(s["id"]) && Number.isFinite(Date.parse(str(s["date"]))) && Date.parse(str(s["date"])) >= since)
    .sort((a, b) => Date.parse(str(b["date"])) - Date.parse(str(a["date"])))
    .slice(0, cap)
    .map((s) => ({
      id: str(s["id"]),
      date: new Date(Date.parse(str(s["date"]))).toISOString(),
      total: num(s["total"]),
      payment: str(s["payment"], "outro"),
      customerName: str(s["customerName"]) || null,
      items: list(s["items"]).map((i) => ({ name: str(i["name"]), qty: num(i["qty"]) })),
    }));
}
