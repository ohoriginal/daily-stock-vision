import { useSyncExternalStore } from "react";

// The sale being prepared: product id to quantity. Kept while the app is open, across tabs.
let cart: ReadonlyMap<string, number> = new Map();
const listeners = new Set<() => void>();

function set(next: Map<string, number>) {
  cart = next;
  listeners.forEach((listener) => listener());
}

export function setCartQty(productId: string, qty: number) {
  const next = new Map(cart);
  if (qty <= 0) next.delete(productId);
  else next.set(productId, qty);
  set(next);
}

export function clearCart() {
  set(new Map());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCart(): ReadonlyMap<string, number> {
  return useSyncExternalStore(subscribe, () => cart, () => cart);
}
