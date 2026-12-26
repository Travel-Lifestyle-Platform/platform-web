// Service worker: shows the platform's Web Push messages and opens the right page on tap (ADR-020, ADR-022).
// Nothing is cached here; the payload is {title, body, url} from notification-service, url always inside the app.
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : { title: "Lifestyle Platform", body: "" };
  event.waitUntil(
    self.registration.showNotification(data.title || "Lifestyle Platform", {
      body: data.body || "",
      icon: "/brand/icon-192.png",
      badge: "/brand/icon-192.png",
      data: { url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.location.origin));
      if (open) return open.navigate(url).then((w) => (w || open).focus());
      return self.clients.openWindow(url);
    }),
  );
});
