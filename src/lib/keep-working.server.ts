/**
 * Lets work outlive the browser's request. On Cloudflare, a request's work stops when the browser
 * disconnects (closing the tab or the app); `waitUntil` keeps it going for a while longer
 * (Cloudflare allows about 30 seconds after the disconnect). Elsewhere this does nothing.
 * Call it inside a server function, while its request is being handled.
 */
export async function keepWorking(work: Promise<unknown>): Promise<void> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest() as Request & { waitUntil?: (p: Promise<unknown>) => void };
    request.waitUntil?.(work.catch(() => {}));
  } catch {
    // Not in a request (tests) or the platform has no waitUntil.
  }
}
