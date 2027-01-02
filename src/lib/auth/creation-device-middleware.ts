import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** All private creation operations use the same fresh revocation check. */
export const requireActiveCreationDevice = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const { assertActiveDevice } = await import("./active-device.server");
    await assertActiveDevice(context);
    return next();
  });