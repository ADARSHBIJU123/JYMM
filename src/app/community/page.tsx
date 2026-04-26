"use client";
import { useEffect, useRef, useState } from "react";
import { Unica_One } from "next/font/google";
import { supabase } from "../../lib/supabaseClient";
import Loader from "../../../components/Loader";
import { Users, Plus, CheckCircle, Dumbbell, Soup, Activity } from "lucide-react";
import { Trash2 } from "lucide-react";
import { Dialog } from "@headlessui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

// Helper to delete a community and its members
async function deleteCommunityAndMembers(commId: string) {
  await supabase.from('community_members').delete().eq('community_id', commId);
  await supabase.from('communities').delete().eq('id', commId);
}

export default function CommunityPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  // Auth/user state
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [community, setCommunity] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [inGym, setInGym] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [communityName, setCommunityName] = useState("");
  const [joining, setJoining] = useState(false);
  const [createError, setCreateError] = useState("");
  const [allCommunities, setAllCommunities] = useState<any[]>([]);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState<any>(null);
  const [userMemberships, setUserMemberships] = useState<string[]>([]);
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    // Fetch current user from Supabase auth
    const fetchUser = async () => {
      const { data: userData } = await supabase.auth.getUser();
      setCurrentUser(userData?.user || null);
    };
    fetchUser();
  }, []);

  // Fetch user and community info
  useEffect(() => {
    const fetchData = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return setLoading(false);
      setUser(userData.user);
      // Fetch all memberships for this user
      const { data: memberRows } = await supabase
        .from("community_members")
        .select("community_id, in_gym")
        .eq("user_id", userData.user.id);
      setUserMemberships((memberRows || []).map((m: any) => m.community_id));
      // If user is a member of any, fetch the first one's details for dashboard
      if (memberRows && memberRows.length > 0) {
        const { data: allMembers } = await supabase
          .from("community_members")
          .select("*, user_profile:user_id(name, profile_picture), community:community_id(*)")
          .eq("community_id", memberRows[0].community_id);
        setCommunity(allMembers?.[0]?.community || null);
        setMembers(allMembers || []);
        setInGym(memberRows[0].in_gym);
      }
      // Always fetch all communities for the list
      const { data: comms } = await supabase.from("communities").select("*");
      setAllCommunities(comms || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  // Toggle in-gym status
  const handleToggleInGym = async () => {
    if (!user || !community) return;
    setInGym(v => !v);
    await supabase
      .from("community_members")
      .update({ in_gym: !inGym })
      .eq("user_id", user.id)
      .eq("community_id", community.id);
  };

  // Join community (with confirmation)
  const handleJoin = async (communityToJoin?: any) => {
    if (!user) return;
    setJoining(true);
    const comm = communityToJoin || selectedCommunity;
    await supabase.from("community_members").insert({
      user_id: user.id,
      community_id: comm.id,
      in_gym: false,
    });
    setJoining(false);
    setShowJoinDialog(false);
    window.location.reload();
  };

  // Create community (admin only)
  const handleCreate = async () => {
    setCreateError("");
    if (!user || user.email !== "spexod@gmail.com" || !communityName.trim()) return;
    const { data, error } = await supabase.from("communities").insert({
      name: communityName.trim(),
      created_by: user.id,
    });
    console.log("Create community result:", { data, error });
    if (error) {
      setCreateError(error.message);
      return;
    }
    setShowCreate(false);
    setCommunityName("");
    window.location.reload();
  };

  return (
    <div className={`relative min-h-screen w-full ${unicaOne.className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" style={{ pointerEvents: 'none' }} />
      <div className="pointer-events-none absolute inset-0 z-10" style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,1) 90%)'}} />
      <main className="relative z-20 min-h-screen flex flex-col items-center bg-transparent text-white font-normal p-6 pb-32">
        <h1 className="text-4xl md:text-5xl font-bold mb-6 pt-6 text-center flex items-center gap-2">
          <Users className="inline-block w-8 h-8 text-white" /> Community
        </h1>
        {loading ? <Loader /> : (
          <div className="w-full max-w-lg space-y-6">
            {/* Create Community Modal */}
            <Dialog open={showCreate} onClose={() => setShowCreate(false)} className="fixed z-50 inset-0 flex items-center justify-center">
              <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
              <div className="relative bg-zinc-900 rounded-xl p-6 max-w-xs w-full border border-gray-700 flex flex-col items-center">
                <h3 className="text-lg font-bold mb-2 text-white">Create Community</h3>
                <input
                  className="w-full px-2 py-1 rounded border border-gray-500/40 bg-white/10 text-white mb-2 text-sm"
                  placeholder="Community name"
                  value={communityName}
                  onChange={e => setCommunityName(e.target.value)}
                  maxLength={32}
                />
                <button
                  className="w-full px-3 py-1 rounded bg-white text-black font-semibold text-xs hover:bg-gray-200 transition-colors mb-2"
                  onClick={handleCreate}
                >
                  <Plus className="inline-block w-4 h-4 mr-1 text-black" /> Create
                </button>
                {createError && <div className="text-red-500 text-xs mt-1">{createError}</div>}
                <button
                  className="w-full px-3 py-1 rounded bg-zinc-800 text-white font-semibold text-xs border border-gray-600 hover:bg-zinc-700 transition-colors"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </button>
              </div>
            </Dialog>
            {/* Always show plus icon for admin */}
            {user && user.email === "spexod@gmail.com" && (
              <button
                className="fixed bottom-24 right-6 z-50 bg-white text-black rounded-full p-3 shadow-lg hover:bg-gray-200 transition-colors"
                onClick={() => setShowCreate(true)}
                aria-label="Add Community"
              >
                <Plus className="w-7 h-7" />
              </button>
            )}
            {/* List all communities for joining or viewing */}
            {user && allCommunities.length > 0 && (
              <div className="flex flex-col items-center gap-4 mt-8">
                <div className="w-full text-center text-white/80 text-sm mb-2">Communities</div>
                <div className="flex flex-col gap-2 w-full">
                  {allCommunities.map((comm) => {
                    const isMember = userMemberships.includes(comm.id);
                    return (
                      <div key={comm.id} className="relative w-full">
                        <button
                          className="w-full bg-white/10 border border-gray-500/40 rounded-lg px-4 py-2 text-left text-white hover:bg-white/20 transition-all text-base flex items-center gap-2 cursor-pointer"
                          onClick={async () => {
                            if (isMember) {
                              router.push(`/community/${comm.id}`);
                            } else {
                              setSelectedCommunity(comm);
                              setShowJoinDialog(true);
                            }
                          }}
                        >
                          <Users className="w-5 h-5 text-white" />
                          <span className="font-semibold">{comm.name}</span>
                          {isMember && <span className="ml-auto text-xs bg-white/20 rounded px-2 py-1">Member</span>}
                        </button>
                        {/* Admin delete icon */}
                        {currentUser && currentUser.email === 'spexod@gmail.com' && (
                          <button
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-red-500 hover:text-red-700 bg-transparent border-none outline-none"
                            onClick={e => { e.stopPropagation(); setDeleteTarget(comm); }}
                            title="Delete Community"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Join confirmation dialog */}
            <Dialog open={showJoinDialog} onClose={() => setShowJoinDialog(false)} className="fixed z-50 inset-0 flex items-center justify-center">
              <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
              <div className="relative bg-zinc-900 rounded-xl p-6 max-w-xs w-full border border-gray-700 flex flex-col items-center">
                <h3 className="text-lg font-bold mb-2 text-white">Join Community</h3>
                <div className="mb-4 text-white/80 text-center">Join <span className="font-semibold">{selectedCommunity?.name}</span>?</div>
                <div className="flex gap-2 w-full">
                  <button
                    className="flex-1 px-3 py-1 rounded bg-white text-black font-semibold text-xs hover:bg-gray-200 transition-colors"
                    onClick={async () => {
                      setJoining(true);
                      await supabase.from("community_members").insert({
                        user_id: user.id,
                        community_id: selectedCommunity.id,
                        in_gym: false,
                      });
                      setJoining(false);
                      setShowJoinDialog(false);
                      router.push(`/community/${selectedCommunity.id}`);
                    }}
                    disabled={joining}
                  >
                    {joining ? "Joining..." : "Join"}
                  </button>
                  <button
                    className="flex-1 px-3 py-1 rounded bg-zinc-800 text-white font-semibold text-xs border border-gray-600 hover:bg-zinc-700 transition-colors"
                    onClick={() => setShowJoinDialog(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </Dialog>
            {/* Community dashboard (always clickable) */}
            {user && community && (
              <Link href={`/community/${community.id}`} className="block">
                <div className="bg-white/5 border border-gray-500/40 rounded-xl p-4 hover:bg-white/10 transition cursor-pointer">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-6 h-6 text-white" />
                    <span className="font-bold text-lg">{community.name}</span>
                  </div>
                  <div className="mb-4 flex items-center gap-2">
                    <button
                      className={`px-3 py-1 rounded-full font-semibold text-xs ${inGym ? "bg-white text-black" : "bg-zinc-700 text-white/70"}`}
                      onClick={e => { e.preventDefault(); handleToggleInGym(); }}
                    >
                      {inGym ? <CheckCircle className="inline-block w-4 h-4 mr-1 text-black" /> : null}
                      {inGym ? "In Gym" : "Not in Gym"}
                    </button>
                  </div>
                  <div className="mb-2 font-semibold text-sm text-white/80">Members</div>
                  <div className="flex flex-col gap-3">
                    {members.length === 0 && <div className="text-zinc-400 text-xs">No members yet.</div>}
                    {members.map((m, i) => (
                      <div key={i} className="flex flex-col md:flex-row md:items-center gap-2 bg-white/10 rounded px-3 py-2 text-xs text-white">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${m.in_gym ? "bg-green-400" : "bg-zinc-500"}`} title={m.in_gym ? "In Gym" : "Not in Gym"}></span>
                          <span className="font-bold">{m.user_profile?.name || m.user_id}</span>
                          {m.in_gym && <span className="ml-1 px-2 py-0.5 rounded-full bg-green-600 text-white text-[10px] font-semibold">in gym</span>}
                        </div>
                        <div className="flex flex-row gap-4 items-center">
                          <div className="flex items-center gap-1"><Dumbbell className="w-4 h-4 text-orange-400" /> <span>Workouts: <b>--</b></span></div>
                          <div className="flex items-center gap-1"><Soup className="w-4 h-4 text-blue-300" /> <span>Calories: <b>--</b></span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            )}
          </div>
        )}
      </main>
      {/* Delete Community Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} className="fixed z-50 inset-0 flex items-center justify-center">
        <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
        <div className="relative bg-zinc-900 rounded-xl p-6 max-w-xs w-full border border-gray-700 flex flex-col items-center">
          <h3 className="text-lg font-bold mb-2 text-white">Delete this community?</h3>
          <div className="text-white/80 text-xs mb-4">{deleteTarget?.name}<br/>This action cannot be undone.</div>
          <div className="flex gap-2 w-full">
            <button
              className="flex-1 px-3 py-1 rounded bg-red-600 text-white font-semibold text-xs hover:bg-red-700"
              onClick={async () => {
                setDeleteLoading(true);
                await deleteCommunityAndMembers(deleteTarget.id);
                setDeleteLoading(false);
                setDeleteTarget(null);
                window.location.reload();
              }}
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Deleting...' : 'Delete'}
            </button>
            <button
              className="flex-1 px-3 py-1 rounded bg-zinc-800 text-white font-semibold text-xs border border-gray-600 hover:bg-zinc-700"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteLoading}
            >
              Cancel
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
} 