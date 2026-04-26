"use client";
import { useState, useEffect, useRef } from "react";
import { Camera, Eye, EyeOff } from "lucide-react";
import { Unica_One } from "next/font/google";
import { MetricsCard } from "../../../components/ui/card";
import { StatsChart } from "../../../components/StatsChart";
import { supabase } from "../../lib/supabaseClient";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { HealthProfileForm, UserProfile } from "../../../components/HealthProfileForm";

const unicaOne = Unica_One({
  subsets: ["latin"],
  weight: ["400"],
});

const PROFILE_KEY = "health_user_profile";

// Add helpers for muscle hits and PRs
function getWeeklyMuscleHits(): Record<string, number> {
  if (typeof document === "undefined") return {};
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const muscleCount: Record<string, number> = {};
  for (const day of weekdays) {
    const cookie = document.cookie.match('(^|;) ?workout_done_' + day + '=([^;]*)(;|$)');
    if (cookie && cookie[2]) {
      try {
        const arr: string[] = JSON.parse(decodeURIComponent(cookie[2]));
        for (const m of arr) {
          muscleCount[m] = (muscleCount[m] || 0) + 1;
        }
      } catch {}
    }
  }
  return muscleCount;
}
const PRS_KEY = "profile_prs";
type PR = { id: string; name: string; value: string; reps: string };

// Main muscle groups to always show in summary
const MAIN_MUSCLE_GROUPS = [
  "Chest", "Back", "Shoulders", "Legs", "Triceps", "Biceps", "Glutes", "Calves", "Hamstrings", "Quads", "Abs", "Core", "Full Body", "Rest"
];

// Motivational quotes for rotation
const MOTIVATION_QUOTES = [
  "The only bad workout is the one you didn’t do. – Unknown",
  "Discipline is doing it even when no one’s watching. – Jocko Willink",
  "You don’t have to be extreme, just consistent. – Tom Platz",
  "Small wins daily lead to big victories. – Michael Jordan",
  "It’s supposed to be hard. That’s what makes it great. – Greg Plitt",
  "Champions do extra. – Ray Lewis",
  "You either suffer the pain of discipline or the pain of regret. – Jim Rohn",
  "Show up. Do the work. Repeat. – Unknown",
  "You don’t find willpower, you create it. – Joe Rogan",
  "Go to war with your weakness. – David Goggins",
  "Success is the sum of small efforts repeated daily. – Robert Collier",
  "Train like there’s someone out there working harder than you. – Usain Bolt",
  "Motivation gets you started, discipline keeps you going. – Unknown",
  "The real flex is showing up when you don’t feel like it. – Unknown",
  "Consistency beats talent when talent doesn’t work. – Tim Notke",
  "Fall in love with the process, not just the results. – Eric Thomas",
  "Don’t wait for inspiration. Be your own push. – Unknown",
  "Grind in silence. Let your gains make the noise. – Unknown",
  "You can rest, but don’t quit. – Unknown",
  "Excuses don’t burn calories. – Unknown",
  "Discipline is choosing what you want most over what you want now. – Craig Groeschel",
  "Keep showing up. Especially when it’s hard. – Unknown",
  "No one cares, work harder. – Cameron Hanes",
  "The pain you feel today will be the strength you feel tomorrow. – Unknown",
  "Wake up with purpose. Train with intention. – Unknown",
  "You grow by doing hard things daily. – David Goggins",
  "Be patient. Progress takes time. – Jeff Nippard",
  "There is no off-season. – Tom Brady",
  "Your only competition is your past self. – Unknown",
  "Be so consistent it looks like obsession. – Unknown",
];

