"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Shared lists change on other people's phones: coming back to the app re-reads the page (no websockets). */
export function RefreshOnFocus() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);
  return null;
}
