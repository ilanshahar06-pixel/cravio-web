import { createMiddleware } from "@tanstack/react-start";
import { thisDeviceId } from "@/lib/account-sync";

/** Sends the stable browser id with every server-function call, so revoked devices can be rejected. */
export const attachCravioDevice = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const id = thisDeviceId();
  return next({ headers: id ? { "X-Cravio-Device": id } : {} });
});
