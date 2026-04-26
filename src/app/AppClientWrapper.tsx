"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { HealthProfileForm, UserProfile } from "../../components/HealthProfileForm";

export default function AppClientWrapper({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showProfileForm, setShowProfileForm] = useState(false);

  useEffect(() => {
    const fetchUserAndProfile = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        setLoading(false);
        return;
      }
      setUser(userData.user);
      const { data: profileRow } = await supabase
        .from("user_profile")
        .select("name, age, weight, target_weight, maintenance_calories, profile_picture")
        .eq("user_id", userData.user.id)
        .single();
      const userProfile: UserProfile = {
        name: profileRow?.name || "",
        age: profileRow?.age?.toString() || "",
        weight: profileRow?.weight?.toString() || "",
        targetWeight: profileRow?.target_weight?.toString() || "",
        maintenanceCalories: profileRow?.maintenance_calories?.toString() || "",
        profilePicture: profileRow?.profile_picture || "",
      };
      setProfile(userProfile);
      setShowProfileForm(!userProfile.name || !userProfile.maintenanceCalories);
      setLoading(false);
    };
    fetchUserAndProfile();
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-black text-white">Loading...</div>;
  }

  return (
    <>
      {showProfileForm && user && profile ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
          <HealthProfileForm
            initialProfile={profile}
            userId={user.id}
            onComplete={() => setShowProfileForm(false)}
          />
        </div>
      ) : (
        children
      )}
    </>
  );
} 