"use client"

interface PresetButtonsProps {
  onSelectPreset: (minutes: number, seconds: number) => void
  disabled: boolean
}

const presets = [
  { label: "60s", minutes: 1, seconds: 0 },
  { label: "90s", minutes: 1, seconds: 30 },
  { label: "2min", minutes: 2, seconds: 0 },
  { label: "3min", minutes: 3, seconds: 0 },
  { label: "5min", minutes: 5, seconds: 0 },
]

export default function PresetButtons({ onSelectPreset, disabled }: PresetButtonsProps) {
  return (
    <div className="flex flex-wrap justify-center gap-4 w-full ">
      {presets.map((preset) => (
        <button
          key={preset.label}
          onClick={() => onSelectPreset(preset.minutes, preset.seconds)}
          disabled={disabled}
          className="
            w-16 h-16 sm:w-20 sm:h-20
           background-color: transparent; hover:bg-gray-700 active:bg-white-100
            border border-gray-600 hover:border-gray-500
            text-white font-twk-everett font-normal text-sm sm:text-base
            rounded-full
            shadow-lg hover:shadow-xl
            transform hover:scale-105 active:scale-95
            transition-all duration-200
            disabled:opacity-50 disabled:transform-none
            flex items-center justify-center
            outline-none focus:ring-2 focus:ring-white/30
          "
        >
          {preset.label}
        </button>
      ))}
    </div>
  )
}
