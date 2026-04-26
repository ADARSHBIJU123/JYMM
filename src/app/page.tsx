'use client';
import Image from "next/image";

import { useEffect, useState } from "react";
import Hero from "../../components/hero";
import { MenuBar } from "../../components/menuBar"; 
import { MenuBar2} from "../../components/menuBar2";
import { supabase } from "../lib/supabaseClient";
import { Unica_One } from "next/font/google";
const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

export default function Home() {
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [caloriesToday, setCaloriesToday] = useState<number | null>(null);
  const [calorieGoal, setCalorieGoal] = useState<number | null>(null);
  useEffect(() => {
    const fetchUserAndCalories = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return;
      setUser(userData.user);
      const today = new Date().toISOString().slice(0, 10);
      const { data: meals } = await supabase
        .from("meals")
        .select("calories")
        .eq("user_id", userData.user.id)
        .eq("date", today);
      const total = (meals || []).reduce((sum, m) => sum + (m.calories || 0), 0);
      setCaloriesToday(total);
      const { data: profile } = await supabase
        .from("user_profile")
        .select("maintenance_calories")
        .eq("user_id", userData.user.id)
        .single();
      if (profile && profile.maintenance_calories) setCalorieGoal(Number(profile.maintenance_calories));
    };
    fetchUserAndCalories();
  }, []);

  return (
    <div className="">
      
      <div className="fixed top-8 left-0 w-full z-50 flex justify-center">
        <MenuBar />
      </div>
      

      <div className="fixed bottom-8 left-0 w-full z-50 flex justify-center ">
        <MenuBar2/>
      </div>
      {/* Padding so Hero doesn't get overlapped */}
     
    
      <div className="w-screen max-h-[100vh] overflow-hidden">
        <Hero />
      </div>

      {user && caloriesToday !== null && calorieGoal !== null && (
  <div className={`w-full absolute top-44 z-50 flex justify-center mt-2 mb-2 ${unicaOne.className}`}>
    <div
      className="px-4 py-[6px] rounded-2xl border border-yellow text-yellow text-sm tracking-wider shadow-md backdrop-blur-sm bg-white/5"
      style={{ borderWidth: '0.3px' }}
    >
      <span className="text-[0.65rem] opacity-70">{caloriesToday}</span>
      <span className="mx-1 text-sm">/</span>
      <span className="text-sm">{calorieGoal}</span>
    </div>
  </div>
)}

    </div>
  );
}
