"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, ReferenceLine } from "recharts";
import useSWR from "swr";
import { supabase } from "../src/lib/supabaseClient";
import { useEffect, useState } from "react";

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

async function fetchCalories(userId: string) {
  // Get last 11 days
  const days = Array.from({ length: 11 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (10 - i));
    return d.toISOString().slice(0, 10);
  });
  // Fetch all meals for last 11 days
  const { data } = await supabase
    .from("meals")
    .select("date, calories")
    .eq("user_id", userId)
    .in("date", days);
  // Sum calories per day
  const dayMap: Record<string, number> = {};
  for (const day of days) dayMap[day] = 0;
  if (data) {
    for (const row of data) {
      if (row.date && typeof row.calories === "number") {
        dayMap[row.date] += row.calories;
      }
    }
    }
  // Fetch maintenance from user_profile
  const { data: profile } = await supabase
    .from("user_profile")
    .select("maintenance_calories")
    .eq("user_id", userId)
    .single();
  const maintenance = profile?.maintenance_calories || 2000;
  return days.map(date => ({ date, value: dayMap[date], maintenance }));
}

export function StatsChart({ userId }: { userId: string }) {
  const { data = [], isLoading } = useSWR(userId ? ["calories", userId] : null, () => fetchCalories(userId));
  if (isLoading) return <div className="h-[160px] w-full flex items-center justify-center text-white/60">Loading...</div>;
  return (
    <div className="h-[160px] w-full">
      <ResponsiveContainer width="100%" height="90%">
        <LineChart
          data={data}
          margin={{ left: 0, right: 0, top: 10, bottom: 0 }}
        >
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fontSize: 7 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            labelFormatter={formatDate}
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="rounded-lg border bg-background p-2 shadow-sm">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col">
                        <span className="text-[0.70rem] uppercase text-muted-foreground">Calorie</span>
                        <span className="font-bold text-muted-foreground">{payload[0].value}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[0.70rem] uppercase text-muted-foreground">Date</span>
                        <span className="font-bold">{formatDate(label as string)}</span>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Line type="monotone" dataKey="value" stroke="#D67835" strokeWidth={2} dot={false} />
          {data.map((d, i) => (
            <ReferenceLine key={i} y={d.maintenance} stroke="#646464" strokeDasharray="2 7" ifOverflow="extendDomain" />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}