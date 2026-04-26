"use client";
import { MenuBar2 } from "../../../components/menuBar2";
import { Unica_One } from "next/font/google";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useRequireHealthProfile } from "../../lib/useRequireHealthProfile";

const unicaOne = Unica_One({
  subsets: ["latin"],
  weight: ["400"],
});

export default function WorkoutsLayout({ children }: { children: React.ReactNode }) {
  useRequireHealthProfile();
  const router = useRouter();
  return (
    <div className={`min-h-screen flex flex-col bg-black text-white ${unicaOne.className} relative`}>
      <button
        aria-label="Go home"
        className="absolute top-4 left-4 p-2 rounded-full hover:bg-white/10 transition z-50"
        onClick={() => router.push("/")}
      >
        <ChevronLeft className="w-7 h-7 text-gray-400 " />
      </button>
      <main className="flex-1 flex flex-col items-center justify-center px-2">
        {children}
      </main>
      <div className="fixed bottom-0 left-0 w-full z-50 flex justify-center pb-4">
        <MenuBar2 />
      </div>
    </div>
  );
} 