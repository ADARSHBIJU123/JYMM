"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../src/lib/supabaseClient";

export default function AuthButton() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      setUser(data?.user ?? null);
      setLoading(false);
    };
    getUser();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    setLoading(true);
    await supabase.auth.signInWithOAuth({ provider: "google" });
    setLoading(false);
  };

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
  };

  if (loading) return <button className="px-4 py-2 rounded bg-gray-700 text-white">Loading...</button>;

  if (!user) {
    return (
      <button
        onClick={signInWithGoogle}
        className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow"
      >
        Sign in with Google
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <img src={user.user_metadata?.avatar_url} alt="avatar" className="w-8 h-8 rounded-full" />
      <span className="text-white/90 font-medium">{user.user_metadata?.name || user.email}</span>
      <button
        onClick={signOut}
        className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-800 text-white text-sm"
      >
        Sign out
      </button>
    </div>
  );
} 