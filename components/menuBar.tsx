"use client"

import type * as React from "react"
import { motion } from "framer-motion"
import { Home, Settings, Bell, User, Timer, Dumbbell, Users } from "lucide-react"
import { useTheme } from "next-themes"
import type { AnimationGeneratorType } from 'framer-motion'
import { useEffect, useState } from "react";
import { supabase } from "../src/lib/supabaseClient";
import { Unica_One } from "next/font/google";

interface MenuItem {
  icon: React.ReactNode
  label: string
  href: string
  
  gradient: string
  iconColor: string
}

const menuItems: MenuItem[] = [
  {
    icon: <Home className="h-5 w-5" />,
    label: "Home",
    href: "/",
    gradient: "radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(37,99,235,0.06) 50%, rgba(29,78,216,0) 100%)",
    iconColor: "text-blue-500",
  },
  {
    icon: <Users className="h-5 w-5" />,
    label: "Community",
    href: "/community",
    gradient: "radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(37,99,235,0.06) 50%, rgba(29,78,216,0) 100%)",
    iconColor: "text-blue-500",
  },
  {
    icon: <Dumbbell className="h-5 w-5" />,
    label: "Workouts",
    href: "/workouts",
    gradient: "radial-gradient(circle, rgba(249,115,22,0.15) 0%, rgba(234,88,12,0.06) 50%, rgba(194,65,12,0) 100%)",
    iconColor: "text-orange-500",
  },
  {
    icon: <Settings className="h-5 w-5" />,
    label: "Settings",
    href: "/settings",
    gradient: "radial-gradient(circle, rgba(34,197,94,0.15) 0%, rgba(22,163,74,0.06) 50%, rgba(21,128,61,0) 100%)",
    iconColor: "text-green-500",
  },
];

const itemVariants = {
  initial: { rotateX: 0, opacity: 1 },
  hover: { rotateX: -90, opacity: 0 },
}

const backVariants = {
  initial: { rotateX: 90, opacity: 0 },
  hover: { rotateX: 0, opacity: 1 },
}

const glowVariants = {
  initial: { opacity: 0, scale: 0.8 },
  hover: {
    opacity: 1,
    scale: 2,
    transition: {
      duration: 0.5,
      type: 'spring' as AnimationGeneratorType,
      stiffness: 300,
      damping: 25,
    },
  },
}

const navGlowVariants = {
  initial: { opacity: 0 },
  hover: {
    opacity: 1,
    transition: {
      duration: 0.5,
    },
  },
}

const sharedTransition = {
  type: "spring" as const,
  stiffness: 100,
  damping: 20,
  duration: 0.5,
}

const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

export function MenuBar() {
  const { theme } = useTheme()
  const isDarkTheme = theme === "dark"

  // Auth state
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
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
    let redirectTo = "";
    if (typeof window !== "undefined") {
      // Use env variable if set, otherwise fallback
      redirectTo = process.env.NEXT_PUBLIC_SUPABASE_REDIRECT_URL || window.location.origin;
    } else {
      redirectTo = process.env.NEXT_PUBLIC_SUPABASE_REDIRECT_URL || "https://your-vercel-app-url.vercel.app"; // <-- replace with your actual Vercel URL
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo }
    });
    setLoading(false);
  };

  // Replace the login/signup UI with a menu-bar style UI
  if (!user && !loading) {
    return (
      <motion.nav
        className={`p-2  mx-8 rounded-2xl md:max-w-50 bg-gradient-to-b from-background/80 to-background/40 backdrop-blur-lg  border-border/40 border-gray-400 shadow-lg relative overflow-hidden w-full flex justify-center ${unicaOne.className}`}
        initial="initial"
        whileHover="hover"
      >
        <motion.div
          className={`absolute -inset-2 bg bg-gradient-radial from-transparent ${
            isDarkTheme
              ? "via-blue-400/30 via-30% via-purple-400/30 via-60% via-red-400/30 via-90%"
              : "via-blue-400/20 via-30% via-purple-400/20 via-60% via-red-400/20 via-90%"
          } to-transparent rounded-3xl z-0 pointer-events-none`}
          variants={navGlowVariants}
        />
          <div className="flex    gap-2 sm:gap-4 items-center z-10 py-2 px-2 sm:px-4">
          <button
            onClick={signInWithGoogle}
            className="px-4 sm:px-5  hover:opacity-80 duration-300 py-2 rounded-xl bg-background/60  text-foreground font-semibold shadow border border-border/40 transition-all text-base sm:text-lg"
            style={{ fontFamily: 'Unica One, sans-serif' }}
          >
            Login
          </button>
        </div>
      </motion.nav>
    );
  }

  // Remove profile modal/page logic
  // const [showProfile, setShowProfile] = useState(false);
  // const handleProfileClick = () => setShowProfile(true);
  // const handleCloseProfile = () => setShowProfile(false);

  return (
    <motion.nav
      className="p-2  mx-1 rounded-2xl bg-gradient-to-b from-background/80 to-background/40 backdrop-blur-lg border-1 border-border/40 border-gray-400 shadow-lg relative overflow-hidden"
      initial="initial"
      whileHover="hover"
    >
      <motion.div
        className={`absolute -inset-2 bg-gradient-radial from-transparent ${
          isDarkTheme
            ? "via-blue-400/30 via-30% via-purple-400/30 via-60% via-red-400/30 via-90%"
            : "via-blue-400/20 via-30% via-purple-400/20 via-60% via-red-400/20 via-90%"
        } to-transparent rounded-3xl z-0 pointer-events-none`}
        variants={navGlowVariants}
      />
      <ul className="flex items-center gap-4 p-2 relative z-10">
        {menuItems.map((item, idx) => (
          <motion.li key={item.label} className="relative">
            <motion.div
              className="block rounded-xl overflow-visible group relative"
              style={{ perspective: "600px" }}
              whileHover="hover"
              initial="initial"
            >
              <motion.div
                className="absolute inset-0 z-0 pointer-events-none"
                variants={glowVariants}
                style={{
                  background: item.gradient,
                  opacity: 0,
                  borderRadius: "16px",
                }}
              />
              <motion.button
                type="button"
                onClick={() => item.label === "Profile" ? window.location.href = "/details" : window.location.href = item.href}
                className="flex items-center gap-2 px-4 py-2 relative z-10 bg-transparent text-muted-foreground group-hover:text-foreground transition-colors rounded-xl"
                variants={itemVariants}
                transition={sharedTransition}
                style={{ transformStyle: "preserve-3d", transformOrigin: "center bottom" }}
              >
                <span className={`transition-colors duration-300 group-hover:${item.iconColor} text-foreground`}>
                  {item.icon}
                </span>
                <span className="hidden sm:inline">{item.label}</span>
              </motion.button>
              <motion.button
                type="button"
                onClick={() => item.label === "Profile" ? window.location.href = "/details" : window.location.href = item.href}
                className="flex items-center gap-2 px-4 py-2 absolute inset-0 z-10 bg-transparent text-muted-foreground group-hover:text-foreground transition-colors rounded-xl"
                variants={backVariants}
                transition={sharedTransition}
                style={{ transformStyle: "preserve-3d", transformOrigin: "center top", rotateX: 90 }}
              >
                <span className={`transition-colors duration-300 group-hover:${item.iconColor} text-foreground`}>
                  {item.icon}
                </span>
                <span className="hidden sm:inline">{item.label}</span>
              </motion.button>
            </motion.div>
          </motion.li>
        ))}
      </ul>
    </motion.nav>
  )
}
