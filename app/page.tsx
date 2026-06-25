"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { TimesheetForm } from "@/components/timesheet-form";
import { WeeklyChart } from "@/components/weekly-chart";
import { HistoryList } from "@/components/history-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Page() {
  // Gate render until mounted so localStorage-backed state hydrates
  // on the client without a server/client mismatch.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight">
            Timesheet
          </h1>
          <p className="text-sm text-muted-foreground">
            Runs entirely in your browser. Nothing leaves this device.
          </p>
        </div>
      </header>

      {mounted ? (
        <Tabs defaultValue="entry">
          <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:inline-grid">
            <TabsTrigger value="entry">This week</TabsTrigger>
            <TabsTrigger value="history">Saved</TabsTrigger>
          </TabsList>

          <TabsContent value="entry" className="space-y-8">
            <TimesheetForm />
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Hours by day
              </h2>
              <WeeklyChart />
            </section>
          </TabsContent>

          <TabsContent value="history">
            <HistoryList />
          </TabsContent>
        </Tabs>
      ) : (
        <div className="h-[480px] animate-pulse rounded-xl border border-border bg-card/40" />
      )}

      <footer className="mt-12 border-t border-border pt-6 text-center text-xs text-muted-foreground">
        Stored locally with IndexedDB · drafts kept in localStorage · works
        offline
      </footer>
    </main>
  );
}
