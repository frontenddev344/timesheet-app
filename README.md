# Timesheet — local & offline

A weekly timesheet that runs **entirely in your browser**. No account, no API keys,
no backend, no cloud. Two deliverables share one codebase and design language:

1. **`/` (Next.js 15 app)** — the full web app.
2. **`/chrome-extension`** — a Manifest V3 popup version using `chrome.storage.local`.

## Stack

- Next.js 15 (App Router) · TypeScript · React 19
- Tailwind CSS + Shadcn UI (components live in `components/ui`)
- Zustand for state (draft mirrored to `localStorage`)
- Recharts for the weekly-hours bar chart
- **IndexedDB** for saved timesheet history
- The extension uses **`chrome.storage.local`**

No API calls. No environment variables. No keys. Works offline once loaded.

## Run the web app

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other scripts: `npm run build` (production build), `npm run typecheck`, `npm run lint`.

> If your npm version is strict about peer deps with React 19, use
> `npm install --legacy-peer-deps`.

## How it works

- **Draft** (the week you're editing) is held in Zustand and persisted to
  `localStorage` under `timesheet-draft`, so a refresh keeps your input.
- **Saved weeks** are written to **IndexedDB** (`timesheet-db` → `timesheets`).
  The Saved tab lists them, exports any week to CSV, and deletes them.
- **Hours** = finish − start − break, per row. Overnight shifts (finish earlier
  than start) are treated as crossing midnight. Logic lives in `lib/utils.ts`.

### Project layout

```
app/            layout, page, global styles
components/      timesheet-form, weekly-chart, history-list
components/ui/   shadcn primitives (button, input, select, table, tabs, ...)
lib/            types, utils (time math), db (IndexedDB), store (zustand)
chrome-extension/  standalone MV3 popup (vanilla JS, no build step)
```

## Install the Chrome extension

The extension is plain HTML/CSS/JS — no build needed.

1. Go to `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the `chrome-extension` folder.
4. Pin the clock icon and click it to log hours.

Data is stored with `chrome.storage.local`, scoped to your browser profile.
(Opened as a plain file outside an extension, it falls back to `localStorage`
so you can preview `popup.html` directly.)

## Notes

- The app ships dark-first (the `dark` class is set on `<html>`).
- Everything is offline-capable; nothing is sent anywhere.
- To wipe data: clear site data for the app, or use the delete buttons; for the
  extension, remove items from the Saved tab or clear the extension's storage.
