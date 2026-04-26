"use client";
import { useState, useEffect, useRef } from "react";
import { Unica_One } from "next/font/google";
import { supabase } from "../../lib/supabaseClient";
import { useRouter } from "next/navigation";
// NOTE: You must run 'npm install swr' in your project root if you haven't already!
import useSWR, { mutate } from "swr";
import { Dialog } from "@headlessui/react";
import { Info, Clock, Star, Plus, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const unicaOne = Unica_One({
  subsets: ["latin"],
  weight: ["400"],
});

const mealTypes = ["Breakfast", "Lunch", "Dinner"] as const;
type MealType = typeof mealTypes[number];

type MealEntry = {
  name: string;
  calories: number;
  date: string;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
};

type Meals = Record<MealType, MealEntry[]>;

type QuickFood = {
  name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  serving_type: string;
  serving_size: number;
  frequency?: number;
  lastAdded?: string;
};

function getTodayLabelParts() {
  const now = new Date();
  const month = now.toLocaleString("en-US", { month: "short" });
  const day = now.getDate();
  return { month, day };
}

const MEALS_KEY = "tracker_meals";
const ACTIVITY_KEY = "tracker_activity_level";
const SLIDER_VIS_KEY = "tracker_show_activity_slider";

// Helper to sum macros for the day
function sumMacros(meals: Meals) {
  let protein = 0, carbs = 0, fat = 0;
  for (const meal of Object.values(meals)) {
    for (const entry of meal) {
      protein += entry.protein_g || 0;
      carbs += entry.carbs_g || 0;
      fat += entry.fat_g || 0;
    }
  }
  return { protein, carbs, fat };
}

// Pie chart SVG component with click-to-show-amounts in legend
function MacroPieChart({ protein, carbs, fat }: { protein: number, carbs: number, fat: number }) {
  const total = protein + carbs + fat;
  if (total === 0) return <div className="text-white/40 text-sm text-center">No macros logged yet.</div>;
  const proteinPct = protein / total;
  const carbsPct = carbs / total;
  const fatPct = fat / total;
  const proteinArc = proteinPct * 360;
  const carbsArc = carbsPct * 360;

  function arcMidpoint(startAngle: number, endAngle: number, r: number, cx: number, cy: number) {
    const midAngle = (startAngle + endAngle) / 2;
    const rad = (midAngle - 90) * Math.PI / 180.0;
    return {
      x: cx + r * 0.7 * Math.cos(rad),
      y: cy + r * 0.7 * Math.sin(rad),
      angle: midAngle
    };
  }

  const cx = 50, cy = 50, r = 40;
  const proteinArcVal = proteinArc;
  const carbsArcVal = carbsArc;
  const fatArcVal = 360 - (proteinArc + carbsArc);

  return (
    <div className="flex flex-col items-center mt-8 mb-8 select-none">
      <div style={{ background: '#18181b', borderRadius: '30%', padding: 8, border: '1.5px solid rgba(255,255,255,0.4)', display: 'inline-block', marginBottom: 24 }}>
        <svg width={100} height={100} viewBox="0 0 100 100">
          {/* Pie arcs */}
          <path d={describeArc(0, proteinArc, '#4ADE80')} fill="#4ADE80" />
          <path d={describeArc(proteinArc, proteinArc + carbsArc, '#F87171')} fill="#F87171" />
          <path d={describeArc(proteinArc + carbsArc, 360, '#FACC15')} fill="#FACC15" />
        </svg>
      </div>
      <div className="flex gap-4 mt-2 text-xs text-white/80 items-center justify-center">
        <span className="flex flex-col items-center gap-0 min-w-[70px] justify-center">
          <span className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full" style={{ background: '#4ADE80' }} />
            Protein
          </span>
          <span className="text-white font-bold text-sm mt-0.5">{Math.round(protein)} g</span>
        </span>
        <span className="flex flex-col items-center gap-0 min-w-[70px] justify-center">
          <span className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full" style={{ background: '#F87171' }} />
            Carbs
          </span>
          <span className="text-white font-bold text-sm mt-0.5">{Math.round(carbs)} g</span>
        </span>
        <span className="flex flex-col items-center gap-0 min-w-[70px] justify-center">
          <span className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full" style={{ background: '#FACC15' }} />
            Fat
          </span>
          <span className="text-white font-bold text-sm mt-0.5">{Math.round(fat)} g</span>
        </span>
      </div>
    </div>
  );
}

// Helper to describe an SVG arc (for pie chart)
function describeArc(startAngle: number, endAngle: number, color: string) {
  const r = 40, cx = 50, cy = 50;
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M", cx, cy,
    "L", start.x, start.y,
    "A", r, r, 0, largeArcFlag, 0, end.x, end.y,
    "Z"
  ].join(" ");
}
function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = (angle - 90) * Math.PI / 180.0;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

