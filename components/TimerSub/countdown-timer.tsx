"use client"

import { useEffect, useState } from "react"
import DigitReel from "./digit-reel"

interface CountdownTimerProps {
  initialMinutes: number
  initialSeconds: number
  isActive: boolean
  onComplete: () => void
}

export default function CountdownTimer({ initialMinutes, initialSeconds, isActive, onComplete }: CountdownTimerProps) {
  const [time, setTime] = useState(initialMinutes * 60 + initialSeconds)
  const [completed, setCompleted] = useState(false)

  // Reset timer when initial time changes or timer is re-activated
  useEffect(() => {
    setTime(initialMinutes * 60 + initialSeconds)
    setCompleted(false)
  }, [initialMinutes, initialSeconds, isActive])

  // Timer interval: only decrement time
  useEffect(() => {
    if (!isActive || completed || time <= 0) return;
    const interval = setInterval(() => {
      setTime((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, completed, time]);

  // Completion effect: handle timer end and callback
  useEffect(() => {
    if (isActive && !completed && time <= 0) {
      setCompleted(true);
      onComplete();
    }
  }, [isActive, completed, time, onComplete]);

  const minutes = Math.floor(time / 60)
  const seconds = time % 60
  const formattedMinutes = minutes.toString().padStart(2, "0")
  const formattedSeconds = seconds.toString().padStart(2, "0")

  return (
    <div className="flex items-center justify-center font-twk-everett">
      <div className="flex items-center">
        <div className="-mr-2">
          <DigitReel value={formattedMinutes[0]} />
        </div>
        <div className="-mx-2">
          <DigitReel value={formattedMinutes[1]} />
        </div>
        <div className="text-white text-7xl mx-1 font-twk-everett font-normal">:</div>
        <div className="-mx-2">
          <DigitReel value={formattedSeconds[0]} />
        </div>
        <div className="-ml-2">
          <DigitReel value={formattedSeconds[1]} />
        </div>
      </div>
    </div>
  )
}
