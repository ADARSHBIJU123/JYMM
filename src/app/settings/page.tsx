"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Unica_One } from "next/font/google";
import { MenuBar2 } from "../../../components/menuBar2";

const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data?.user ?? null);
      setLoading(false);
      if (!data?.user) router.replace("/");
    };
    getUser();
  }, [router]);

  // Particle background (copied from Hero)
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles: Particle[] = [];
    const particleCount = 100;
    class Particle {
      x: number; y: number; size: number; speedX: number; speedY: number;
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.1;
        this.speedX = Math.random() * 2 - 1;
        this.speedY = Math.random() * 2 - 1;
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;
      }
      draw() {
        if (!ctx) return;
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < particleCount; i++) particles.push(new Particle());
    function animate() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const particle of particles) { particle.update(); particle.draw(); }
      requestAnimationFrame(animate);
    }
    animate();
    const handleResize = () => {
      if (!canvasRef.current) return;
      canvasRef.current.width = window.innerWidth;
      canvasRef.current.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (loading) return <div className="flex items-center justify-center h-screen bg-black text-white">Loading...</div>;

  return (
    <div className={`relative min-h-screen w-full overflow-hidden ${unicaOne.className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full bg-black" />
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-2 sm:px-4 text-center pb-24">
        <motion.h1
          className="mb-4 sm:mb-6 text-3xl sm:text-5xl md:text-7xl font-bold tracking-tighter text-white"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{ fontFamily: 'Unica One, sans-serif' }}
        >
          Settings
        </motion.h1>
        <div className="bg-background/80 rounded-2xl shadow-lg p-4 sm:p-8 w-full max-w-xs sm:max-w-md mb-6 sm:mb-8 border border-border/40 mx-auto" style={{ fontFamily: 'Unica One, sans-serif' }}>
          <div className="mb-3 sm:mb-4">
            <div className="font-semibold text-base sm:text-lg text-white">Email:</div>
            <div className="text-muted-foreground break-all text-sm sm:text-base">{user?.email}</div>
          </div>
          <div className="mb-3 sm:mb-4">
            <div className="font-semibold text-base sm:text-lg text-white">User ID:</div>
            <div className="text-muted-foreground break-all text-xs sm:text-base">{user?.id}</div>
          </div>
          <button
            onClick={async () => { await supabase.auth.signOut(); router.replace("/"); }}
            className="w-full mt-3 sm:mt-4 py-2 rounded-xl bg-white text-black font-semibold shadow border border-white/40 transition-all text-base sm:text-lg"
            style={{ fontFamily: 'Unica One, sans-serif' }}
          >
            Logout
          </button>
        </div>
        <div className="fixed bottom-0 left-0 w-full z-20 flex justify-center pb-2">
          <MenuBar2 />
        </div>
      </div>
    </div>
  );
} 