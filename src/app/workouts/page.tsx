"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Eye, EyeOff } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { useRouter } from "next/navigation";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const muscleGroups = [
  "Chest", "Back", "Legs", "Arms", "Shoulders", "Core", "Full Body", "Rear Delt", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Abs"
];
const splitTypes = [
  "Push", "Pull", "Legs", "Upper", "Lower", "Chest", "Back", "Arms", "Shoulders", "Full Body", "Rest", "Custom..."
];

function getTodayIndex() {
  const idx = new Date().getDay();
  return idx === 0 ? 6 : idx - 1;
}

type Workout = {
  id: string;
  name: string;
  muscle: string;
  done: boolean;
};

type WorkoutsByDay = {
  [day: string]: Workout[];
};

type SplitByDay = {
  [day: string]: string;
};

// Add state for session/rest times by date
type SessionInfo = { created_at?: string; session_time?: number; rest_time?: number };

const STORAGE_KEY = "workouts_by_day";
const SPLIT_KEY = "split_by_day";

// Default workouts for splits (expanded)
const DEFAULT_SPLIT_WORKOUTS: Record<string, { name: string; muscle: string }[]> = {
  Push: [
    { name: "Bench Press", muscle: "Chest" },
    { name: "Incline Cable Fly", muscle: "Chest" },
    { name: "Dumbbell Shoulder Press", muscle: "Shoulders" },
    { name: "Egyptian Lateral Raise", muscle: "Shoulders" },
    { name: "Triceps Pushdown", muscle: "Triceps" },
    { name: "Overhead Cable Extension", muscle: "Triceps" },
    { name: "Flat Dumbbell Press Hold", muscle: "Chest" },
    { name: "Machine Overhead Press", muscle: "Shoulders" },
    { name: "V-Bar Dips", muscle: "Triceps" },
    { name: "Skull Crushers", muscle: "Triceps" },
    { name: "Cable Kickback", muscle: "Triceps" },
  ],
  Back: [
    { name: "Deadlift", muscle: "Back" },
    { name: "Pull-Up", muscle: "Back" },
    { name: "Barbell Row", muscle: "Back" },
    { name: "Lat Pulldown", muscle: "Back" },
    { name: "T-Bar Row", muscle: "Back" },
    { name: "Seated Cable Row", muscle: "Back" },
    { name: "Dumbbell Row", muscle: "Back" },
    { name: "Face Pull", muscle: "Rear Delts" },
    { name: "Inverted Row", muscle: "Back" },
    { name: "Straight-Arm Pulldown", muscle: "Back" },
    { name: "Chest-Supported Row", muscle: "Back" },
    { name: "Machine Row", muscle: "Back" },
  ],
  "Pull": [
    { name: "Weighted Pull-Up", muscle: "Back" },
    { name: "Barbell Row", muscle: "Back" },
    { name: "Lat Pulldown", muscle: "Back" },
    { name: "Dumbbell Row", muscle: "Back" },
    { name: "Seated Cable Row", muscle: "Back" },
    { name: "Face Pull", muscle: "Rear Delts" },
    { name: "Incline Dumbbell Curl", muscle: "Biceps" },
    { name: "Preacher Curl", muscle: "Biceps" },
    { name: "Hammer Curl", muscle: "Biceps" },
    { name: "Bayesian Curl", muscle: "Biceps" },
  ],
  "Legs": [
    { name: "Barbell Back Squat", muscle: "Quads/Glutes" },
    { name: "Romanian Deadlift", muscle: "Hamstrings" },
    { name: "Walking Lunge", muscle: "Quads/Glutes" },
    { name: "Leg Press", muscle: "Quads" },
    { name: "Leg Curl", muscle: "Hamstrings" },
    { name: "Bulgarian Split Squat", muscle: "Quads/Glutes" },
    { name: "Hack Squat", muscle: "Quads" },
    { name: "Glute Bridge", muscle: "Glutes" },
    { name: "Seated Calf Raise", muscle: "Calves" },
    { name: "Standing Calf Raise", muscle: "Calves" },
  ],
  "Upper": [
    { name: "Incline Bench Press", muscle: "Chest" },
    { name: "Pull-Up", muscle: "Back" },
    { name: "Overhead Press", muscle: "Shoulders" },
    { name: "Barbell Row", muscle: "Back" },
    { name: "Dumbbell Fly", muscle: "Chest" },
    { name: "Lateral Raise", muscle: "Shoulders" },
    { name: "Barbell Curl", muscle: "Biceps" },
    { name: "Triceps Pushdown", muscle: "Triceps" },
    { name: "Face Pull", muscle: "Rear Delts" },
    { name: "Cable Crossover", muscle: "Chest" },
  ],
  "Lower": [
    { name: "Front Squat", muscle: "Quads" },
    { name: "Deadlift", muscle: "Hamstrings/Glutes" },
    { name: "Leg Press", muscle: "Quads" },
    { name: "Romanian Deadlift", muscle: "Hamstrings" },
    { name: "Walking Lunge", muscle: "Glutes" },
    { name: "Step-Up", muscle: "Quads/Glutes" },
    { name: "Glute Kickback", muscle: "Glutes" },
    { name: "Seated Calf Raise", muscle: "Calves" },
    { name: "Standing Calf Raise", muscle: "Calves" },
    { name: "Hip Thrust", muscle: "Glutes" },
  ],
  "Chest": [
    { name: "Flat Bench Press", muscle: "Chest" },
    { name: "Incline Dumbbell Press", muscle: "Chest" },
    { name: "Decline Bench Press", muscle: "Chest" },
    { name: "Cable Crossover", muscle: "Chest" },
    { name: "Dumbbell Fly", muscle: "Chest" },
    { name: "Push-Up", muscle: "Chest" },
    { name: "Machine Chest Press", muscle: "Chest" },
    { name: "Incline Cable Fly", muscle: "Chest" },
    { name: "Chest Dip", muscle: "Chest" },
    { name: "Pec Deck Machine", muscle: "Chest" },
  ],
  "Arms": [
    { name: "Barbell Curl", muscle: "Biceps" },
    { name: "Dumbbell Curl", muscle: "Biceps" },
    { name: "Hammer Curl", muscle: "Biceps" },
    { name: "Preacher Curl", muscle: "Biceps" },
    { name: "Concentration Curl", muscle: "Biceps" },
    { name: "Triceps Pushdown", muscle: "Triceps" },
    { name: "Overhead Triceps Extension", muscle: "Triceps" },
    { name: "Skull Crusher", muscle: "Triceps" },
    { name: "Close-Grip Bench Press", muscle: "Triceps" },
    { name: "Dips", muscle: "Triceps" },
  ],
  "Shoulders": [
    { name: "Overhead Press", muscle: "Shoulders" },
    { name: "Dumbbell Lateral Raise", muscle: "Shoulders" },
    { name: "Front Raise", muscle: "Shoulders" },
    { name: "Rear Delt Fly", muscle: "Rear Delts" },
    { name: "Arnold Press", muscle: "Shoulders" },
    { name: "Face Pull", muscle: "Rear Delts" },
    { name: "Seated Dumbbell Press", muscle: "Shoulders" },
    { name: "Cable Lateral Raise", muscle: "Shoulders" },
    { name: "Barbell Upright Row", muscle: "Shoulders" },
    { name: "Machine Shoulder Press", muscle: "Shoulders" },
  ],
  "Full Body": [
    { name: "Deadlift", muscle: "Full Body" },
    { name: "Squat", muscle: "Full Body" },
    { name: "Clean and Press", muscle: "Full Body" },
    { name: "Snatch", muscle: "Full Body" },
    { name: "Thruster", muscle: "Full Body" },
    { name: "Kettlebell Swing", muscle: "Full Body" },
    { name: "Burpee", muscle: "Full Body" },
    { name: "Farmer's Walk", muscle: "Full Body" },
    { name: "Push Press", muscle: "Full Body" },
    { name: "Medicine Ball Slam", muscle: "Full Body" },
  ],
  "Rest": [
    { name: "Eat your food and sleep – lol 😴🍗", muscle: "Rest" },
  ],
};

