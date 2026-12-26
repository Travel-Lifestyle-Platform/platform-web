"use client";

import { useState, useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import { subscribe, test, unsubscribe } from "./actions";

const primary = buttonVariants({ className: "h-10 rounded-full" });
const outline = buttonVariants({ variant: "outline", className: "h-10 rounded-full" });
const noop = () => () => {};

function key(base64url: string) {
  const raw = atob((base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** What this browser can do, read once it is running (null on the server). */
function useSupport() {
  return useSyncExternalStore(
    noop,
    () => {
      const push = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const installed = window.matchMedia("(display-mode: standalone)").matches;
      return push ? "yes" : ios && !installed ? "ios-install" : "no";
    },
    () => null,
  );
}

/**
 * Turns Web Push on for this device: permission, service worker, push subscription with the platform's public VAPID
 * key, then the subscription goes to notification-service. iPhone: only after "Add to Home Screen" (iOS 16.4+).
 */
export function PushToggle({ vapidPublicKey }: { vapidPublicKey: string }) {
  const support = useSupport();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (support === null) return null;
  if (!vapidPublicKey) return <p className="text-sm text-muted-foreground">Push notifications are not set up on this server yet; you still get them as cards in the Hub.</p>;
  if (support === "ios-install") {
    return (
      <p className="text-sm text-muted-foreground">
        On iPhone: tap Share → “Add to Home Screen”, open the app from there, then come back here to turn notifications on.
      </p>
    );
  }
  if (support === "no") return <p className="text-sm text-muted-foreground">This browser cannot receive push notifications.</p>;

  async function on() {
    setBusy(true);
    setStatus(null);
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        setStatus("Notifications are blocked for this site in the browser settings.");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(vapidPublicKey) }));
      const error = await subscribe(subscription.toJSON());
      setStatus(error ?? "Notifications are on for this device.");
    } catch (e) {
      setStatus(`Could not turn notifications on: ${e instanceof Error ? e.message : e}`);
    } finally {
      setBusy(false);
    }
  }

  async function off() {
    setBusy(true);
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await unsubscribe(subscription.endpoint);
      await subscription.unsubscribe();
    }
    setStatus("Notifications are off for this device.");
    setBusy(false);
  }

  async function send() {
    const devices = await test();
    setStatus(devices === 0 ? "No device received it. Turn notifications on first." : `Sent to ${devices} device${devices === 1 ? "" : "s"}.`);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={on} disabled={busy} className={primary}>Turn on for this device</button>
        <button type="button" onClick={off} disabled={busy} className={outline}>Turn off</button>
        <button type="button" onClick={send} disabled={busy} className={outline}>Send me a test</button>
      </div>
      {status && <p role="status" className="text-sm">{status}</p>}
    </div>
  );
}
