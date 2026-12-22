import type { AndroidSymbol, SFSymbol } from "expo-symbols";

type Tab = { name: string; title: string; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol };

// The one list both tab layouts map over, so Quick view and the phones never drift apart.
export const tabs: Tab[] = [
  { name: "index", title: "Estoque", sf: { default: "shippingbox", selected: "shippingbox.fill" }, md: "inventory_2" },
  { name: "vender", title: "Vender", sf: { default: "cart", selected: "cart.fill" }, md: "shopping_cart" },
  { name: "pedidos", title: "Pedidos", sf: { default: "checklist", selected: "checklist" }, md: "checklist" },
  { name: "conta", title: "Conta", sf: { default: "person.circle", selected: "person.circle.fill" }, md: "account_circle" },
];

/** A light tint of the accent for Android's selected-tab pill. */
export const accentTint = { light: "#f1e6c4", dark: "#4a3c17" } as const;
