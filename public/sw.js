/* Cravio notifications worker: shows "your build is ready" alerts and opens the project on tap.
   It handles no fetches, so it never caches or changes how the app loads. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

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
