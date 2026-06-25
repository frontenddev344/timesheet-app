export type DayEntry = {
  /** Short weekday label, e.g. "Mon". */
  day: string;
  /** ISO date (yyyy-mm-dd) for this row. */
  date: string;
  /** 24h "HH:mm" or empty string. */
  start: string;
  /** 24h "HH:mm" or empty string. */
  finish: string;
  /** Break length in minutes. */
  breakMins: number;
};

export type Timesheet = {
  id: string;
  name: string;
  /** ISO date of the first day in the week. */
  weekStart: string;
  entries: DayEntry[];
  totalHours: number;
  /** Epoch ms when the sheet was saved. */
  createdAt: number;
};
