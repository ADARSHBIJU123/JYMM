"use client"

import { useState } from "react"

interface CustomTimeInputProps {
  onSetCustomTime: (minutes: number, seconds: number) => void
  disabled: boolean
}

export default function CustomTimeInput({ onSetCustomTime, disabled }: CustomTimeInputProps) {
  const [minutes, setMinutes] = useState("")
  const [seconds, setSeconds] = useState("")

  const handleSetCustomTime = () => {
    const mins = Math.max(0, Math.min(59, Number.parseInt(minutes) || 0))
    const secs = Math.max(0, Math.min(59, Number.parseInt(seconds) || 0))

    if (mins > 0 || secs > 0) {
      onSetCustomTime(mins, secs)
      setMinutes("")
      setSeconds("")
    }
  }

  return (
    <div className="w-full max-w-xs">
      <div className="bg-white/5 border border-gray-500/40 rounded-xl p-3">
        <div className="flex items-center gap-2 justify-center mb-3">
          <div className="flex items-center gap-1">
            <input
              type="number"
              placeholder="0"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              disabled={disabled}
              className="w-12 h-8 text-center bg-black/30 border border-gray-500/40 text-white rounded text-sm focus:ring-2 focus:ring-white/20 focus:border-transparent outline-none"
              min="0"
              max="59"
            />
            <span className="text-white/60 text-xs">min</span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              placeholder="0"
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              disabled={disabled}
              className="w-12 h-8 text-center bg-black/30 border border-gray-500/40 text-white rounded text-sm focus:ring-2 focus:ring-white/20 focus:border-transparent outline-none"
              min="0"
              max="59"
            />
            <span className="text-white/60 text-xs">sec</span>
          </div>
        </div>
        <button
          onClick={handleSetCustomTime}
          disabled={disabled || (!minutes && !seconds)}
          className="w-full bg-white/10 text-white font-medium py-2 rounded border border-gray-500/40 hover:bg-white/20 transition-all duration-200 disabled:opacity-50 disabled:transform-none focus:ring-2 focus:ring-white/20 outline-none text-sm"
        >
          Start Timer
        </button>
      </div>
    </div>
  )
}
