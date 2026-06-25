"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTimesheet } from "@/lib/store";
import { formatHours, rowHours } from "@/lib/utils";

type Datum = { day: string; hours: number; weekend: boolean };

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: Datum }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-sm shadow-md">
      <div className="font-medium">{d.day}</div>
      <div className="tnum text-primary">{formatHours(d.hours)}</div>
    </div>
  );
}

export function WeeklyChart() {
  const entries = useTimesheet((s) => s.draft.entries);

  const data: Datum[] = entries.map((e) => ({
    day: e.day,
    hours: rowHours(e),
    weekend: e.day === "Sat" || e.day === "Sun",
  }));

  const hasData = data.some((d) => d.hours > 0);

  if (!hasData) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        Enter start and finish times to see your week take shape.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full rounded-xl border border-border bg-card p-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={36}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
            content={<ChartTooltip />}
          />
          <Bar dataKey="hours" radius={[4, 4, 0, 0]} maxBarSize={48}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={
                  d.weekend
                    ? "hsl(var(--muted-foreground))"
                    : "hsl(var(--primary))"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