export default function HealthPage() {
  // Particle effect setup
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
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
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }
    function animate() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const particle of particles) {
        particle.update();
        particle.draw();
      }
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

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Profile and PRs from Supabase
  const [profile, setProfile] = useState<UserProfile>({
    name: "",
    age: "",
    weight: "",
    targetWeight: "",
    maintenanceCalories: "",
    profilePicture: "",
  });
  const [prs, setPRs] = useState<PR[]>([]);

  // Fetch user and data from Supabase
  useEffect(() => {
    const fetchData = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        router.replace("/");
        return;
      }
      setUser(userData.user);
      // Fetch profile
      const { data: profileRow } = await supabase
        .from("user_profile")
        .select("name, age, weight, target_weight, maintenance_calories, profile_picture")
        .eq("user_id", userData.user.id)
        .single();
      if (profileRow) {
        setProfile({
          name: profileRow.name || "",
          age: profileRow.age?.toString() || "",
          weight: profileRow.weight?.toString() || "",
          targetWeight: profileRow.target_weight?.toString() || "",
          maintenanceCalories: profileRow.maintenance_calories?.toString() || "",
          profilePicture: profileRow.profile_picture || "",
        });
      }
      // Fetch PRs
      const { data: prRows } = await supabase
        .from("prs")
        .select("id, name, value, reps")
        .eq("user_id", userData.user.id);
      setPRs(prRows || []);
      setLoading(false);
    };
    fetchData();
  }, [router]);

  // Save profile to Supabase
  const saveProfile = async (newProfile: UserProfile) => {
    if (!user) return;
    await supabase.from("user_profile").upsert({
      user_id: user.id,
      name: newProfile.name,
      age: newProfile.age ? Number(newProfile.age) : null,
      weight: newProfile.weight ? Number(newProfile.weight) : null,
      target_weight: newProfile.targetWeight ? Number(newProfile.targetWeight) : null,
      maintenance_calories: newProfile.maintenanceCalories ? Number(newProfile.maintenanceCalories) : null,
      profile_picture: newProfile.profilePicture,
    }, { onConflict: "user_id" });
    setProfile(newProfile);
  };

  // Show/hide editing section
  const [showEditing, setShowEditing] = useState(false);

  // PR state
  const [prName, setPRName] = useState("");
  const [prValue, setPRValue] = useState("");
  const [prReps, setPRReps] = useState("");
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editValue, setEditValue] = useState("");
  const [editReps, setEditReps] = useState("");
  const [showAddPR, setShowAddPR] = useState(false);

  // Save PRs to Supabase
  const addPR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prName.trim() || !prValue.trim() || !prReps.trim() || !user) return;
    const { data, error } = await supabase.from("prs").insert({
      user_id: user.id,
      name: prName.trim(),
      value: prValue.trim(),
      reps: prReps.trim(),
    }).select();
    if (!error && data && data.length > 0) {
      setPRs(prev => [...prev, data[0]]);
    }
    setPRName("");
    setPRValue("");
    setPRReps("");
    setShowAddPR(false);
  };
  const removePR = async (idx: number) => {
    if (!user) return;
    const pr = prs[idx];
    await supabase.from("prs").delete().eq("id", pr.id);
    setPRs(prs => prs.filter((_, i) => i !== idx));
  };
  const startEdit = (idx: number) => {
    setEditIdx(idx);
    setEditName(prs[idx].name);
    setEditValue(prs[idx].value);
    setEditReps(prs[idx].reps);
  };
  const saveEdit = async (idx: number) => {
    if (!editName.trim() || !editValue.trim() || !editReps.trim() || !user) return;
    const pr = prs[idx];
    await supabase.from("prs").update({
      name: editName.trim(),
      value: editValue.trim(),
      reps: editReps.trim(),
    }).eq("id", pr.id);
    setPRs(prs => prs.map((pr, i) => i === idx ? { ...pr, name: editName.trim(), value: editValue.trim(), reps: editReps.trim() } : pr));
    setEditIdx(null);
    setEditName("");
    setEditValue("");
    setEditReps("");
  };
  const cancelEdit = () => {
    setEditIdx(null);
    setEditName("");
    setEditValue("");
    setEditReps("");
  };

  const handleInputChange = (field: keyof UserProfile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  // Profile image upload and display
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setProfile(prev => ({ ...prev, profilePicture: result }));
      };
      reader.readAsDataURL(file);
    }
  };

  async function fetchMuscleHits(userId: string) {
    // Get ISO string for 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const since = sevenDaysAgo.toISOString();

    const { data } = await supabase
      .from("workouts")
      .select("muscle, done, created_at")
      .eq("user_id", userId)
      .eq("done", true)
      .gte("created_at", since);

    const muscleCount: Record<string, number> = {};
    if (data) {
      for (const row of data) {
        if (row.muscle) {
          muscleCount[row.muscle] = (muscleCount[row.muscle] || 0) + 1;
        }
      }
    }
    return muscleCount;
  }

  const { data: muscleHits = {}, isLoading: muscleLoading } = useSWR<Record<string, number>>(
    user ? ["muscleHits", user.id] : null,
    () => fetchMuscleHits(user.id)
  );

  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const muscleGroups = [
    "Chest", "Back", "Legs", "Arms", "Shoulders", "Core", "Full Body", "Rear Delt", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Abs"
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className={`relative min-h-screen w-full ${unicaOne.className}`}>
      {/* Particle background */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" style={{ pointerEvents: 'none' }} />
      {/* Vertical fade overlay */}
      <div className="pointer-events-none absolute inset-0 z-10" style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,1) 90%)'}} />
      {/* Main health content */}
      <main className="relative z-20 min-h-screen flex flex-col items-center bg-transparent text-white font-normal p-6 pb-32">
        <h1 className="text-4xl md:text-5xl font-bold mb-2 md:py-6 pt-6 text-center">
          Profile
        </h1>
        {/* Animated motivational quote */}
        <div className="w-full flex justify-center items-center min-h-[48px] mb-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={0} // Always show the first quote
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
              className="text-orange-200 text-center text-sm font-medium px-2 max-w-xs md:max-w-md"
              style={{ minHeight: 32 }}
            >
              {MOTIVATION_QUOTES[0]}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="w-full max-w-sm space-y-4">
          {/* Calorie graph for last 7 days, using StatsChart, no title */}
          {user && <StatsChart userId={user.id} />}
          {/* Summary Section */}
          {profile.name && (
            <div className="bg-white/5 border border-gray-500/40 rounded-xl p-4">
              <h2 className="text-lg font-semibold mb-3">Summary</h2>
              <div className="space-y-1.5 text-xs">
                {profile.name && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Name:</span>
                    <span className="text-white">{profile.name}</span>
                  </div>
                )}
                {profile.age && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Age:</span>
                    <span className="text-white">{profile.age} years</span>
                  </div>
                )}
                {profile.weight && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Current Weight:</span>
                    <span className="text-white">{profile.weight} kg</span>
                  </div>
                )}
                {profile.targetWeight && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Target Weight:</span>
                    <span className="text-white">{profile.targetWeight} kg</span>
                  </div>
                )}
                {profile.maintenanceCalories && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Daily Goal:</span>
                    <span className="text-white">{profile.maintenanceCalories} kcal</span>
                  </div>
                )}
                {profile.weight && profile.targetWeight && (
                  <div className="flex justify-between pt-1.5 border-t border-white/10">
                    <span className="text-white/60">Weight to lose:</span>
                    <span className="text-white">
                      {Math.abs(parseFloat(profile.weight) - parseFloat(profile.targetWeight)).toFixed(1)} kg
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Muscle hits summary box */}
          <div className="mt-6 mb-2 p-4 rounded-xl bg-white/5 border border-gray-500/40 text-xs text-white w-full max-w-xs text-center mx-auto">
            <div className="font-semibold mb-1">Muscle Groups Hit This Week</div>
            <div className="flex flex-wrap justify-center gap-2">
              {muscleLoading ? (
                <span className="text-zinc-400">Loading...</span>
              ) : (
                muscleGroups.map(muscle => (
                  <span key={muscle} className="px-2 py-1 rounded-full bg-white/10 text-white font-medium">
                    {muscle}: {muscleHits[muscle] || 0}
                  </span>
                ))
              )}
            </div>
          </div>
          {/* PR section */}
          <div className="mt-6 w-full max-w-xs bg-white/5 border border-gray-500/40 rounded-xl p-4 mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm text-white">Personal Records (PRs)</span>
              <button
                onClick={() => setShowAddPR(v => !v)}
                className="text-white/80 hover:text-white/100 p-1 rounded-full focus:outline-none"
                aria-label={showAddPR ? 'Hide Add PR' : 'Show Add PR'}
              >
                {showAddPR ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {showAddPR && (
              <form onSubmit={addPR} className="flex flex-col gap-2 mb-3 animate-fade-in">
                <input
                  className="flex-1 px-2 py-1 rounded border border-gray-500/40 bg-white/10 text-xs text-white"
                  placeholder="Workout"
                  value={prName}
                  onChange={e => setPRName(e.target.value)}
                  maxLength={24}
                />
                <input
                  className="w-20 px-2 py-1 rounded border border-gray-500/40 bg-white/10 text-xs text-white"
                  placeholder="PR Value"
                  value={prValue}
                  onChange={e => setPRValue(e.target.value)}
                  maxLength={12}
                />
                <input
                  className="w-20 px-2 py-1 rounded border border-gray-500/40 bg-white/10 text-xs text-white"
                  placeholder="Reps"
                  value={prReps}
                  onChange={e => setPRReps(e.target.value)}
                  maxLength={8}
                />
                <button type="submit" className="px-3 py-1 rounded bg-white/10 text-white font-semibold text-xs hover:bg-white/20 border border-gray-500/40 w-full md:w-auto">Add</button>
              </form>
            )}
            <div className="space-y-1">
              {prs.length === 0 && <div className="text-zinc-400 text-xs">No PRs yet.</div>}
              {prs.map((pr, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-white/10 rounded px-2 py-1 text-xs text-white">
                  {editIdx === idx ? (
                    <>
                      <input
                        className="flex-1 px-1 py-0.5 rounded border border-gray-500/40 bg-white/10 text-white"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        maxLength={24}
                        autoFocus
                      />
                      <input
                        className="w-16 px-1 py-0.5 rounded border border-gray-500/40 bg-white/10 text-white"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        maxLength={12}
                      />
                      <input
                        className="w-12 px-1 py-0.5 rounded border border-gray-500/40 bg-white/10 text-white"
                        value={editReps}
                        onChange={e => setEditReps(e.target.value)}
                        maxLength={8}
                      />
                      <button onClick={() => saveEdit(idx)} className="text-green-400 ml-1">Save</button>
                      <button onClick={cancelEdit} className="text-zinc-400 ml-1">Cancel</button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 font-medium text-white">{pr.name}</span>
                      <span className="font-bold text-white/80">{pr.value}</span>
                      <span className="text-white/60">x{pr.reps}</span>
                      <button onClick={() => startEdit(idx)} className="text-white/70 ml-1">Edit</button>
                      <button onClick={() => removePR(idx)} className="text-white/50 ml-1">Delete</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Edit Profile Toggle */}
          <div className="text-center">
            <button
              onClick={() => setShowEditing(!showEditing)}
              className="flex items-center justify-center gap-2 mx-auto text-white/80 hover:text-white transition-colors text-sm"
            >
              {showEditing ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  Hide Editing
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  Edit Profile
                </>
              )}
            </button>
          </div>

          {/* Personal Details - Hidden by default */}
          {showEditing && user && (
            <HealthProfileForm
              initialProfile={profile as UserProfile}
              userId={user.id}
              onComplete={() => {
                setShowEditing(false);
                // Optionally, refetch profile here if needed
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
} 