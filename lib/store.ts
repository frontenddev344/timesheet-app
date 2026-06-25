"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { DayEntry, Timesheet } from "./types";
import {
  buildWeek,
  rebuildWeekDates,
  todayISO,
  totalHours,
  uid,
} from "./utils";
import {
  deleteTimesheet,
  listTimesheets,
  saveTimesheet,
} from "./db";

type Draft = {
  name: string;
  weekStart: string;
  entries: DayEntry[];
};

type State = {
  draft: Draft;
  saved: Timesheet[];
  loaded: boolean;
  setName: (name: string) => void;
  setWeekStart: (iso: string) => void;
  updateEntry: (index: number, patch: Partial<DayEntry>) => void;
  resetDraft: () => void;
  commitDraft: () => Promise<Timesheet | null>;
  refreshSaved: () => Promise<void>;
  removeSaved: (id: string) => Promise<void>;
};

function freshDraft(): Draft {
  const weekStart = todayISO();
  return { name: "", weekStart, entries: buildWeek(weekStart) };
}

export const useTimesheet = create<State>()(
  persist(
    (set, get) => ({
      draft: freshDraft(),
      saved: [],
      loaded: false,

      setName: (name) =>
        set((s) => ({ draft: { ...s.draft, name } })),

      setWeekStart: (iso) =>
        set((s) => ({
          draft: {
            ...s.draft,
            weekStart: iso,
            entries: rebuildWeekDates(s.draft.entries, iso),
          },
        })),

      updateEntry: (index, patch) =>
        set((s) => {
          const entries = s.draft.entries.map((e, i) =>
            i === index ? { ...e, ...patch } : e
          );
          return { draft: { ...s.draft, entries } };
        }),

      resetDraft: () => set({ draft: freshDraft() }),

      commitDraft: async () => {
        const { draft } = get();
        const total = totalHours(draft.entries);
        if (total <= 0) return null;
        const sheet: Timesheet = {
          id: uid(),
          name: draft.name.trim() || "Untitled",
          weekStart: draft.weekStart,
          entries: draft.entries,
          totalHours: total,
          createdAt: Date.now(),
        };
        await saveTimesheet(sheet);
        await get().refreshSaved();
        return sheet;
      },

      refreshSaved: async () => {
        try {
          const saved = await listTimesheets();
          set({ saved, loaded: true });
        } catch {
          set({ loaded: true });
        }
      },

      removeSaved: async (id) => {
        await deleteTimesheet(id);
        await get().refreshSaved();
      },
    }),
    {
      name: "timesheet-draft",
      storage: createJSONStorage(() => localStorage),
      // Only the working draft is mirrored to localStorage; saved
      // history lives in IndexedDB and is rehydrated separately.
      partialize: (state) => ({ draft: state.draft }),
    }
  )
);
