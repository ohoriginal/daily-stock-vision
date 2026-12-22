import { useSyncExternalStore } from "react";

import { getInventory, type GetInventoryOutput } from "@/lib/api.gen";

export type Inventory = GetInventoryOutput;
export type Product = Inventory["products"][number];
export type RestockItem = Inventory["restock"][number];

type State = { data: Inventory | null; loading: boolean; failed: boolean };

let state: State = { data: null, loading: false, failed: false };
const listeners = new Set<() => void>();
let inflight: Promise<void> | null = null;
let generation = 0;

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

/** Loads the account's stock, restock list and recent sales; calls made while one is running share it. */
export function refreshInventory(): Promise<void> {
  if (inflight) return inflight;
  const mine = generation;
  set({ loading: true });
  inflight = getInventory()
    .then((data) => {
      if (mine === generation) set({ data, loading: false, failed: false });
    })
    .catch(() => {
      if (mine === generation) set({ loading: false, failed: true });
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Shows a change at once; the next refresh reconciles it with the account. */
export function patchInventory(change: (data: Inventory) => Inventory) {
  if (state.data) set({ data: change(state.data) });
}

/** Forgets one account's data when another signs in or this one signs out. */
export function resetInventory() {
  generation += 1;
  inflight = null;
  set({ data: null, loading: false, failed: false });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useInventory(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