// Quick Add Food Component
function QuickAddFood({ food, onAdd, mealType }: { food: QuickFood, onAdd: (food: QuickFood) => void, mealType: MealType }) {
  return (
    <button
      onClick={() => onAdd(food)}
      className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg p-3 flex flex-col items-center gap-1 transition-all duration-200 hover:scale-105"
    >
      <div className="text-xs font-semibold text-white/90 text-center leading-tight">{food.name}</div>
      <div className="text-xs text-white/60">{food.calories} kcal</div>
      {food.frequency && (
        <div className="flex items-center gap-1 text-[10px] text-white/40">
          <Star className="w-3 h-3" />
          <span>{food.frequency}x</span>
        </div>
      )}
    </button>
  );
}

export default function TrackerPage() {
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
  // Add new state for modal switching
  const [showAdd, setShowAdd] = useState<MealType | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [itemName, setItemName] = useState("");
  const [calories, setCalories] = useState("");
  const longPressTimeout = useRef<NodeJS.Timeout | null>(null);
  const [showSlider, setShowSlider] = useState(false);
  const [showHelper, setShowHelper] = useState(false);

  // Add new state for food search and macros
  const [foodQuery, setFoodQuery] = useState("");
  const [foodSuggestions, setFoodSuggestions] = useState<any[]>([]);
  const [selectedFood, setSelectedFood] = useState<any | null>(null);
  const [servingSize, setServingSize] = useState(100); // grams
  const [servingType, setServingType] = useState<string>("g");
  const [servingBase, setServingBase] = useState<number>(100); // default 100g
  const [scaledMacros, setScaledMacros] = useState({calories: 0, fat_g: 0, carbs_g: 0, protein_g: 0});

  // Quick foods state
  const [recentFoods, setRecentFoods] = useState<QuickFood[]>([]);
  const [frequentFoods, setFrequentFoods] = useState<QuickFood[]>([]);
  const [quickFoodsLoading, setQuickFoodsLoading] = useState(false);
  const [quickFoodsLoaded, setQuickFoodsLoaded] = useState(false);

  // Macro preview state for meal items
  const [macroPreview, setMacroPreview] = useState<{ meal: string; idx: number } | null>(null);
  const macroTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to show macro preview for 2 seconds
  const handleItemMacroPreview = (meal: MealType, idx: number) => {
    setMacroPreview({ meal, idx });
    if (macroTimeoutRef.current) clearTimeout(macroTimeoutRef.current);
    macroTimeoutRef.current = setTimeout(() => setMacroPreview(null), 2000);
  };

  // Get user and todayDate before SWR
  useEffect(() => {
    const getUser = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        router.replace("/");
        return;
      }
      setUser(userData.user);
      setLoading(false);
    };
    getUser();
  }, [router]);

  const todayDate = new Date().toISOString().slice(0, 10);

  // Meals SWR
  const {
    data: mealRows = [],
    isLoading: mealsLoading,
  } = useSWR(user ? ["meals", user.id, todayDate] : null, () => fetchMeals(user.id, todayDate), {
    fallbackData:
      typeof window !== "undefined"
        ? JSON.parse(localStorage.getItem("meals_cache") || "[]")
        : [],
    onSuccess: (data: any[]) => {
      if (typeof window !== "undefined") {
        localStorage.setItem("meals_cache", JSON.stringify(data));
      }
      console.log("[DEBUG] mealRows fetched from Supabase:", data);
    },
  });
  // Activity SWR
  const {
    data: activityLevel = 1,
    isLoading: activityLoading,
  } = useSWR(user ? ["activity", user.id, todayDate] : null, () => fetchActivity(user.id, todayDate));

  // Meals state by type
  const meals: Meals = { Breakfast: [], Lunch: [], Dinner: [] };
  for (const m of mealRows as any[]) {
    if (meals[m.meal_type as MealType]) meals[m.meal_type as MealType].push({
      name: m.name,
      calories: m.calories,
      date: m.date,
      protein_g: m.protein_g || 0,
      carbs_g: m.carbs_g || 0,
      fat_g: m.fat_g || 0,
    });
  }

  // Load calorie goal from health profile
  const [calorieGoal, setCalorieGoal] = useState<number>(1500);
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const { data: profile } = await supabase
        .from("user_profile")
        .select("maintenance_calories")
        .eq("user_id", user.id)
        .single();
      if (profile && profile.maintenance_calories) {
        setCalorieGoal(Number(profile.maintenance_calories));
      }
    };
    fetchProfile();
  }, [user]);

  // Fetch recent and frequent foods - only when quick add modal is opened
  useEffect(() => {
    const fetchQuickFoods = async () => {
      if (!user || quickFoodsLoaded) return;
      
      setQuickFoodsLoading(true);
      
      try {
        // Get last 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const sevenDaysAgoStr = sevenDaysAgo.toISOString().slice(0, 10);
        
        // Fetch recent foods (last 7 days) - this is fast
        const { data: recentMeals } = await supabase
          .from("meals")
          .select("name, calories, protein_g, carbs_g, fat_g, date")
          .eq("user_id", user.id)
          .gte("date", sevenDaysAgoStr)
          .order("date", { ascending: false });
        
        // Process recent foods
        const recentFoodMap = new Map<string, QuickFood>();
        if (recentMeals) {
          for (const meal of recentMeals) {
            const cleanName = meal.name.replace(/\s*\(\d+g\)$/, ''); // Remove serving size suffix
            if (!recentFoodMap.has(cleanName)) {
              recentFoodMap.set(cleanName, {
                name: cleanName,
                calories: meal.calories,
                protein_g: meal.protein_g || 0,
                carbs_g: meal.carbs_g || 0,
                fat_g: meal.fat_g || 0,
                serving_type: "g",
                serving_size: 100,
                lastAdded: meal.date
              });
            }
          }
        }
        setRecentFoods(Array.from(recentFoodMap.values()).slice(0, 6));
        
        // Fetch frequent foods - limit to last 30 days for performance
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().slice(0, 10);
        
        const { data: recentMealsForFreq } = await supabase
          .from("meals")
          .select("name, calories, protein_g, carbs_g, fat_g")
          .eq("user_id", user.id)
          .gte("date", thirtyDaysAgoStr)
          .limit(500); // Limit to prevent huge queries
        
        // Count frequency
        const foodCount = new Map<string, { food: QuickFood, count: number }>();
        if (recentMealsForFreq) {
          for (const meal of recentMealsForFreq) {
            const cleanName = meal.name.replace(/\s*\(\d+g\)$/, '');
            if (foodCount.has(cleanName)) {
              foodCount.get(cleanName)!.count++;
            } else {
              foodCount.set(cleanName, {
                food: {
                  name: cleanName,
                  calories: meal.calories,
                  protein_g: meal.protein_g || 0,
                  carbs_g: meal.carbs_g || 0,
                  fat_g: meal.fat_g || 0,
                  serving_type: "g",
                  serving_size: 100,
                  frequency: 1
                },
                count: 1
              });
            }
          }
        }
        
        // Sort by frequency and take top 6
        const frequentFoodsList = Array.from(foodCount.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 6)
          .map(item => ({ ...item.food, frequency: item.count }));
        
        setFrequentFoods(frequentFoodsList);
        setQuickFoodsLoaded(true);
      } catch (error) {
        console.error('Error fetching quick foods:', error);
      } finally {
        setQuickFoodsLoading(false);
      }
    };
    
    fetchQuickFoods();
  }, [user, quickFoodsLoaded]);

  // For long-press removal
  const fetchMeals = async (userId: string, todayDate: string) => {
    const { data } = await supabase
      .from("meals")
      .select("meal_type, name, calories, date, protein_g, carbs_g, fat_g")
      .eq("user_id", userId)
      .eq("date", todayDate);
    return data || [];
  };
  const fetchActivity = async (userId: string, todayDate: string) => {
    const { data } = await supabase
      .from("activity")
      .select("activity_level")
      .eq("user_id", userId)
      .eq("date", todayDate)
      .maybeSingle(); // changed from .single() to .maybeSingle()
    return data?.activity_level ?? 0; // default to 0 if no row
  };

  // Add meal (optimistic)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAdd || !itemName || !calories || !user) return;
    // Optimistic update
    mutate(["meals", user.id, todayDate],
      (prev: any[] = []) => [
        ...prev,
        { meal_type: showAdd, name: itemName, calories: Number(calories), date: todayDate },
      ],
      false
    );
    await supabase.from("meals").insert({
      user_id: user.id,
      meal_type: showAdd,
      name: itemName,
      calories: Number(calories),
      date: todayDate,
    });
    mutate(["meals", user.id, todayDate]);
    setShowAdd(null);
    setItemName("");
    setCalories("");
  };

  // Quick add food function
  const handleQuickAdd = async (food: QuickFood) => {
    if (!showAdd || !user) return;
    
    // Optimistic update
    mutate(["meals", user.id, todayDate],
      (prev = []) => [
        ...prev,
        {
          meal_type: showAdd,
          name: food.name,
          calories: food.calories,
          fat_g: food.fat_g,
          carbs_g: food.carbs_g,
          protein_g: food.protein_g,
          date: todayDate,
        },
      ],
      false
    );
    
    await supabase.from("meals").insert({
      user_id: user.id,
      meal_type: showAdd,
      name: food.name,
      calories: food.calories,
      fat_g: food.fat_g,
      carbs_g: food.carbs_g,
      protein_g: food.protein_g,
      date: todayDate,
    });
    
    mutate(["meals", user.id, todayDate]);
    setShowAdd(null);
  };

  // Helper to remove meal item
  const handleRemoveMeal = async (meal: MealType, idx: number) => {
    const entry = meals[meal][idx];
    if (!user) return;
    mutate(["meals", user.id, todayDate],
      (prev: any[] = []) => prev.filter((m: any) => !(m.meal_type === meal && m.name === entry.name && m.calories === entry.calories && m.date === entry.date)),
      false
    );
    await supabase
      .from("meals")
      .delete()
      .eq("user_id", user.id)
      .eq("meal_type", meal)
      .eq("name", entry.name)
      .eq("calories", entry.calories)
      .eq("date", entry.date);
    mutate(["meals", user.id, todayDate]);
  };

  // Update activity (optimistic)
  const handleActivityChange = async (val: number) => {
    if (!user) return;
    mutate(["activity", user.id, todayDate], val, false);
    await supabase.from("activity").upsert({
      user_id: user.id,
      activity_level: val,
      date: todayDate,
    }, { onConflict: "user_id,date" });
    mutate(["activity", user.id, todayDate]);
  };

  // Default quick-add items
  const defaultItems = [
    { name: "FuelOne Whey", calories: 145 },
    { name: "MyProtein Whey", calories: 116 },
    { name: "Egg", calories: 72 },
    { name: "Chicken 300g", calories: 495 },
  ];

  const today = getTodayLabelParts();
  // Calculate total calories (for today only)
  const totalCalories = mealTypes.reduce(
    (sum, meal) =>
      sum +
      meals[meal].reduce(
        (acc, entry) => acc + (entry.date === todayDate ? entry.calories : 0),
        0
      ),
    0
  );
  const burnedCalories = activityLevel * 100;
  const netCalories = Math.max(0, totalCalories - burnedCalories);

  // Update handleAdd to ensure only showAdd is set
  const handleAdd = (meal: MealType) => {
    setShowAdd(meal);
    setSelectedFood(null);
    setFoodQuery("");
    setServingSize(100);
  };

  // Fetch food suggestions as user types
  useEffect(() => {
    if (foodQuery.length < 2) {
      setFoodSuggestions([]);
      return;
    }
    let active = true;
    supabase
      .from("food_calories")
      .select("name,calories,fat_g,carbs_g,protein_g,serving_type,serving_size")
      .ilike("name", `%${foodQuery}%`)
      .limit(10)
      .then(({ data }) => {
        if (active) setFoodSuggestions(data || []);
      });
    return () => { active = false; };
  }, [foodQuery]);

  // When a food is selected, set servingType and servingBase
  useEffect(() => {
    if (!selectedFood) return;
    setServingType(selectedFood.serving_type || "g");
    setServingBase(selectedFood.serving_size || 100);
    setServingSize(1); // default to 1 serving
  }, [selectedFood]);

  // When selectedFood, servingSize, or servingBase changes, scale macros
  useEffect(() => {
    if (!selectedFood) return;
    const factor = (servingSize * servingBase) / 100;
    setScaledMacros({
      calories: Math.round(selectedFood.calories * factor),
      fat_g: +(selectedFood.fat_g * factor).toFixed(1),
      carbs_g: +(selectedFood.carbs_g * factor).toFixed(1),
      protein_g: +(selectedFood.protein_g * factor).toFixed(1),
    });
  }, [selectedFood, servingSize, servingBase]);

  return (
    <div className={`relative min-h-screen w-full ${unicaOne.className}`}>
      {/* Particle background */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" style={{ pointerEvents: 'none' }} />
      {/* Vertical fade overlay */}
      <div className="pointer-events-none absolute inset-0 z-10" style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,1) 90%)'}} />
      {/* Info button */}
      <button
        className="absolute top-4 right-4 z-30 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700 rounded-full p-2 shadow-lg"
        onClick={() => setShowHelper(true)}
        aria-label="Show tracker help"
      >
        <Info className="w-5 h-5 text-yellow-300" />
      </button>
      {/* Main tracker content */}
      <main className="relative  z-20 min-h-screen flex flex-col items-center bg-transparent text-white font-normal p-12">
        <h1 className="text-4xl md:text-6xl font-bold mb-2 md:py-8 flex items-center gap-2">
          {today.month} {today.day}
        </h1>
        <div className="w-full max-w-md space-y-6 mt-6">
          {loading ? (
            <p className="text-white/40 text-sm">Loading...</p>
          ) : (
            mealTypes.map((meal) => (
              <div
                key={meal}
                className="bg-white/5 rounded-xl p-4 mb-2 flex flex-col"
                style={{ marginBottom: '1.2rem' }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xl font-semibold">{meal}</h2>
                  <button
                    className="text-white/80 hover:text-white underline text-sm"
                    onClick={() => handleAdd(meal)}
                  >
                    Add
                  </button>
                </div>
                {meals[meal].length === 0 ? (
                  <p className="text-white/40 text-sm">No items yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    <AnimatePresence initial={false}>
                      {meals[meal].map((entry: MealEntry, idx: number) => (
                        <motion.div
                          key={entry.name + entry.calories + entry.date + idx}
                          className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 flex items-center justify-between text-base select-none hover:bg-white/10 transition cursor-pointer"
                          onClick={() => handleItemMacroPreview(meal, idx)}
                          initial={{ opacity: 1 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0, transition: { duration: 0.3 } }}
                        >
                          <span className="font-semibold text-xs text-white/90 truncate max-w-[60%] text-left">{entry.name}</span>
                          {macroPreview && macroPreview.meal === meal && macroPreview.idx === idx ? (
                            <>
                              <span className="flex flex-col items-end text-xs text-white/80">
                                <span>Protein: <b>{entry.protein_g || 0}g</b></span>
                                <span>Carbs: <b>{entry.carbs_g || 0}g</b></span>
                                <span>Fat: <b>{entry.fat_g || 0}g</b></span>
                              </span>
                              <button
                                className="ml-2 p-1 rounded hover:bg-white/10 text-white/60 hover:text-white transition"
                                onClick={e => {
                                  e.stopPropagation();
                                  handleRemoveMeal(meal, idx);
                                }}
                                aria-label="Delete"
                                type="button"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-white/60 text-xs text-right">{entry.calories} kcal</span>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            ))
          )}
          {/* Pie chart for total macros */}
          {(() => {
            const { protein, carbs, fat } = sumMacros(meals);
            return <MacroPieChart protein={protein} carbs={carbs} fat={fat} />;
          })()}
          {/* Total calorie summary */}
          <div className="flex justify-center items-end mt-8">
            <span className="text-3xl font-bold text-white/90 mr-2">{netCalories}</span>
            <span className="text-lg text-white/50 font-semibold">/ {calorieGoal} kcal</span>
          </div>
          {/* Activity level slider toggle */}
          <div className="w-full flex flex-col items-center mt-2 mb-24">
            <button
              className="mb-1 text-xs text-white/60 hover:text-white/90 px-2 py-1 rounded border border-white/10 bg-white/5 transition"
              onClick={() => setShowSlider(v => !v)}
              type="button"
            >
              {showSlider ? "Hide activity slider" : "activity slider"}
            </button>
            {showSlider && (
              <>
                <label htmlFor="activity-slider" className="mb-1 text-white/70 text-xs">Activity Level: <span className="font-bold text-white">{activityLevel}</span> <span className="text-white/40">({burnedCalories} kcal burned)</span></label>
                <input
                  id="activity-slider"
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={activityLevel}
                  onChange={e => handleActivityChange(Number(e.target.value))}
                  className="w-full max-w-xs h-1 bg-white/20 rounded appearance-none cursor-pointer slider-thin"
                />
                <style jsx>{`
                  input[type='range'].slider-thin {
                    accent-color: #fff;
                    height: 4px;
                  }
                  input[type='range'].slider-thin::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background: #fff;
                    box-shadow: 0 0 2px #0002;
                    cursor: pointer;
                    border: none;
                    margin-top: -4px;
                  }
                  input[type='range'].slider-thin::-moz-range-thumb {
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background: #fff;
                    box-shadow: 0 0 2px #0002;
                    cursor: pointer;
                    border: none;
                  }
                  input[type='range'].slider-thin::-ms-thumb {
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background: #fff;
                    box-shadow: 0 0 2px #0002;
                    cursor: pointer;
                    border: none;
                  }
                  input[type='range'].slider-thin::-webkit-slider-runnable-track {
                    height: 4px;
                    border-radius: 2px;
                    background: #fff2;
                  }
                  input[type='range'].slider-thin::-ms-fill-lower {
                    background: #fff2;
                  }
                  input[type='range'].slider-thin::-ms-fill-upper {
                    background: #fff2;
                  }
                `}</style>
                <div className="flex justify-between w-full max-w-xs mt-0.5 text-[10px] text-white/40">
                  <span>0</span>
                  <span>1</span>
                  <span>2</span>
                  <span>3</span>
                  <span>4</span>
                  <span>5</span>
                </div>
              </>
            )}
          </div>
        </div>
        {showAdd && (
          <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 px-2 sm:px-0">
            <form
              onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                if (!showAdd || !selectedFood || !user) return;
                mutate(["meals", user.id, todayDate],
                  (prev = []) => [
                    ...prev,
                    {
                      meal_type: showAdd,
                      name: selectedFood.name + (servingSize !== 1 ? ` (${servingSize} × ${servingBase}${servingType})` : ""),
                      calories: scaledMacros.calories,
                      fat_g: scaledMacros.fat_g,
                      carbs_g: scaledMacros.carbs_g,
                      protein_g: scaledMacros.protein_g,
                      date: todayDate,
                    },
                  ],
                  false
                );
                await supabase.from("meals").insert({
                  user_id: user.id,
                  meal_type: showAdd,
                  name: selectedFood.name + (servingSize !== 1 ? ` (${servingSize} × ${servingBase}${servingType})` : ""),
                  calories: scaledMacros.calories,
                  fat_g: scaledMacros.fat_g,
                  carbs_g: scaledMacros.carbs_g,
                  protein_g: scaledMacros.protein_g,
                  date: todayDate,
                });
                mutate(["meals", user.id, todayDate]);
                setShowAdd(null);
                setSelectedFood(null);
                setFoodQuery("");
                setServingSize(100);
              }}
              className="bg-black  border border-gray-500/60 rounded-xl md:rounded-2xl px-4 py-4 sm:px-4 sm:py-6 w-full max-w-[340px] sm:max-w-[350px] md:max-w-[400px] flex flex-col gap-3 sm:gap-4 shadow-2xl relative mx-8 md:mx-88"
              style={{ maxWidth: '95vw', width: '100%' }}
            >
              {/* Close button */}
              <button
                type="button"
                className="absolute top-2 right-2 text-white/60 hover:text-white/90 text-xl md:top-3 md:right-3"
                onClick={() => { setShowAdd(null); setSelectedFood(null); setFoodQuery(""); setServingSize(100); }}
                aria-label="Close"
              >
                ✕
              </button>
              {/* Recently Added section - extra compact for mobile */}
              {recentFoods.length > 0 && (
                <div className="mb-1 md:mb-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-white/60">Recently Added</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 md:gap-2">
                    {recentFoods.map((food, idx) => (
                      <button
                        type="button"
                        key={food.name + idx}
                        className="bg-white/10 text-white text-[10px] px-1 py-1 md:px-2 md:py-2 rounded-lg hover:bg-white/20 border border-gray-500/20 transition flex flex-col items-center min-h-[32px] md:min-h-[44px]"
                        style={{ minWidth: '0', fontSize: '11px' }}
                        onClick={() => {
                          setSelectedFood(food);
                          setServingBase(food.serving_size || 100);
                          setServingType(food.serving_type || "g");
                          setServingSize(1);
                        }}
                      >
                        <span className="font-semibold text-white/90 truncate w-full text-center leading-tight">{food.name}</span>
                        <span className="text-white/60 text-[9px] md:text-xs">{food.calories} kcal</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <h3 className="text-sm md:text-lg  font-bold mb-1 md:mb-2 text-white text-center">Add to {showAdd}</h3>
              {/* Food search */}
              <input
                className="border border-gray-500/40 bg-black/30 text-white rounded px-2 py-2 sm:px-3 sm:py-2 placeholder:text-white/40 text-sm sm:text-base w-full mb-2"
                placeholder="Search food (e.g. Egg, Rice)"
                value={foodQuery}
                onChange={e => {
                  setFoodQuery(e.target.value);
                  setSelectedFood(null);
                }}
                autoFocus
                style={{ fontSize: '14px' }}
              />
              {/* Suggestions */}
              {foodSuggestions.length > 0 && !selectedFood && (
                <ul className="bg-black border border-gray-700 rounded max-h-32 sm:max-h-40 overflow-y-auto text-white text-xs sm:text-sm mb-2">
                  {foodSuggestions.map((f, i) => (
                    <li
                      key={f.name}
                      className="px-2 py-2 sm:px-3 hover:bg-white/10 cursor-pointer flex justify-between items-center"
                      onClick={() => setSelectedFood(f)}
                      style={{ fontSize: '13px' }}
                    >
                      <span>{f.name}</span>
                      <span className="text-white/40 ml-2">({f.calories} kcal/100g)</span>
                    </li>
                  ))}
                </ul>
              )}
              {/* Default items as vertical stack, only name and calories */}
              {!selectedFood && foodQuery.length < 2 && (
                <div className="flex flex-col gap-1 sm:gap-2 mt-1">
                  {defaultItems.map((item) => (
                    <button
                      type="button"
                      key={item.name}
                      className="bg-white/10 text-white text-xs px-2 py-2 rounded hover:bg-white/20 border border-gray-500/20 transition flex justify-between items-center"
                      style={{ fontSize: '13px' }}
                      onClick={() => {
                        setFoodQuery(item.name);
                        setSelectedFood({ name: item.name, calories: item.calories, fat_g: 0, carbs_g: 0, protein_g: 0 });
                      }}
                    >
                      <span>{item.name}</span>
                      <span className="text-gray-400">{item.calories} kcal</span>
                    </button>
                  ))}
                </div>
              )}
              {/* Show macros and serving size if food selected */}
              {selectedFood && (
                <div className="space-y-1 sm:space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-white/70 text-xs sm:text-sm">Serving size:</span>
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      value={servingSize}
                      onChange={e => setServingSize(Number(e.target.value))}
                      className="w-16 border border-gray-500/40 bg-black/30 text-white rounded px-2 py-1 text-xs sm:text-sm"
                    />
                    <span className="text-white/60 text-[10px] sm:text-xs">{servingType === "g" ? `${servingBase}g` : servingType === "piece" ? (servingBase > 1 ? `${servingBase} pieces` : "piece") : servingType}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 text-white/80 text-xs sm:text-sm">
                    <div>Calories: <span className="font-bold">{scaledMacros.calories}</span></div>
                    <div>Fat: <span className="font-bold">{scaledMacros.fat_g}g</span></div>
                    <div>Carbs: <span className="font-bold">{scaledMacros.carbs_g}g</span></div>
                    <div>Protein: <span className="font-bold">{scaledMacros.protein_g}g</span></div>
                  </div>
                  <button
                    type="submit"
                    className="mt-2 bg-black border border-white text-white rounded px-4 py-2 font-semibold text-xs sm:text-sm"
                  >
                    Add to Log
                  </button>
                </div>
              )}
              <button
                type="button"
                className="text-white/60 hover:text-white/90 text-xs mt-2"
                onClick={() => { setShowAdd(null); setSelectedFood(null); setFoodQuery(""); setServingSize(100); }}
              >
                Cancel
              </button>
            </form>
          </div>
        )}

      </main>
      {/* Helper Modal */}
      <Dialog open={showHelper} onClose={() => setShowHelper(false)} className="fixed z-50 inset-0 flex items-center justify-center">
        <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
        <div className="relative bg-zinc-900 rounded-xl p-6 max-w-xs w-full border border-gray-700 flex flex-col items-center">
          <h3 className="text-lg font-bold mb-2 text-yellow-200 flex items-center gap-2"><Info className="w-5 h-5 text-yellow-300" /> Tracker Help</h3>
          <ul className="text-white/80 text-sm space-y-2 mb-4 list-disc list-inside text-left">
            <li>Tap <b>Add</b> to log a meal for any meal type.</li>
            <li>Use the <b>+</b> button for quick add from recent/frequent foods.</li>
            <li>Swipe an item to the right to remove it.</li>
            <li>Use the <b>activity slider</b> to adjust your daily burn.</li>
            <li>Your daily calories and net calories update automatically.</li>
            <li>All data is saved to your account and synced across devices.</li>
          </ul>
          <button
            className="mt-2 px-4 py-1 rounded bg-yellow-300 text-black font-semibold text-xs hover:bg-yellow-400 transition-colors"
            onClick={() => setShowHelper(false)}
          >
            Got it
          </button>
        </div>
      </Dialog>
    </div>
  );
} 