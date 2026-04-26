"use client";
import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";
import { Users } from "lucide-react";
import Link from "next/link";
import { Dialog } from "@headlessui/react";
import Loader from "../../../../components/Loader";
import { Unica_One } from "next/font/google";
import { useRouter } from "next/navigation";

const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

export default function CommunityDetailPage() {
  const { id } = useParams();
  const [community, setCommunity] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [userDetail, setUserDetail] = useState<any>(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    // Fetch current user from Supabase auth
    const fetchUser = async () => {
      const { data: userData } = await supabase.auth.getUser();
      setCurrentUser(userData?.user || null);
    };
    fetchUser();
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles: any[] = [];
    const particleCount = 80;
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
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < particleCount; i++) particles.push(new Particle());
    function animate() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) { p.update(); p.draw(); }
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

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data: comm } = await supabase.from("communities").select("*").eq("id", id).single();
      setCommunity(comm);
      const { data: memberRows } = await supabase
        .from("community_members")
        .select("*, user_profile:user_id(name, profile_picture)")
        .eq("community_id", id);
      setMembers(memberRows || []);
      setLoading(false);
    };
    if (id) fetchData();
  }, [id]);

  return (
    <div className={`relative min-h-screen w-full ${unicaOne.className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" style={{ pointerEvents: 'none' }} />
      <div className="pointer-events-none absolute inset-0 z-10" style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,1) 90%)'}} />
      <main className="relative z-20 min-h-screen flex flex-col items-center bg-transparent text-white font-normal p-6 pb-32">
        <div className="w-full max-w-lg flex items-center mb-2">
          <Link href="/community" className="text-white/80 hover:text-white text-xs px-2 py-1 rounded bg-zinc-800 border border-zinc-700 flex items-center gap-1">
            ← Back
          </Link>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold mb-6 pt-6 text-center flex items-center gap-2">
          <Users className="inline-block w-8 h-8 text-white" /> {community?.name || "Community"}
        </h1>
        {loading ? <Loader /> : (
          <div className="w-full max-w-lg space-y-6">
            {/* Admin delete community button */}
            {community && community.id && currentUser && currentUser.email === 'spexod@gmail.com' && (
                <DeleteCommunityButton communityId={community.id} />
            )}
            <div className="bg-white/5 border border-gray-500/40 rounded-xl p-4">
              <div className="mb-2 font-semibold text-sm text-white/80">Members</div>
              <div className="flex flex-wrap gap-6 justify-center">
                {members.length === 0 && <div className="text-zinc-400 text-xs">No members yet.</div>}
                {members.map((m, i) => (
                  <button key={i} className="flex flex-col items-center focus:outline-none" onClick={async () => {
                    setSelectedMember(m);
                    setUserDetailLoading(true);
                    // Fetch today's workouts and calories for this user
                    const today = new Date().toISOString().slice(0, 10);
                    const [{ data: workouts }, { data: meals }] = await Promise.all([
                      supabase.from('workouts').select('*').eq('user_id', m.user_id).eq('date', today),
                      supabase.from('meals').select('calories').eq('user_id', m.user_id).eq('date', today)
                    ]);
                    const totalCalories = (meals || []).reduce((sum, meal) => sum + (meal.calories || 0), 0);
                    setUserDetail({
                      workouts: workouts || [],
                      calories: totalCalories
                    });
                    setUserDetailLoading(false);
                  }}>
                    <div className="w-10 h-10 rounded-full bg-zinc-800 border-2 border-white flex items-center justify-center overflow-hidden mb-1 text-xs text-white/80 font-bold">
                      <span>{(m.user_profile?.name || "U").charAt(0).toUpperCase()}</span>
                    </div>
                    <div className="text-xs text-white/90 font-semibold text-center max-w-[80px] truncate">
                      {m.user_profile?.name || m.user_id || "User"}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
      {/* User Detail Modal */}
      <Dialog open={!!selectedMember} onClose={() => { setSelectedMember(null); setUserDetail(null); }} className="fixed z-50 inset-0 flex items-center justify-center">
        <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
        <div className="relative bg-zinc-900 rounded-xl p-6 max-w-xs w-full border border-gray-700 flex flex-col items-center">
          <h3 className="text-lg font-bold mb-2 text-white">{selectedMember?.user_profile?.name || selectedMember?.user_id || "User"}</h3>
          {userDetailLoading ? (
            <div className="text-white/80">Loading...</div>
          ) : userDetail ? (
            <>
              <div className="mb-2 text-white/80 text-sm">Workouts today: <b>{userDetail.workouts.length}</b></div>
              <div className="mb-2 text-white/80 text-sm">Total calories: <b>{userDetail.calories}</b></div>
              {userDetail.workouts.length > 0 && (
                <div className="w-full mt-2">
                  <div className="text-xs text-white/60 mb-1">Workouts:</div>
                  <ul className="text-xs text-white/90 space-y-1 max-h-32 overflow-y-auto">
                    {userDetail.workouts.map((w: any, idx: number) => (
                      <li key={idx} className="bg-white/10 rounded px-2 py-1">{w.name || 'Workout'}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : null}
          <button className="mt-4 px-3 py-1 rounded bg-zinc-800 text-white font-semibold text-xs border border-gray-600 hover:bg-zinc-700 transition-colors" onClick={() => { setSelectedMember(null); setUserDetail(null); }}>Close</button>
        </div>
      </Dialog>
    </div>
  );
}

function DeleteCommunityButton({ communityId }: { communityId: string }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter ? useRouter() : null;

  const handleDelete = async () => {
    setLoading(true);
    await supabase.from('communities').delete().eq('id', communityId);
    setLoading(false);
    setShowConfirm(false);
    if (router) router.push('/community');
    else window.location.href = '/community';
  };

  return (
    <div className="mb-4 flex justify-end">
      <button
        className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 text-xs font-bold"
        onClick={() => setShowConfirm(true)}
      >
        Delete Community
      </button>
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="bg-zinc-900 border border-gray-700 rounded-xl p-6 max-w-xs w-full flex flex-col items-center">
            <div className="text-white font-bold mb-2">Delete this community?</div>
            <div className="text-white/80 text-xs mb-4">This action cannot be undone.</div>
            <div className="flex gap-2 w-full">
              <button
                className="flex-1 px-3 py-1 rounded bg-red-600 text-white font-semibold text-xs hover:bg-red-700"
                onClick={handleDelete}
                disabled={loading}
              >
                {loading ? 'Deleting...' : 'Delete'}
              </button>
              <button
                className="flex-1 px-3 py-1 rounded bg-zinc-800 text-white font-semibold text-xs border border-gray-600 hover:bg-zinc-700"
                onClick={() => setShowConfirm(false)}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 