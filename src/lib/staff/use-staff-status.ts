// The signed-in person's staff status as the server reports it (getStaffStatus). Runs only after
// hydration, so server and first client render agree (no owner-only UI during SSR or for guests).
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useCreatorAccount } from "@/lib/creator-account";
import { getStaffStatus, type StaffStatus } from "./staff.functions";

/** Null while unknown, before hydration, or when signed out. */
export function useStaffStatus(): StaffStatus | null {
  const { data: viewerId } = useCreatorAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const statusFn = useServerFn(getStaffStatus);
  const { data } = useQuery({
    queryKey: ["staff-status", viewerId],
    queryFn: () => statusFn(),
    enabled: mounted && !!viewerId,
    staleTime: 60_000,
    retry: false,
  });
  return mounted && viewerId ? (data ?? null) : null;
}

/** True only when the server confirmed the owner (super-admin). False while unknown. */
export function useSuperAdmin(): boolean {
  return useStaffStatus()?.isOwner === true;
}