// Helper to set a cookie
function setCookie(name: string, value: string, days = 7) {
  if (typeof document === "undefined") return;
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${d.toUTCString()};path=/`;
}

// Update muscle group cookie for a day
function updateMuscleCookie(day: string, workouts: Workout[]) {
  const doneMuscles = workouts.filter(w => w.done).map(w => w.muscle);
  setCookie(`workout_done_${day}`, encodeURIComponent(JSON.stringify(doneMuscles)));
}

// Helper to format seconds as mm:ss
function formatTime(sec?: number) {
  if (!sec || isNaN(sec)) return "--";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function WorkoutsPage() {
  // Particle effect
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

  // State
  const todayIdx = getTodayIndex();
  const [selectedDay, setSelectedDay] = useState(todayIdx);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Workouts and splits from Supabase
  const [workoutsByDay, setWorkoutsByDay] = useState<WorkoutsByDay>(() => weekdays.reduce((acc, day) => ({ ...acc, [day]: [] }), {} as WorkoutsByDay));
  const [splitByDay, setSplitByDay] = useState<SplitByDay>(() => weekdays.reduce((acc, day) => ({ ...acc, [day]: "" }), {} as SplitByDay));
  const [input, setInput] = useState("");
  const [muscle, setMuscle] = useState("");
  const [showMuscleIdx, setShowMuscleIdx] = useState<number | null>(null);
  const tapTimestamps = useRef<number[]>([]);
  const muscleTimeout = useRef<NodeJS.Timeout | null>(null);
  const [customSplit, setCustomSplit] = useState("");
  const [showAdder, setShowAdder] = useState(false);
  const [showSplitSelector, setShowSplitSelector] = useState(false);
  // For long press detection
  const LONG_PRESS_DURATION = 1000; // 1 second
  // Track if default split workouts are present for the day
  const split = splitByDay[weekdays[selectedDay]];
  const defaultWorkouts = DEFAULT_SPLIT_WORKOUTS[split] || [];
  const defaultNames = new Set(defaultWorkouts.map(w => w.name));
  const hasDefaultWorkouts = workoutsByDay[weekdays[selectedDay]].some(w => defaultNames.has(w.name));
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  // Add state for session/rest times by date
  const [sessionInfos, setSessionInfos] = useState<SessionInfo[]>([]);

  // Fetch user and data from Supabase
  useEffect(() => {
    const fetchData = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        router.replace("/");
        return;
      }
      setUser(userData.user);
      // Fetch workouts
      const { data: workoutRows } = await supabase
        .from("workouts")
        .select("id, day, name, muscle, done, created_at")
        .eq("user_id", userData.user.id);
      const newWorkouts: WorkoutsByDay = weekdays.reduce((acc, day) => ({ ...acc, [day]: [] }), {} as WorkoutsByDay);
      if (workoutRows) {
        for (const w of workoutRows as any[]) {
          if (newWorkouts[w.day]) newWorkouts[w.day].push({ ...w });
        }
      }
      setWorkoutsByDay(newWorkouts);
      // Fetch splits
      const { data: splitRows } = await supabase
        .from("workout_splits")
        .select("day, split_type")
        .eq("user_id", userData.user.id);
      const newSplits: SplitByDay = weekdays.reduce((acc, day) => ({ ...acc, [day]: "" }), {} as SplitByDay);
      if (splitRows) {
        for (const s of splitRows as any[]) {
          newSplits[s.day] = s.split_type;
        }
      }
      setSplitByDay(newSplits);
      setLoading(false);
    };
    fetchData();
  }, [router]);

  // Fetch session/rest times for the user
  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return;
      // Fetch all session/rest times for this user
      const { data: sessionRows } = await supabase
        .from("workouts")
        .select("created_at, session_time, rest_time")
        .eq("user_id", userData.user.id);
      if (sessionRows) setSessionInfos(sessionRows);
    })();
  }, []);

  // Persist to localStorage
  useEffect(() => {
    // No longer needed for workouts and splits
  }, [workoutsByDay]);
  useEffect(() => {
    // No longer needed for workouts and splits
  }, [splitByDay]);

  // Add workout to Supabase
  const addWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !muscle.trim() || !user) return;
    const day = weekdays[selectedDay];
    const { data, error } = await supabase.from("workouts").insert({
      user_id: user.id,
      day,
      name: input.trim(),
      muscle: muscle.trim(),
      done: false,
    }).select();
    if (!error && data && data.length > 0) {
      setWorkoutsByDay(prev => ({
        ...prev,
        [day]: [...prev[day], data[0]],
      }));
    }
    setInput("");
    setMuscle("");
  };

  // Remove workout from Supabase
  const removeWorkout = async (idx: number) => {
    if (!user) return;
    const day = weekdays[selectedDay];
    const workout = workoutsByDay[day][idx];
    await supabase.from("workouts").delete().eq("id", workout.id);
    setWorkoutsByDay(prev => ({
      ...prev,
      [day]: prev[day].filter((_, i) => i !== idx),
    }));
  };

  // Toggle done in Supabase
  const toggleDone = async (idx: number) => {
    if (!user) return;
    const day = weekdays[selectedDay];
    const workout = workoutsByDay[day][idx];
    const newDone = !workout.done;
    // Set date to today if marking as done, otherwise clear date
    const today = new Date().toISOString().slice(0, 10);
    await supabase.from("workouts").update({
      done: newDone,
      date: newDone ? today : null
    }).eq("id", workout.id);
    setWorkoutsByDay(prev => ({
      ...prev,
      [day]: prev[day].map((w, i) => i === idx ? { ...w, done: newDone, date: newDone ? today : null } : w),
    }));
  };

  // Triple tap handler
  const handleTripleTap = (idx: number) => {
    const now = Date.now();
    tapTimestamps.current = tapTimestamps.current.filter(ts => now - ts < 600);
    tapTimestamps.current.push(now);
    if (tapTimestamps.current.length >= 3) {
      setShowMuscleIdx(idx);
      if (muscleTimeout.current) clearTimeout(muscleTimeout.current);
      muscleTimeout.current = setTimeout(() => {
        setShowMuscleIdx(null);
        tapTimestamps.current = [];
      }, 1000);
      tapTimestamps.current = [];
    }
  };

  // Split type change in Supabase
  const handleSplitChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const day = weekdays[selectedDay];
    setSplitByDay(prev => ({ ...prev, [day]: val === "Custom..." ? customSplit : val }));
    if (!user) return;
    await supabase.from("workout_splits").upsert({
      user_id: user.id,
      day,
      split_type: val === "Custom..." ? customSplit : val,
    }, { onConflict: "user_id,day" });
  };

  // Muscle group count summary (only for checked/done items)
  const muscleCount: Record<string, number> = {};
  workoutsByDay[weekdays[selectedDay]].forEach(w => {
    if (w.done) {
      if (!muscleCount[w.muscle]) muscleCount[w.muscle] = 0;
      muscleCount[w.muscle]++;
    }
  });
  const muscleSummary = Object.entries(muscleCount)
    .filter(([muscle, count]) => muscle && count > 0)
    .map(([muscle, count]) => `${muscle}: ${count}`)
    .join(", ");

  const handleAutoButton = () => {
    if (!split || !DEFAULT_SPLIT_WORKOUTS[split]) return;
    if (hasDefaultWorkouts) {
      setShowRemoveConfirm(true);
    } else {
      setWorkoutsByDay(prev => {
        const day = weekdays[selectedDay];
        // Avoid duplicates: only add if not already present by name
        const existingNames = new Set(prev[day].map(w => w.name));
        const toAdd = DEFAULT_SPLIT_WORKOUTS[split].filter(w => !existingNames.has(w.name));
        return {
          ...prev,
          [day]: [
            ...prev[day],
            ...toAdd.map(w => ({
              ...w,
              done: false,
              id: `${Date.now()}-${Math.random()}` // temporary unique id
            })),
          ],
        };
      });
    }
  };
  const removeDefaultSplitWorkouts = () => {
    setWorkoutsByDay(prev => {
      const day = weekdays[selectedDay];
      return {
        ...prev,
        [day]: prev[day].filter(w => !defaultNames.has(w.name)),
      };
    });
    setShowRemoveConfirm(false);
  };

  // UI
  return (
    <div className="relative min-h-screen w-full font-unica-one">
      {/* Particle background */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" style={{ pointerEvents: 'none' }} />
      {/* Vertical fade overlay */}
      <div className="pointer-events-none absolute inset-0 z-10" style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,1) 90%)'}} />
      {/* Main content */}
      <main className="relative z-20 min-h-screen flex flex-col items-center bg-transparent text-white font-normal p-4 pb-40">
        <h1 className="text-2xl md:text-3xl font-bold text-center mb-6 tracking-tight">Workouts</h1>
        {/* Weekday row */}
        <div className="flex justify-center gap-2 mb-6">
          {weekdays.map((day, i) => (
            <button
              key={day}
              onClick={() => setSelectedDay(i)}
              className={`px-2 py-1 rounded-full text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-400 ${
                i === selectedDay
                  ? "bg-white/10 text-white"
                  : "text-white/40 bg-white/5 opacity-60 hover:bg-white/10"
              }`}
            >
              {day}
            </button>
          ))}
        </div>
        {/* Toggle workout adder */}
        <button
          className="mb-5 text-xs text-orange-300 px-4 py-1 border border-orange-300 rounded-full focus:outline-none transition-colors hover:bg-orange-950/30"
          onClick={() => setShowAdder(v => !v)}
        >
          {showAdder ? "Hide" : "add workout"}
        </button>
        <AnimatePresence>
          {showAdder && (
            <motion.form
              onSubmit={addWorkout}
              className="flex flex-col gap-2 mb-6 w-full max-w-xs"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-row gap-2">
                <input
                  className="bg-zinc-900/80 border border-zinc-700 rounded-full px-2 py-1 text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-400 flex-1 text-xs max-w-[90px]"
                  placeholder="Workout"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  maxLength={18}
                />
                <select
                  className="bg-zinc-900/80 border border-zinc-700 rounded-full px-2 py-1 text-white focus:outline-none focus:ring-2 focus:ring-orange-400 flex-1 min-w-[70px] text-xs"
                  value={muscle}
                  onChange={e => setMuscle(e.target.value)}
                >
                  <option value="">Muscle group</option>
                  {muscleGroups.map(m => <option key={m}>{m}</option>)}
          </select>
                <button
                  type="submit"
                  className="bg-[#ff9066] hover:bg-[#d67835] text-black font-semibold px-3 py-1 rounded-full transition-colors text-xs"
                >
                  Add
                </button>
              </div>
              {/* Custom picked workouts button, small and to the right */}
              {DEFAULT_SPLIT_WORKOUTS[split] && (
                <>
                  <div className="flex flex-row justify-end items-center mt-1">
                    <button
                      type="button"
                      className="rounded-full bg-orange-100 hover:bg-orange-200 text-orange-700 font-semibold py-1 px-2 text-[10px] shadow transition-colors border border-orange-200 whitespace-nowrap"
                      style={{ minWidth: 'auto', height: '28px', fontWeight: 600 }}
                      onClick={handleAutoButton}
                      aria-label={hasDefaultWorkouts ? `Remove custom picked ${split} split` : `Add custom picked ${split} split`}
                    >
                      Custom picked workouts
                    </button>
                  </div>
                  {/* Remove confirmation dialog */}
                  {showRemoveConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 max-w-xs w-full text-center">
                        <div className="mb-4 text-white font-semibold text-base">Remove all custom picked {split} split workouts for this day?</div>
                        <div className="flex gap-3 justify-center">
                          <button
                            className="px-4 py-1 rounded-full bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs"
                            onClick={removeDefaultSplitWorkouts}
                          >
                            Yes, remove
                          </button>
                          <button
                            className="px-4 py-1 rounded-full bg-zinc-700 hover:bg-zinc-600 text-white font-semibold text-xs"
                            onClick={() => setShowRemoveConfirm(false)}
                          >
                            Cancel
                          </button>
        </div>
        </div>
        </div>
                  )}
                </>
              )}
            </motion.form>
          )}
        </AnimatePresence>
        {/* Workouts list */}
        <div className="flex flex-wrap gap-2 justify-center w-full max-w-[240px]">
          <AnimatePresence>
            {workoutsByDay[weekdays[selectedDay]].map((w, idx) => (
              <motion.div
                key={idx}
                layout
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 30, mass: 0.5 }}
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap overflow-hidden ring-1 ring-inset transition-all duration-200 cursor-pointer select-none gap-1 max-w-[140px] ${
                  w.done
                    ? "bg-[#2a1711] text-[#ff9066] ring-[hsla(0,0%,100%,0.12)]"
                    : "bg-zinc-800/60 text-zinc-300 ring-[hsla(0,0%,100%,0.06)] hover:bg-zinc-700/80"
                }`}
                onClick={() => handleTripleTap(idx)}
              >
                <span onClick={() => toggleDone(idx)} className="flex items-center gap-1 cursor-pointer select-none">
                  {showMuscleIdx === idx ? (
                    <span className="text-orange-300 font-semibold break-all">{w.muscle}</span>
                  ) : (
                    <span className="break-all">{w.name}</span>
                  )}
                  {w.done && (
                    <span className="ml-1"><Check className="w-3 h-3 text-[#ff9066]" strokeWidth={1.5} /></span>
                  )}
                </span>
                {/* Only show delete icon if not selected (not done) */}
                {!w.done && (
                  <button onClick={() => removeWorkout(idx)} className="ml-1 text-red-400 hover:text-red-200"><X className="w-3 h-3" /></button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {workoutsByDay[weekdays[selectedDay]].length === 0 && (
          <div className="text-center text-zinc-500 mt-6 text-xs">No workouts for this day yet.</div>
        )}
        {/* In the UI, for today, use created_at.slice(0, 10) */}
        {sessionInfos.length > 0 && (
          <div className="mt-4 mb-2 p-3 rounded-xl bg-white/5 border border-gray-500/40 text-xs text-white w-full max-w-xs text-center mx-auto">
            <div className="font-semibold mb-1">Today's Session</div>
            <div>Session: <span className="font-bold">{formatTime(sessionInfos.find(s => s.created_at && s.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10))?.session_time)}</span></div>
            <div>Rest: <span className="font-bold">{formatTime(sessionInfos.find(s => s.created_at && s.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10))?.rest_time)}</span></div>
          </div>
        )}
      </main>
      {/* Split type selector and muscle summary at the very bottom above dashboard */}
      <div className="fixed bottom-20 left-0 w-full z-40 flex flex-col items-center pb-2 pointer-events-auto">
        <div className="relative flex flex-col items-center w-full max-w-xs mx-auto px-4">
          {/* Gradient fade background for split selector */}
          <div className="absolute -top-6 left-0 w-full h-12 pointer-events-none z-10" style={{background: 'linear-gradient(to top, rgba(0,0,0,0.92) 80%, rgba(0,0,0,0.0) 100%)'}} />
          {/* Centered show/hide selector button, no heading */}
          <div className="flex justify-center w-full mb-1 relative z-20">
            <button
              className="text-white/80 hover:text-white/100 p-1 rounded-full focus:outline-none"
              onClick={() => setShowSplitSelector(v => !v)}
              aria-label={showSplitSelector ? 'Hide Split Selector' : 'Show Split Selector'}
            >
              {showSplitSelector ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <AnimatePresence>
            {showSplitSelector && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full flex justify-center relative z-20"
              >
                <select
                  className="bg-zinc-900/80 border border-zinc-700 rounded-full px-3 py-1 text-white focus:outline-none focus:ring-2 focus:ring-orange-400 w-full text-sm mb-2 max-w-xs mx-auto"
                  value={splitByDay[weekdays[selectedDay]] || ""}
                  onChange={handleSplitChange}
                >
                  <option value="">Select split</option>
                  {splitTypes.map(s => <option key={s}>{s}</option>)}
                  <option value="Custom...">Custom...</option>
                </select>
                {splitByDay[weekdays[selectedDay]] === "Custom..." && (
                  <input
                    className="bg-zinc-900/80 border border-zinc-700 rounded-full px-3 py-1 text-white focus:outline-none focus:ring-2 focus:ring-orange-400 w-full text-sm mt-1 max-w-xs mx-auto"
                    placeholder="Enter custom split"
                    value={customSplit}
                    onChange={e => setCustomSplit(e.target.value)}
                    onBlur={() => handleSplitChange({ target: { value: customSplit } } as React.ChangeEvent<HTMLSelectElement>)}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
          {splitByDay[weekdays[selectedDay]] && splitByDay[weekdays[selectedDay]] !== "Custom..." && (
            <div className="mt-1 text-xs text-orange-300 font-semibold text-center relative z-20">{splitByDay[weekdays[selectedDay]]}</div>
          )}
          {muscleSummary && (
            <div className="mt-1 text-xs text-zinc-400 font-medium text-center relative z-20">{muscleSummary}</div>
          )}
        </div>
      </div>
    </div>
  );
} 