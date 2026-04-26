'use client';
import { useRequireHealthProfile } from "../../lib/useRequireHealthProfile";
export default function ProgressPage() {
  useRequireHealthProfile();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#f8fafc] to-[#e0e7ef] dark:from-[#0a0a0a] dark:to-[#23272f]">
      <h1 className="text-4xl font-bold mb-4 text-[#2563eb]">Progress</h1>
      <p className="text-lg text-gray-700 dark:text-gray-300">Visualize your progress and achievements here.</p>
    </main>
  );
} 