"use client";
import { useState } from "react";
import { supabase } from "../src/lib/supabaseClient";
import { Unica_One } from "next/font/google";

const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

export type UserProfile = {
  name: string;
  age: string;
  weight: string;
  targetWeight: string;
  maintenanceCalories: string;
  profilePicture?: string;
};

export function HealthProfileForm({
  initialProfile,
  userId,
  onComplete,
}: {
  initialProfile: UserProfile;
  userId: string;
  onComplete?: () => void;
}) {
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (field: keyof UserProfile, value: string) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const saveProfile = async () => {
    setSaving(true);
    setError(null);
    const { error } = await supabase.from("user_profile").upsert({
      user_id: userId,
      name: profile.name,
      age: profile.age ? Number(profile.age) : null,
      weight: profile.weight ? Number(profile.weight) : null,
      target_weight: profile.targetWeight ? Number(profile.targetWeight) : null,
      maintenance_calories: profile.maintenanceCalories ? Number(profile.maintenanceCalories) : null,
      profile_picture: profile.profilePicture || null,
    }, { onConflict: "user_id" });
    setSaving(false);
    if (error) {
      setError("Failed to save. Please try again.");
    } else {
      if (onComplete) onComplete();
    }
  };

  return (
    <div className={`bg-white/5 border border-gray-500/40 rounded-xl p-4 space-y-3 max-w-md w-full mx-auto mt-8 ${unicaOne.className}`}>
      <h1 className="text-2xl font-bold text-center mb-2">Fill in the Details</h1>
      <div className="flex justify-center mb-4">
        <div className="w-16 h-16 flex items-center justify-center rounded-full border border-white text-white text-xl font-bold">JIM</div>
      </div>
      <h2 className="text-lg font-semibold mb-3">Personal Details</h2>
      <div>
        <label className="block text-white/80 text-xs mb-1">Name</label>
        <input
          type="text"
          value={profile.name}
          onChange={(e) => handleInputChange('name', e.target.value)}
          className="w-full border border-gray-500/40 bg-black/30 text-white rounded px-3 py-2 placeholder:text-white/40 text-sm"
          placeholder="Enter your name"
        />
      </div>
      <div>
        <label className="block text-white/80 text-xs mb-1">Age</label>
        <input
          type="number"
          min="1"
          max="120"
          value={profile.age}
          onChange={(e) => handleInputChange('age', e.target.value)}
          className="w-full border border-gray-500/40 bg-black/30 text-white rounded px-3 py-2 placeholder:text-white/40 text-sm"
          placeholder="Enter your age"
        />
      </div>
      <div>
        <label className="block text-white/80 text-xs mb-1">Current Weight (kg)</label>
        <input
          type="number"
          min="20"
          max="300"
          step="0.1"
          value={profile.weight}
          onChange={(e) => handleInputChange('weight', e.target.value)}
          className="w-full border border-gray-500/40 bg-black/30 text-white rounded px-3 py-2 placeholder:text-white/40 text-sm"
          placeholder="Enter current weight"
        />
      </div>
      <div>
        <label className="block text-white/80 text-xs mb-1">Target Weight (kg)</label>
        <input
          type="number"
          min="20"
          max="300"
          step="0.1"
          value={profile.targetWeight}
          onChange={(e) => handleInputChange('targetWeight', e.target.value)}
          className="w-full border border-gray-500/40 bg-black/30 text-white rounded px-3 py-2 placeholder:text-white/40 text-sm"
          placeholder="Enter target weight"
        />
      </div>
      <div>
        <label className="block text-white/80 text-xs mb-1">Maintenance Calories</label>
        <input
          type="number"
          min="500"
          max="5000"
          value={profile.maintenanceCalories}
          onChange={(e) => handleInputChange('maintenanceCalories', e.target.value)}
          className="w-full border border-gray-500/40 bg-black/30 text-white rounded px-3 py-2 placeholder:text-white/40 text-sm"
          placeholder="Enter daily calorie goal"
        />
      </div>
      {error && <div className="text-red-400 text-xs pt-1">{error}</div>}
      <div className="flex justify-end pt-2">
        <button
          className="px-4 py-1 rounded bg-orange-500 text-white font-semibold text-sm hover:bg-orange-600 transition-colors"
          onClick={saveProfile}
          disabled={saving}
        >
          {saving ? "Saving..." : "Done"}
        </button>
      </div>
    </div>
  );
}