"use client";

import * as React from "react";
import { Download, Trash2, Clock3 } from "lucide-react";
import { useTimesheet } from "@/lib/store";
import { formatHours, longDate, prettyDate, rowHours } from "@/lib/utils";
import type { Timesheet } from "@/lib/types";
import { Button } from "@/components/ui/button";

function toCSV(sheet: Timesheet): string {
  const head = ["Day", "Date", "Start", "Finish", "Break (min)", "Hours"];
  const rows = sheet.entries.map((e) => [
    e.day,
    e.date,
    e.start || "",
    e.finish || "",
    String(e.breakMins),
    String(rowHours(e)),
  ]);
  rows.push(["", "", "", "", "Total", String(sheet.totalHours)]);
  return [head, ...rows]
    .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

function downloadCSV(sheet: Timesheet) {
  const blob = new Blob([toCSV(sheet)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `timesheet-${sheet.weekStart}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function HistoryList() {
  const saved = useTimesheet((s) => s.saved);
  const loaded = useTimesheet((s) => s.loaded);
  const refreshSaved = useTimesheet((s) => s.refreshSaved);
  const removeSaved = useTimesheet((s) => s.removeSaved);

  React.useEffect(() => {
    refreshSaved();
  }, [refreshSaved]);

  if (loaded && saved.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-12 text-center">
        <Clock3 className="h-6 w-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          No saved weeks yet. Log some hours and hit Save week.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {saved.map((sheet) => (
        <div
          key={sheet.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 animate-fade-up"
        >
          <div className="min-w-0">
            <div className="truncate font-medium">{sheet.name}</div>
            <div className="text-sm text-muted-foreground">
              Week of {longDate(sheet.weekStart)}
              <span className="px-1.5 text-muted-foreground/50">·</span>
              {prettyDate(sheet.weekStart)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="tnum font-display text-lg font-semibold text-primary">
              {formatHours(sheet.totalHours)}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Export CSV"
              onClick={() => downloadCSV(sheet)}
            >
              <Download />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete"
              onClick={() => removeSaved(sheet.id)}
            >
              <Trash2 className="text-destructive" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
