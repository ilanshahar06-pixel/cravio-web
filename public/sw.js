/* Cravio notifications worker: shows "your build is ready" alerts (from the open app or from Web Push,
   even with the browser closed) and opens the right page on tap.
   It handles no fetches, so it never caches or changes how the app loads. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let msg = {};
  try {
    msg = event.data ? event.data.json() : {};
  } catch (_) {
    msg = { title: "Cravio", body: event.data ? event.data.text() : "" };
  }
  const url = typeof msg.url === "string" && msg.url.startsWith("/") ? msg.url : "/projects";
  event.waitUntil(
    self.registration.showNotification(msg.title || "Cravio", {
      body: msg.body || "",
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      tag: msg.tag || undefined,
      renotify: !!msg.tag,
      vibrate: [200, 100, 200],
      data: { url },
    }),
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // The browser rotated the subscription: tell an open app to save the new one.
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => all.forEach((c) => c.postMessage({ type: "cravio-push-renew" }))),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = (event.notification.data && event.notification.data.url) || "/projects";
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((c) => new URL(c.url).origin === self.location.origin);
      if (open) {
        open.postMessage({ type: "cravio-open", url: path });
        try {
          await open.focus();
        } catch (_) {
          /* focus may be refused; the message still moves the page */
        }
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
