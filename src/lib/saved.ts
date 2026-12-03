"use client";
/**
 * Followed bills & members. Works signed-out (localStorage); when Supabase auth is configured and the
 * user is signed in, every change is mirrored to the `follows` table and server items are merged in.
 */
import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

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

async function remote() {
  const supabase = createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, userId: data.user.id } : null;
}

export async function toggleSaved(item: Omit<SavedItem, "savedAt">) {
  const items = read();
  const exists = items.some((i) => i.type === item.type && i.id === item.id);
  write(exists ? items.filter((i) => !(i.type === item.type && i.id === item.id)) : [{ ...item, savedAt: new Date().toISOString() }, ...items]);

  const r = await remote().catch(() => null);
  if (!r) return;
  if (exists) {
    await r.supabase.from("follows").delete().match({ user_id: r.userId, entity_type: item.type, entity_id: item.id });
  } else {
    await r.supabase
      .from("follows")
      .upsert({ user_id: r.userId, entity_type: item.type, entity_id: item.id, label: item.label }, { onConflict: "user_id,entity_type,entity_id" });
  }
}

/** On sign-in: push local items up, pull server items down. */
export async function syncSaved() {
  const r = await remote().catch(() => null);
  if (!r) return false;
  const local = read();
  if (local.length) {
    await r.supabase.from("follows").upsert(
      local.map((i) => ({ user_id: r.userId, entity_type: i.type, entity_id: i.id, label: i.label })),
      { onConflict: "user_id,entity_type,entity_id" },
    );
  }
  const { data } = await r.supabase.from("follows").select("entity_type, entity_id, label, created_at");
  const merged = [...local];
  for (const row of data ?? []) {
    if (row.entity_type === "topic" || merged.some((i) => i.type === row.entity_type && i.id === row.entity_id)) continue;
    const [congress, type, number] = String(row.entity_id).split("-");
    merged.push({
      type: row.entity_type,
      id: row.entity_id,
      label: row.label ?? row.entity_id,
      href: row.entity_type === "bill" ? `/legislation/${congress}/${type}/${number}` : `/representatives/${row.entity_id}`,
      savedAt: row.created_at,
    });
  }
  write(merged);
  return true;
}
