"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import CountdownTimer from "../../../components/TimerSub/countdown-timer"
import PresetButtons from "../../../components/TimerSub/preset-buttons"
import CustomTimeInput from "../../../components/TimerSub/custom-time-input"
import { cn } from "@/lib/utils"
import { Unica_One } from "next/font/google"
import { ChevronDown, ChevronUp } from "lucide-react"
import { supabase } from "../../lib/supabaseClient";

const unicaOne = Unica_One({
  subsets: ["latin"],
  weight: ["400"],
});

// Define prop types for child components (assuming TypeScript)
interface TimerProps {
  initialMinutes: number
  initialSeconds: number
  isActive: boolean
  onComplete: () => void
  resetKey?: number // Added for reset handling
}

interface PresetButtonsProps {
  onSelectPreset: (mins: number, secs: number) => void
  disabled: boolean
}

interface CustomTimeInputProps {
  onSetCustomTime: (mins: number, secs: number) => void
  disabled: boolean
}

export default function Timer() {
  const [initialMinutes, setInitialMinutes] = useState(0)
  const [initialSeconds, setInitialSeconds] = useState(0)
  const [isActive, setIsActive] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [hasPlayedSound, setHasPlayedSound] = useState(false)
  const [resetKey, setResetKey] = useState(0) // Added to force CountdownTimer reset
  const [showCustomTime, setShowCustomTime] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [sessionEndTime, setSessionEndTime] = useState<number | null>(null);
  const [totalRestMs, setTotalRestMs] = useState(0);
  const [currentRestStart, setCurrentRestStart] = useState<number | null>(null);
  const [showSessionSummary, setShowSessionSummary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Add state for confirmation dialogs
  const [showStartConfirm, setShowStartConfirm] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [tooShort, setTooShort] = useState(false);

  // Create audio element for timer completion sound
  const playCompletionSound = useCallback(() => {
    if (!hasPlayedSound) {
      // Create a simple beep sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
      
      setHasPlayedSound(true);
    }
  }, [hasPlayedSound]);

  const handleSelectPreset = useCallback((mins: number, secs: number) => {
    setInitialMinutes(mins)
    setInitialSeconds(secs)
    setIsActive(true)
    setIsCompleted(false)
    setHasPlayedSound(false)
    setResetKey((prev) => prev + 1) // Update resetKey to force CountdownTimer reset
  }, [])

  const handleSetCustomTime = useCallback((mins: number, secs: number) => {
    setInitialMinutes(mins)
    setInitialSeconds(secs)
    setIsActive(true)
    setIsCompleted(false)
    setHasPlayedSound(false)
    setResetKey((prev) => prev + 1) // Update resetKey
  }, [])

  // Start session
  const handleStartSession = () => setShowStartConfirm(true);
  const confirmStartSession = () => {
    setSessionStarted(true);
    setSessionStartTime(Date.now());
    setSessionEndTime(null);
    setTotalRestMs(0);
    setShowSessionSummary(false);
    setShowStartConfirm(false);
  };

  // End session
  const handleEndSession = () => setShowEndConfirm(true);
  const confirmEndSession = () => {
    setSessionEndTime(Date.now());
    setShowSessionSummary(true);
    setShowEndConfirm(false);
  };

  // Confirm and save session
  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      setUserEmail(userData?.user?.email || null);
    })();
  }, []);

  const handleConfirmSession = async () => {
    setSaving(true);
    setSaveError(null);
    // Before calculating sessionDurationSec and saving, include any ongoing rest period
    let totalRest = totalRestMs;
    if (currentRestStart) {
      totalRest += Date.now() - currentRestStart;
    }
    const sessionDurationSec = Math.round(((sessionEndTime ? sessionEndTime : Date.now()) - sessionStartTime!) / 1000);
    const isAdmin = userEmail === 'spexod@gmail.com';
    if (!isAdmin && sessionDurationSec < 1800) {
      setTooShort(true);
      setSaving(false);
      return;
    }
    // Update workouts table for today
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      setSaveError("Not logged in");
      setSaving(false);
      return;
    }
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const todayDay = weekdays[new Date().getDay()];
    // Find today's workout row for the user (pick the first if multiple)
    const { data: workouts, error: fetchError } = await supabase
      .from("workouts")
      .select("id")
      .eq("user_id", userData.user.id)
      .eq("day", todayDay)
      .limit(1);

    if (!workouts || workouts.length === 0) {
      setSaveError("No workout found for today. Please log a workout first.");
      setSaving(false);
      return;
    }
    const workout = workouts[0];
    // Update the row with session_time and rest_time
    const { error } = await supabase
      .from("workouts")
      .update({
        rest_time: Math.round(totalRest / 1000),
        session_time: sessionDurationSec,
      })
      .eq("id", workout.id);
    if (error) setSaveError("Failed to save session");
    setSaving(false);
    if (!error) {
      setSessionStarted(false);
      setSessionStartTime(null);
      setSessionEndTime(null);
      setTotalRestMs(0);
      setShowSessionSummary(false);
      setShowSuccess(true);
    }
  };

  // Timer logic: use wall clock for accuracy
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [timerDuration, setTimerDuration] = useState(0); // ms
  const [timerRemaining, setTimerRemaining] = useState(0); // ms
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Start rest timer
  const startRestTimer = (mins: number, secs: number) => {
    const duration = (mins * 60 + secs) * 1000;
    setTimerDuration(duration);
    setTimerRemaining(duration);
    setTimerStart(Date.now());
    setTimerActive(true);
    setCurrentRestStart(Date.now());
  };

  // Timer tick
  useEffect(() => {
    if (!timerActive || timerStart === null) return;
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - timerStart;
      const remaining = timerDuration - elapsed;
      setTimerRemaining(remaining > 0 ? remaining : 0);
      if (remaining <= 0) {
        setTimerActive(false);
        setTimerStart(null);
        setTimerDuration(0);
        setTimerRemaining(0);
        // Add to total rest time
        if (currentRestStart) {
          setTotalRestMs((prev) => prev + (Date.now() - currentRestStart));
          setCurrentRestStart(null);
        }
      }
    }, 200);
    return () => clearInterval(timerRef.current!);
  }, [timerActive, timerStart, timerDuration, currentRestStart]);

  // Manual stop/reset rest timer
  const handleReset = useCallback(() => {
    setTimerActive(false);
    setTimerStart(null);
    setTimerDuration(0);
    setTimerRemaining(0);
    setIsActive(false);
    setInitialMinutes(0);
    setInitialSeconds(0);
    setIsCompleted(false);
    setHasPlayedSound(false);
    setResetKey((prev) => prev + 1);
    if (currentRestStart) {
      setTotalRestMs((prev) => prev + (Date.now() - currentRestStart));
      setCurrentRestStart(null);
    }
  }, [currentRestStart]);

  const handleComplete = useCallback(() => {
    setIsActive(false)
    setIsCompleted(true)
    playCompletionSound();
  }, [playCompletionSound])

  // Only disable controls when timer is running (active and not completed)
  const isControlsDisabled = isActive && !isCompleted

  // Set sessionStartTime and timerStart in useEffect when session/timer starts
  useEffect(() => {
    if (sessionStarted && sessionStartTime === null) {
      setSessionStartTime(Date.now());
    }
  }, [sessionStarted, sessionStartTime]);

  useEffect(() => {
    if (timerActive && timerStart === null) {
      setTimerStart(Date.now());
    }
  }, [timerActive, timerStart]);

  // Set sessionEndTime in useEffect when session ends
  useEffect(() => {
    if (showSessionSummary && sessionEndTime === null) {
      setSessionEndTime(Date.now());
    }
  }, [showSessionSummary, sessionEndTime]);

  return (
    <main className={`min-h-screen pb-16 md:pb-32 bg-black flex flex-col w-screen relative ${unicaOne.className}`}>
      {/* Header */}
      <div className="text-center pt-8 pb-4 px-4">
        <h1 className="text-2xl sm:text-3xl text-white mb-1">Rest Timer</h1>
        <p className="text-gray-400 text-sm sm:text-base">
          Quick start your rest between sets
        </p>
      </div>

      {/* Timer Display - Always Visible */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        {/* Session Start/End Buttons */}
        {!sessionStarted && (
          <>
            <button
              onClick={handleStartSession}
              className="bg-black border border-white text-white font-medium py-3 px-8 rounded-xl transition-all duration-200 mb-8 focus:ring-4 focus:ring-white/30 outline-none"
            >
              Start Session
            </button>
            {showStartConfirm && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
                <div className="bg-black border border-white rounded-xl p-6 text-center">
                  <div className="text-white mb-4">Start a new session?</div>
                  <button onClick={confirmStartSession} className="bg-black border border-white text-white rounded px-4 py-2 mr-2">Yes</button>
                  <button onClick={() => setShowStartConfirm(false)} className="bg-black border border-white text-white rounded px-4 py-2">No</button>
                </div>
              </div>
            )}
          </>
        )}
        {sessionStarted && (
          <>
            <button
              onClick={handleEndSession}
              className="bg-black border border-white text-white font-medium py-3 px-8 rounded-xl transition-all duration-200 mb-8 focus:ring-4 focus:ring-white/30 outline-none"
            >
              End Session
            </button>
            {showEndConfirm && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
                <div className="bg-black border border-white rounded-xl p-6 text-center">
                  <div className="text-white mb-4">End this session?</div>
                  <button onClick={confirmEndSession} className="bg-black border border-white text-white rounded px-4 py-2 mr-2">Yes</button>
                  <button onClick={() => setShowEndConfirm(false)} className="bg-black border border-white text-white rounded px-4 py-2">No</button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Timer */}
        <div className="mb-8">
          <CountdownTimer
            key={resetKey} // Force re-render on reset
            initialMinutes={initialMinutes}
            initialSeconds={initialSeconds}
            isActive={isActive}
            onComplete={handleComplete}
          />

          {isCompleted && (
            <div className="text-center mt-6">
              <div className="text-blue-200 text-xl sm:text-2xl animate-pulse mb-2">
                Done
              </div>
              <div className="text-gray-400 text-sm">
                Ready for your next set
              </div>
            </div>
          )}

          {/* Timer Status Feedback */}
          {isActive && !isCompleted && (
            <div className="text-center mt-4">
              <div className="text-gray-400 text-sm animate-pulse">
                go 
              </div>
            </div>
          )}
          {!isActive && !isCompleted && (initialMinutes > 0 || initialSeconds > 0) && (
            <div className="text-center mt-4">
              <div className="text-gray-400 text-sm">
                Timer Paused
              </div>
            </div>
          )}
        </div>

        {/* Reset Button - Show only when timer has been started or is active/completed */}
        {(initialMinutes > 0 || initialSeconds > 0 || isActive || isCompleted) && (
          <button
            onClick={handleReset}
            className="bg-gray-800 hover:bg-gray-700 text-white font-medium py-3 px-8 rounded-xl border border-gray-600 transition-all duration-200 transform hover:scale-105 active:scale-95 mb-8 focus:ring-4 focus:ring-gray-500/30 outline-none"
          >
            Reset
          </button>
        )}
      </div>

      {/* Controls Section */}
      <div className="backdrop-blur-sm border-t border-gray-800 px-4 py-6 space-y-4">
        {/* Quick Start Presets */}
        <div className="text-center">
          <h2 className="text-lg text-white mb-4">Quick Start</h2>
          <PresetButtons onSelectPreset={handleSelectPreset} disabled={isControlsDisabled} />
        </div>

        {/* Custom Time Toggle */}
        <div className="text-center">
          <button
            onClick={() => setShowCustomTime(!showCustomTime)}
            className="flex items-center justify-center gap-2 mx-auto text-white/80 hover:text-white transition-colors text-sm mb-2"
            disabled={isControlsDisabled}
          >
            Custom Time
            {showCustomTime ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          
          {showCustomTime && (
            <div className="mt-2 mb-4 flex justify-center">
              <CustomTimeInput onSetCustomTime={handleSetCustomTime} disabled={isControlsDisabled} />
            </div>
          )}
        </div>
      </div>

      {/* Session Summary */}
      {showSessionSummary && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/70 px-2 py-4">
          <div className="bg-black border border-white rounded-xl p-6 sm:p-8 max-w-sm w-full text-center mx-auto relative">
            <button
              onClick={() => setShowSessionSummary(false)}
              className="absolute top-2 right-2 text-white text-xl font-bold bg-black/70 rounded-full w-8 h-8 flex items-center justify-center border border-white"
              aria-label="Close"
            >
              ×
            </button>
            <h2 className="text-2xl font-bold text-white mb-4">Session Summary</h2>
            <div className="mb-2">
              <span className="text-white/70">Session Time:</span><br />
              <span className="text-white text-lg font-semibold">{sessionStartTime ? new Date(sessionStartTime).toLocaleTimeString() : 'N/A'} - {sessionEndTime ? new Date(sessionEndTime).toLocaleTimeString() : 'N/A'}</span>
            </div>
            <div className="mb-2">
              <span className="text-white/70">Total Rest Time:</span><br />
              <span className="text-white text-lg font-semibold">{Math.round(totalRestMs / 1000)} seconds</span>
            </div>
            <div className="mb-4">
              <span className="text-white/70">Active Time:</span><br />
              <span className="text-white text-lg font-semibold">{Math.round((sessionEndTime ? sessionEndTime : Date.now()) - sessionStartTime!) / 1000} seconds</span>
            </div>
            <button
              onClick={handleConfirmSession}
              className="bg-black border border-white text-white rounded px-6 py-2 font-semibold mb-2"
              disabled={saving}
            >
              {saving ? "Saving..." : "Confirm and Save Session"}
            </button>
            {saveError && (
              <div className="text-red-400 text-sm mt-2">{saveError}</div>
            )}
            {tooShort && (
              <div className="text-red-400 text-sm mt-2">Session must be at least 30 minutes to be saved.</div>
            )}
            {showSuccess && (
              <div className="text-green-400 text-sm mt-2">Session saved to workouts!</div>
            )}
          </div>
        </div>
      )}
    </main>
  )
}