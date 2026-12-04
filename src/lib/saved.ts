"use client";
/**
 * Followed bills & members, kept in this browser's localStorage. No account needed.
 */
import { useSyncExternalStore } from "react";

export interface SavedItem {
  type: "bill" | "member";
  id: string; // bill: "119-hr-1234", member: bioguide id
  label: string; // "H.R. 1234" / "Jane Doe"
  sublabel?: string; // bill title / "D-CO-1"
  href: string;
  savedAt: string;
}

const KEY = "hilltally-saved-v1";
const listeners = new Set<() => void>();
let cache: SavedItem[] | null = null;
const EMPTY: SavedItem[] = [];

function read(): SavedItem[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function write(items: SavedItem[]) {
  cache = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSaved() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    items,
    isSaved: (type: SavedItem["type"], id: string) => items.some((i) => i.type === type && i.id === id),
    toggle: (item: Omit<SavedItem, "savedAt">) => toggleSaved(item),
  };
}

export function toggleSaved(item: Omit<SavedItem, "savedAt">) {
  const items = read();
  const exists = items.some((i) => i.type === item.type && i.id === item.id);
  write(exists ? items.filter((i) => !(i.type === item.type && i.id === item.id)) : [{ ...item, savedAt: new Date().toISOString() }, ...items]);
}
