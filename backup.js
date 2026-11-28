"use strict";
const defaults = {
  theme: "auto",
  backupInterval: 7,
  lastBackup: null,
  revision: 0,
  backupRevision: 0,
  reminders: [0, 1, 7, 30],
};
let db,
  state = { expenses: [], settings: { ...defaults } };
function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("recur", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("data");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      db = r.result;
      const q = db.transaction("data").objectStore("data").get("state");
      q.onsuccess = () => {
        if (q.result)
          state = {
            expenses: q.result.expenses,
            settings: { ...defaults, ...q.result.settings },
          };
        resolve();
      };
      q.onerror = () => reject(q.error);
    };
  });
}
function persist(changed = true) {
  if (changed) state.settings.revision++;
  return new Promise((resolve, reject) => {
    let t = db.transaction("data", "readwrite");
    t.objectStore("data").put(state, "state");
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}
function backupDue() {
  let s = state.settings;
  return (
    state.expenses.length &&
    s.backupInterval > 0 &&
    s.revision !== s.backupRevision &&
    (!s.lastBackup || days(s.lastBackup, today()) >= s.backupInterval)
  );
}
async function exportBackup(emergency) {
  let data = {
    app: "recur",
    version: 1,
    exportedAt: new Date().toISOString(),
    expenses: state.expenses,
    settings: {
      ...state.settings,
      lastBackup: today(),
      backupRevision: state.settings.revision,
    },
  };
  let file = new File(
    [JSON.stringify(data, null, 2)],
    emergency ? "recur-emergency.json" : `recur-${today()}.json`,
    { type: "application/json" },
  );
  if (emergency && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Recur emergency backup" });
    } catch (e) {
      if (e.name === "AbortError") return;
      throw e;
    }
  } else {
    let u = URL.createObjectURL(file),
      a = document.createElement("a");
    a.href = u;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
  }
  state.settings.lastBackup = today();
  state.settings.backupRevision = state.settings.revision;
  await persist(false);
  render();
}
const validDate = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
function validateBackup(x) {
  if (x?.app !== "recur" || x.version !== 1 || !Array.isArray(x.expenses))
    throw Error("Not a supported Recur backup");
  let ids = new Set();
  for (let e of x.expenses) {
    if (
      !e ||
      typeof e.id !== "string" ||
      ids.has(e.id) ||
      typeof e.name !== "string" ||
      !e.name.trim() ||
      !Number.isFinite(e.amount) ||
      e.amount < 0 ||
      !["daily", "weekly", "monthly", "yearly", "custom", "once"].includes(
        e.freq,
      )
    )
      throw Error("Invalid expense");
    ids.add(e.id);
    for (let k of ["start", "end", "anchor", "cancelled"])
      if (e[k] && !validDate(e[k])) throw Error("Invalid date");
    if (e.start && e.end && e.end < e.start) throw Error("Invalid date range");
    if (
      e.freq === "custom" &&
      (!Number.isInteger(e.interval) ||
        e.interval < 1 ||
        e.interval > 10000 ||
        !["days", "weeks", "months", "years"].includes(e.unit))
    )
      throw Error("Invalid interval");
    if (e.schedule) {
      if (
        ["monthly", "yearly"].includes(e.freq) &&
        !(e.freq === "monthly" && e.billDay === "last") &&
        !(Number(e.billDay) >= 1 && Number(e.billDay) <= 31)
      )
        throw Error("Invalid billing day");
      if (
        e.freq === "yearly" &&
        !(Number(e.billMonth) >= 1 && Number(e.billMonth) <= 12)
      )
        throw Error("Invalid billing month");
      if (
        e.freq === "weekly" &&
        !(Number(e.weekday) >= 0 && Number(e.weekday) <= 6)
      )
        throw Error("Invalid weekday");
      if (["custom", "daily", "once"].includes(e.freq) && !validDate(e.anchor))
        throw Error("Invalid payment date");
    }
    if (
      e.prices &&
      (!Array.isArray(e.prices) ||
        e.prices.some(
          (p) =>
            !validDate(p.date) || !Number.isFinite(p.amount) || p.amount < 0,
        ))
    )
      throw Error("Invalid price history");
    if (
      e.overrides &&
      Object.entries(e.overrides).some(
        ([d, p]) =>
          !validDate(d) || !p || !Number.isFinite(p.amount) || p.amount < 0,
      )
    )
      throw Error("Invalid payment history");
  }
  return x;
}
