"use client";

import { useEffect } from "react";

/** Records one view of a vehicle / blog post / news article from the visitor's browser. */
export function ViewPing({ kind, ids }: { kind: "vehicle" | "blog" | "news"; ids: string[] }) {
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    const body = JSON.stringify({ kind, ids: key.split(",") });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/views", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/views", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  }, [kind, key]);
  return null;
}
