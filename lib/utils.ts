import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DayEntry } from "./types";

/** shadcn class merge helper. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Parse "HH:mm" into minutes since midnight, or null if blank/invalid. */
function toMinutes(value: string): number | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Hours worked for a single row.
 * Subtracts the break. Supports overnight shifts (finish before start
 * is treated as crossing midnight). Returns 0 when inputs are incomplete.
 */
export function rowHours(entry: DayEntry): number {
  const start = toMinutes(entry.start);
  const finish = toMinutes(entry.finish);
  if (start === null || finish === null) return 0;
  let span = finish - start;
  if (span < 0) span += 24 * 60; // overnight
  span -= entry.breakMins;
  if (span <= 0) return 0;
  return Math.round((span / 60) * 100) / 100;
}

/** Sum of all row hours. */
export function totalHours(entries: DayEntry[]): number {
  const sum = entries.reduce((acc, e) => acc + rowHours(e), 0);
  return Math.round(sum * 100) / 100;
}

/** Format a number of hours as e.g. "8h 30m" (or "0h" for zero). */
export function formatHours(hours: number): string {
  if (hours <= 0) return "0h";
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  if (mins === 0) return `${whole}h`;
  if (whole === 0) return `${mins}m`;
  return `${whole}h ${mins}m`;
}

/** Add days to an ISO date, returning a new ISO date. */
function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "1 / 6 / 2026" style label matching the source design. */
export function prettyDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return `${d.getDate()} / ${d.getMonth() + 1} / ${d.getFullYear()}`;
}

/** "Mon, 1 Jun 2026" for headers/history. */
export function longDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Today's date as ISO (local). */
export function todayISO(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

/** Build 7 blank day-entries starting from the given ISO date. */
export function buildWeek(weekStart: string): DayEntry[] {
  return WEEKDAYS.map((day, i) => ({
    day,
    date: addDays(weekStart, i),
    start: "",
    finish: "",
    breakMins: 0,
  }));
}

/** Re-date an existing set of entries to a new week start, keeping times. */
export function rebuildWeekDates(
  entries: DayEntry[],
  weekStart: string
): DayEntry[] {
  return entries.map((e, i) => ({ ...e, date: addDays(weekStart, i) }));
}

/** Break options in minutes shown in the dropdown. */
export const BREAK_OPTIONS = [0, 15, 30, 45, 60, 90, 120];

export function uid(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  ).toUpperCase();
}
