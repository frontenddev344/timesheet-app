// Timesheet popup — pure browser, chrome.storage.local (falls back to
// localStorage if opened outside an extension context for testing).

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const BREAKS = [0, 15, 30, 45, 60, 90];
const DRAFT_KEY = "ts_draft";
const SAVED_KEY = "ts_saved";

/* ---------- storage helpers (promise-based) ---------- */
const hasChrome =
  typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

function storageGet(key) {
  return new Promise((resolve) => {
    if (hasChrome) {
      chrome.storage.local.get([key], (res) => resolve(res[key]));
    } else {
      const raw = localStorage.getItem(key);
      resolve(raw ? JSON.parse(raw) : undefined);
    }
  });
}
function storageSet(key, value) {
  return new Promise((resolve) => {
    if (hasChrome) {
      chrome.storage.local.set({ [key]: value }, () => resolve());
    } else {
      localStorage.setItem(key, JSON.stringify(value));
      resolve();
    }
  });
}

/* ---------- time math ---------- */
function toMinutes(v) {
  if (!v) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(v);
  if (!m) return null;
  const h = +m[1];
  const min = +m[2];
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}
function rowHours(e) {
  const s = toMinutes(e.start);
  const f = toMinutes(e.finish);
  if (s === null || f === null) return 0;
  let span = f - s;
  if (span < 0) span += 1440;
  span -= e.breakMins;
  if (span <= 0) return 0;
  return Math.round((span / 60) * 100) / 100;
}
function totalHours(entries) {
  return Math.round(entries.reduce((a, e) => a + rowHours(e), 0) * 100) / 100;
}
function formatHours(h) {
  if (h <= 0) return "0h";
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  if (mins === 0) return whole + "h";
  if (whole === 0) return mins + "m";
  return whole + "h " + mins + "m";
}
function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function prettyDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear();
}
function uid() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)).toUpperCase();
}
function freshDraft() {
  const weekStart = todayISO();
  return {
    name: "",
    weekStart,
    entries: WEEKDAYS.map((day, i) => ({
      day,
      date: addDays(weekStart, i),
      start: "",
      finish: "",
      breakMins: 0,
    })),
  };
}

/* ---------- state ---------- */
let draft = freshDraft();

/* ---------- render: entry table ---------- */
function renderRows() {
  const wrap = document.getElementById("rows");
  wrap.innerHTML = "";
  draft.entries.forEach((e, i) => {
    const weekend = e.day === "Sat" || e.day === "Sun";
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `
      <span class="day${weekend ? " weekend" : ""}">${e.day}</span>
      <input type="time" data-i="${i}" data-k="start" value="${e.start}" />
      <input type="time" data-i="${i}" data-k="finish" value="${e.finish}" />
      <select data-i="${i}" data-k="breakMins">
        ${BREAKS.map(
          (b) =>
            `<option value="${b}" ${b === e.breakMins ? "selected" : ""}>${b}</option>`
        ).join("")}
      </select>
      <span class="hrs">${rowHours(e) > 0 ? formatHours(rowHours(e)) : "—"}</span>
    `;
    wrap.appendChild(row);
  });

  wrap.querySelectorAll("input,select").forEach((el) => {
    el.addEventListener("input", onCellChange);
  });
  document.getElementById("total").textContent = formatHours(
    totalHours(draft.entries)
  );
  document.getElementById("save").disabled = totalHours(draft.entries) <= 0;
}

function onCellChange(ev) {
  const i = +ev.target.dataset.i;
  const k = ev.target.dataset.k;
  let val = ev.target.value;
  if (k === "breakMins") val = +val;
  draft.entries[i][k] = val;
  storageSet(DRAFT_KEY, draft);
  renderRows();
}

/* ---------- saved list ---------- */
async function renderSaved() {
  const list = (await storageGet(SAVED_KEY)) || [];
  document.getElementById("savedCount").textContent = list.length;
  const wrap = document.getElementById("savedList");
  if (list.length === 0) {
    wrap.innerHTML = `<div class="empty">No saved weeks yet.</div>`;
    return;
  }
  wrap.innerHTML = "";
  list
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .forEach((s) => {
      const item = document.createElement("div");
      item.className = "saved-item";
      item.innerHTML = `
        <div>
          <div class="name">${escapeHTML(s.name)}</div>
          <div class="sub">Week of ${prettyDate(s.weekStart)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="hrs">${formatHours(s.totalHours)}</span>
          <button class="icon-btn" data-id="${s.id}" title="Delete">✕</button>
        </div>
      `;
      wrap.appendChild(item);
    });

  wrap.querySelectorAll(".icon-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const all = (await storageGet(SAVED_KEY)) || [];
      await storageSet(
        SAVED_KEY,
        all.filter((x) => x.id !== btn.dataset.id)
      );
      renderSaved();
    });
  });
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (c) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

/* ---------- actions ---------- */
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 1800);
}

async function saveWeek() {
  const total = totalHours(draft.entries);
  if (total <= 0) return;
  const sheet = {
    id: uid(),
    name: (draft.name || "").trim() || "Untitled",
    weekStart: draft.weekStart,
    entries: draft.entries,
    totalHours: total,
    createdAt: Date.now(),
  };
  const all = (await storageGet(SAVED_KEY)) || [];
  all.push(sheet);
  await storageSet(SAVED_KEY, all);
  showToast("Week saved");
  renderSaved();
}

async function clearDraft() {
  draft = freshDraft();
  document.getElementById("name").value = "";
  document.getElementById("weekStart").value = draft.weekStart;
  await storageSet(DRAFT_KEY, draft);
  renderRows();
}

/* ---------- tabs ---------- */
function setupTabs() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.tab;
      document.getElementById("entry").classList.toggle("hidden", target !== "entry");
      document.getElementById("saved").classList.toggle("hidden", target !== "saved");
      if (target === "saved") renderSaved();
    });
  });
}

/* ---------- init ---------- */
async function init() {
  const stored = await storageGet(DRAFT_KEY);
  if (stored && stored.entries && stored.entries.length === 7) {
    draft = stored;
  } else {
    await storageSet(DRAFT_KEY, draft);
  }

  const nameEl = document.getElementById("name");
  const weekEl = document.getElementById("weekStart");
  nameEl.value = draft.name || "";
  weekEl.value = draft.weekStart;

  nameEl.addEventListener("input", () => {
    draft.name = nameEl.value;
    storageSet(DRAFT_KEY, draft);
  });
  weekEl.addEventListener("change", () => {
    draft.weekStart = weekEl.value;
    draft.entries = draft.entries.map((e, i) => ({
      ...e,
      date: addDays(weekEl.value, i),
    }));
    storageSet(DRAFT_KEY, draft);
    renderRows();
  });

  document.getElementById("save").addEventListener("click", saveWeek);
  document.getElementById("clear").addEventListener("click", clearDraft);

  setupTabs();
  renderRows();
  renderSaved();
}

document.addEventListener("DOMContentLoaded", init);
