"use client";
import { MenuBar2 } from "../../../components/menuBar2";
import { Unica_One } from "next/font/google";
import { useRequireHealthProfile } from "../../lib/useRequireHealthProfile";

const unicaOne = Unica_One({ subsets: ["latin"], weight: ["400"] });

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  useRequireHealthProfile();
  return (
    <div className={`min-h-screen flex flex-col bg-black text-white ${unicaOne.className} relative`}>
      <main className="flex-1 flex flex-col items-center justify-center px-2">
        {children}
      </main>
      <div className="fixed bottom-0 left-0 w-full z-50 flex justify-center pb-4">
        <MenuBar2 />
      </div>
    </div>
  );
} 