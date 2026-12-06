import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useCreatorAccount() {
  return useQuery({ queryKey: ["creator-account"], queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } });
}