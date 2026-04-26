"use client";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "./supabaseClient";

export function useRequireHealthProfile() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Don't run on /health page
    if (pathname.startsWith("/health")) return;
    let cancelled = false;
    async function checkProfile() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return; // Not logged in, let auth handle
      const { data: profile } = await supabase
        .from("user_profile")
        .select("name, maintenance_calories")
        .eq("user_id", userData.user.id)
        .single();
      if (!cancelled && (!profile?.name || !profile?.maintenance_calories)) {
        router.replace("/health");
      }
    }
    checkProfile();
    return () => { cancelled = true; };
  }, [router, pathname]);
} 