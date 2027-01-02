import { getRequestHeader } from "@tanstack/react-start/server";

type DeviceMetadata = { id?: unknown; revoked?: unknown }[];

/** True only when this exact browser id was explicitly revoked by the account owner. */
export function isRevokedDevice(metadata: unknown, deviceId: string): boolean {
  if (!deviceId || !metadata || typeof metadata !== "object") return false;
  const list = (metadata as Record<string, unknown>).cravio_devices;
  if (!Array.isArray(list)) return false;
  return (list as DeviceMetadata).some((d) => d && d.id === deviceId && d.revoked === true);
}

/** Rejects a session whose browser was revoked, even if its old token is still otherwise valid. */
export async function assertActiveDevice(
  context: { supabase: { auth: { getUser: () => Promise<{ data: { user: { user_metadata?: unknown } | null } }> } } },
  requestedDeviceId?: string,
): Promise<void> {
  const deviceId = requestedDeviceId ?? getRequestHeader("x-cravio-device")?.trim() ?? "";
  const { data } = await context.supabase.auth.getUser();
  if (!data.user || !deviceId || isRevokedDevice(data.user.user_metadata, deviceId)) throw new Error("DEVICE_REVOKED");
}
