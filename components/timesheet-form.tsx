"use client";

import * as React from "react";
import { Check, RotateCcw, Save } from "lucide-react";
import { useTimesheet } from "@/lib/store";
import {
  BREAK_OPTIONS,
  cn,
  formatHours,
  prettyDate,
  rowHours,
  totalHours,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function TimesheetForm() {
  const draft = useTimesheet((s) => s.draft);
  const setName = useTimesheet((s) => s.setName);
  const setWeekStart = useTimesheet((s) => s.setWeekStart);
  const updateEntry = useTimesheet((s) => s.updateEntry);
  const resetDraft = useTimesheet((s) => s.resetDraft);
  const commitDraft = useTimesheet((s) => s.commitDraft);

  const [saved, setSaved] = React.useState(false);
  const total = totalHours(draft.entries);

  async function handleSave() {
    const sheet = await commitDraft();
    if (sheet) {
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Employee / project</Label>
          <Input
            id="name"
            placeholder="e.g. Jane Doe — Acme retainer"
            value={draft.name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="week">Week starting</Label>
          <Input
            id="week"
            type="date"
            value={draft.weekStart}
            onChange={(e) => setWeekStart(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Day</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>Finish</TableHead>
              <TableHead>Break</TableHead>
              <TableHead className="text-right">Hours</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {draft.entries.map((entry, i) => {
              const hours = rowHours(entry);
              const isWeekend = entry.day === "Sat" || entry.day === "Sun";
              return (
                <TableRow key={entry.day}>
                  <TableCell
                    className={cn(
                      "font-medium",
                      isWeekend && "text-muted-foreground"
                    )}
                  >
                    {entry.day}
                  </TableCell>
                  <TableCell className="tnum text-muted-foreground">
                    {prettyDate(entry.date)}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="time"
                      aria-label={`${entry.day} start time`}
                      className="h-9 w-[7.5rem] tnum"
                      value={entry.start}
                      onChange={(e) =>
                        updateEntry(i, { start: e.target.value })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="time"
                      aria-label={`${entry.day} finish time`}
                      className="h-9 w-[7.5rem] tnum"
                      value={entry.finish}
                      onChange={(e) =>
                        updateEntry(i, { finish: e.target.value })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={String(entry.breakMins)}
                      onValueChange={(v) =>
                        updateEntry(i, { breakMins: Number(v) })
                      }
                    >
                      <SelectTrigger className="h-9 w-[5.5rem]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BREAK_OPTIONS.map((m) => (
                          <SelectItem key={m} value={String(m)}>
                            {m === 0 ? "None" : `${m}m`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="tnum text-right font-medium">
                    {hours > 0 ? (
                      formatHours(hours)
                    ) : (
                      <span className="text-muted-foreground/50">—</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Button
            onClick={handleSave}
            disabled={total <= 0}
            className="min-w-[9rem]"
          >
            {saved ? (
              <>
                <Check /> Saved
              </>
            ) : (
              <>
                <Save /> Save week
              </>
            )}
          </Button>
          <Button variant="outline" onClick={resetDraft}>
            <RotateCcw /> Clear
          </Button>
        </div>

        <div className="flex items-baseline justify-end gap-3 rounded-lg border border-border bg-card px-4 py-3">
          <span className="text-sm uppercase tracking-wider text-muted-foreground">
            Total this week
          </span>
          <span className="tnum font-display text-2xl font-semibold text-primary">
            {formatHours(total)}
          </span>
        </div>
      </div>
    </div>
  );
}
