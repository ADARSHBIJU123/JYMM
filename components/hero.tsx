"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Unica_One, Indie_Flower } from "next/font/google"
import { AnimatePresence } from "framer-motion";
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

const unicaOne = Unica_One({
  subsets: ["latin"],
  weight: ["400"],
})

const indieFlower = Indie_Flower({ subsets: ["latin"], weight: ["400"] });

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles: Particle[] = []
    const particleCount = 100

    class Particle {
      x: number
      y: number
      size: number
      speedX: number
      speedY: number

      constructor() {
        this.x = Math.random() * canvas.width
        this.y = Math.random() * canvas.height
        this.size = Math.random() * 2 + 0.1
        this.speedX = Math.random() * 2 - 1
        this.speedY = Math.random() * 2 - 1
      }

      update() {
        this.x += this.speedX
        this.y += this.speedY

        if (this.x > canvas.width) this.x = 0
        if (this.x < 0) this.x = canvas.width
        if (this.y > canvas.height) this.y = 0
        if (this.y < 0) this.y = canvas.height
      }

      draw() {
        if (!ctx) return
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle())
    }

    function animate() {
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (const particle of particles) {
        particle.update()
        particle.draw()
      }

      requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      if (!canvasRef.current) return
      canvasRef.current.width = window.innerWidth
      canvasRef.current.height = window.innerHeight
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  // Quote animation state
  const [quoteIdx, setQuoteIdx] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIdx(idx => (idx + 1) % MOTIVATION_QUOTES.length);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`relative h-screen w-full overflow-hidden ${unicaOne.className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full bg-black" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
        <motion.h1
          className="mb-6 text-7xl md:text-9xl font-bold tracking-tighter sm:text-7xl lg:text-8xl "
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          jim
        </motion.h1>
        <motion.p
          className="max-w-[600px] text-sm md:text-md text-gray-400 sm:text-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
         Your will, Our way
        </motion.p>
      </div>
      {/* Absolutely centered animated motivational quote between title and dashboard */}
      <div className={`absolute left-0 right-0 flex pt-58 justify-center items-center pointer-events-none select-none`} style={{top: '55%', transform: 'translateY(-50%)', zIndex: 20}}>
        <div className="bg-black/70 rounded-xl shadow-lg px-16 py-3 md:px-8 md:py-4 max-w-xs md:max-w-md w-[90vw] md:w-auto flex flex-col items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={quoteIdx}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 1.2, ease: 'easeInOut' }}
              className={`text-gray-300 text-center text-[10px] md:text-xs font-normal italic ${indieFlower.className}`}
              style={{ minHeight: 14 }}
            >
              {(() => {
                const [quote, authorRaw] = MOTIVATION_QUOTES[quoteIdx].split('–');
                const author = authorRaw ? authorRaw.trim() : '';
                return (
                  <>
                    <span>&ldquo;{quote.trim()}&rdquo;</span>
                    {author && (
                      <div className="text-[9px] md:text-[11px] text-gray-400 font-normal not-italic mt-1 pr-2 text-right" style={{fontFamily: 'inherit'}}>
                        &mdash; {author}
                      </div>
                    )}
                  </>
                );
              })()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
