"use client";

import { useEffect } from "react";
import { syncSaved } from "@/lib/saved";

export function SyncSaved() {
  useEffect(() => {
    void syncSaved();
  }, []);
  return null;
}
