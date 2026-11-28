"use strict";
const $ = (s) => document.querySelector(s),
  main = $("#main"),
  form = $("#expense"),
  dialog = $("#editor");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const tabs = [
  ["home", "⌂", "Home"],
  ["expenses", "▤", "Expenses"],
  ["calendar", "▦", "Calendar"],
  ["stats", "▥", "Stats"],
  ["settings", "⚙", "Settings"],
];
let page = "home",
  editing = null,
  month = today().slice(0, 7) + "-01",
  selected = today(),
  filter = "active",
  query = "",
  statsYear = new Date().getFullYear();
const list = () => state.expenses;
const get = (id) => list().find((e) => e.id === id);
const attr = (s) => esc(s);
const btn = (label, action, id = "", extra = "") =>
  `<button data-action="${action}" data-id="${attr(id)}" ${extra}>${esc(label)}</button>`;
const frequency = (e) =>
  e.freq === "custom"
    ? `Every ${e.interval} ${e.unit}`
    : e.freq === "once"
      ? "One-time"
      : e.freq[0].toUpperCase() + e.freq.slice(1);
function status(e) {
  if (e.cancelled && e.cancelled <= today()) return "Cancelled";
  if (e.end && e.end < today()) return "Expired";
  if (e.start && e.start > today()) return "Scheduled";
  if (e.freq === "once") return "One-time";
  if (e.end && days(today(), e.end) <= 30) return "Ending soon";
  return "Active";
}
const total = (arr) => arr.reduce((s, p) => s + p.amount, 0);
const annual = () =>
  list()
    .filter((e) => active(e))
    .reduce((s, e) => s + price(e, today()) * rate(e), 0);
const monthEnd = (s) => addDays(shiftMonth(s, 1), -1);
function paymentRows(ps) {
  return ps.length
    ? ps
        .map(
          (p) =>
            `<div class="line"><div><strong>${esc(p.e.name)}</strong><small>${fmt(p.date)} · ${p.paid ? "Confirmed" : p.date < today() ? "Expected (past)" : "Scheduled"}</small></div><span class="money">${money(p.amount)}</span>${btn("Edit", "payment", p.e.id, `data-date="${p.date}"`)}</div>`,
        )
        .join("")
    : '<p class="muted">No scheduled payments.</p>';
}
function backupBanner() {
  return backupDue()
    ? `<section class="card warning"><h2>Emergency backup due</h2><p class="muted">Your local data has changed. Save a recovery copy outside the app.</p>${btn("Save emergency backup", "emergency")}</section>`
    : "";
}
function reminders() {
  let t = today(),
    out = [];
  for (let e of list()) {
    let notice = Number(e.notice) || 0;
    for (let d of occurrences(e, t, addDays(t, 30 + notice))) {
      let n = days(t, d);
      if (state.settings.reminders.includes(n))
        out.push({
          date: d,
          label: `${e.name} · payment · ${n === 0 ? "today" : n + " days left"}`,
        });
      if (notice) {
        let deadline = addDays(d, -notice),
          k = days(t, deadline);
        if (state.settings.reminders.includes(k))
          out.push({
            date: deadline,
            label: `${e.name} · cancellation deadline · ${k === 0 ? "today" : k + " days left"}`,
          });
      }
    }
    if (e.end && state.settings.reminders.includes(days(t, e.end)))
      out.push({
        date: e.end,
        label: `${e.name} · ends · ${days(t, e.end)} days left`,
      });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function home() {
  let a = annual(),
    t = today(),
    p = payments(list(), t, addDays(t, 30)),
    r = reminders();
  return `<h1>Overview</h1>${backupBanner()}<section class="card hero"><small>MONTHLY RECURRING COST</small><div class="big">${money(a / 12)}</div><div class="grid"><div><small>Weekly average</small><h2>${money((a * 7) / 365.2425)}</h2></div><div><small>Yearly average</small><h2>${money(a)}</h2></div></div><small>${list().filter((e) => active(e)).length} active recurring expenses</small></section>${r.length ? `<section class="card"><h2>Reminders</h2>${r.map((x) => `<p>${esc(x.label)}</p>`).join("")}</section>` : ""}<section class="card"><h2>Next 30 days · ${money(total(p))}</h2>${paymentRows(p)}</section><p class="muted">Forecasts exclude expenses with unknown billing dates. Recurring averages include them.</p>`;
}
function expenses() {
  let shown = list()
    .filter(
      (e) =>
        (filter === "all" ||
          (filter === "active"
            ? ["Active", "Ending soon", "Scheduled", "One-time"].includes(
                status(e),
              )
            : ["Cancelled", "Expired"].includes(status(e)))) &&
        `${e.name} ${e.category || ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return `<h1>Expenses</h1><div class="card"><input id="search" placeholder="Search expenses" value="${attr(query)}"><div class="actions">${["active", "all", "past"].map((f) => btn(f[0].toUpperCase() + f.slice(1), "filter", f, filter === f ? 'class="primary"' : "")).join("")}</div></div>${
    shown.length
      ? shown
          .map((e) => {
            let next = occurrences(e, today(), addDays(today(), 3660))[0];
            return `<section class="card"><div class="row"><h2>${esc(e.name)}</h2><span class="tag">${status(e)}</span></div><div class="row"><span>${esc(frequency(e))}${e.variable ? " · estimate" : ""}</span><strong>${money(price(e, today()))}</strong></div><p class="muted">${e.category ? esc(e.category) + " · " : ""}${next ? "Next: " + fmt(next) : "No upcoming date known"}${e.end ? " · Ends " + fmt(e.end) : ""}</p>${e.notes ? `<p>${esc(e.notes)}</p>` : ""}${/^https?:\/\//i.test(e.website || "") ? `<a href="${attr(e.website)}" target="_blank" rel="noopener noreferrer">Website</a>` : ""}<div class="actions">${btn("Edit", "edit", e.id)}${btn("Price change", "price", e.id)}${btn("History", "history", e.id)}${!e.cancelled && e.freq !== "once" ? btn("Cancel", "cancel", e.id) : e.cancelled ? btn("Resume", "resume", e.id) : ""}${btn("Delete", "delete", e.id, 'class="danger"')}</div></section>`;
          })
          .join("")
      : '<section class="card"><p>No expenses here yet.</p></section>'
  }`;
}
function calendar() {
  let ps = payments(list(), month, monthEnd(month)),
    d = parse(month),
    n = parse(monthEnd(month)).getDate(),
    offset = (d.getDay() + 6) % 7;
  return `<h1>Calendar</h1><section class="card"><div class="row">${btn("‹", "month", "-1")}<h2>${d.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2>${btn("›", "month", "1")}</div><div class="calendar">${["M", "T", "W", "T", "F", "S", "S"].map((x) => `<small style="text-align:center">${x}</small>`).join("")}${"<span></span>".repeat(offset)}${Array.from(
    { length: n },
    (_, i) => {
      let date = addDays(month, i),
        p = ps.filter((x) => x.date === date),
        ends = list().filter((e) => e.end === date);
      return `<button data-action="day" data-id="${date}" class="${date === selected ? "selected" : ""}">${i + 1}<small>${p.length ? money(total(p)) : ends.length ? "Ends" : ""}</small></button>`;
    },
  ).join(
    "",
  )}</div><p class="muted">Scheduled this month: ${money(total(ps))}</p></section><section class="card"><h2>${fmt(selected)}</h2>${paymentRows(ps.filter((p) => p.date === selected))}${list()
    .filter((e) => e.end === selected)
    .map((e) => `<p>${esc(e.name)} · end date</p>`)
    .join(
      "",
    )}</section><section class="card"><h2>All payments this month</h2>${paymentRows(ps)}</section>`;
}
function stats() {
  let a = annual(),
    cats = Object.create(null);
  for (let e of list().filter((e) => active(e))) {
    let c = e.category || "Uncategorised";
    cats[c] = (cats[c] || 0) + (price(e, today()) * rate(e)) / 12;
  }
  let months = Array.from({ length: 12 }, (_, i) => {
      let m = `${statsYear}-${String(i + 1).padStart(2, "0")}-01`,
        p = payments(list(), m, monthEnd(m));
      return { m, amount: total(p), paid: total(p.filter((x) => x.paid)) };
    }),
    max = Math.max(1, ...months.map((x) => x.amount));
  return `<h1>Statistics</h1><section class="card hero"><small>Average annual recurring cost</small><div class="big">${money(a)}</div><div class="grid"><div>Monthly<br><b>${money(a / 12)}</b></div><div>Weekly<br><b>${money((a * 7) / 365.2425)}</b></div></div></section><section class="card"><h2>Monthly average by category</h2>${
    Object.entries(cats)
      .sort((a, b) => b[1] - a[1])
      .map(
        ([c, v]) =>
          `<div class="row"><span>${esc(c)}</span><b>${money(v)}</b></div><div class="bar"><i style="width:${a ? (v / (a / 12)) * 100 : 0}%"></i></div>`,
      )
      .join("") || '<p class="muted">No active expenses.</p>'
  }</section><section class="card"><div class="row">${btn("‹", "year", "-1")}<h2>${statsYear}</h2>${btn("›", "year", "1")}</div><p>Scheduled total: <b>${money(months.reduce((s, x) => s + x.amount, 0))}</b><br>Confirmed paid: <b>${money(months.reduce((s, x) => s + x.paid, 0))}</b></p>${months.map((x) => `<div class="row"><span>${parse(x.m).toLocaleDateString("en-GB", { month: "short" })}</span><b>${money(x.amount)}</b></div><div class="bar"><i style="width:${(x.amount / max) * 100}%"></i></div>`).join("")}<p class="muted">Past scheduled payments are estimates unless confirmed. Unknown billing dates are excluded.</p></section>`;
}
function settings() {
  let s = state.settings;
  return `<h1>Settings</h1><section class="card"><h2>Appearance</h2><label>Theme<select id="theme">${["auto", "light", "dark"].map((x) => `<option ${s.theme === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></section><section class="card"><h2>Reminders</h2>${[0, 1, 7, 30].map((n) => `<label><input type="checkbox" data-reminder="${n}" ${s.reminders.includes(n) ? "checked" : ""}> ${n === 0 ? "On the day" : n + " days before"}</label>`).join("")}<p class="muted">In-app only; no push notifications.</p></section><section class="card"><h2>Backup & recovery</h2><p>Last backup: ${s.lastBackup ? fmt(s.lastBackup) : "Never"}</p><label>Emergency backup reminder<select id="backupInterval">${[
    [1, "Every day"],
    [7, "Every 7 days"],
    [30, "Every 30 days"],
    [0, "Never"],
  ]
    .map(
      ([v, l]) =>
        `<option value="${v}" ${s.backupInterval === v ? "selected" : ""}>${l}</option>`,
    )
    .join(
      "",
    )}</select></label><div class="actions">${btn("Export JSON", "export")}${btn("Emergency backup", "emergency")}${btn("Restore JSON", "import")}</div><p class="muted">Save backups outside the app, e.g. iCloud Drive. Clearing Safari website data or removing app storage may erase your records. A restore replaces current data.</p>${btn("Request persistent storage", "storage")}</section><section class="card"><h2>Privacy & About</h2><p>Recur v1.0.0. Expense data is stored locally in IndexedDB. No account or bank connection. Cloudflare Web Analytics collects anonymous aggregate website usage metrics; expense records are not sent to analytics.</p><p>Install via Safari → Share → Add to Home Screen. The app works offline after initial loading.</p>${btn("Erase all data", "erase", "", 'class="danger"')}</section>`;
}
function render() {
  document.documentElement.dataset.theme = state.settings.theme;
  $("#nav").innerHTML = tabs
    .map(
      ([id, i, n]) =>
        `<button data-action="nav" data-id="${id}" class="${page === id ? "active" : ""}"><span>${i}</span>${n}</button>`,
    )
    .join("");
  main.innerHTML = { home, expenses, calendar, stats, settings }[page]();
}
function billFields(e = {}) {
  let f = form.elements.freq.value,
    enabled = form.elements.schedule.checked;
  $("#custom").hidden = f !== "custom";
  let day = e.billDay || String(parse(today()).getDate());
  let opts = (arr, v) =>
    arr
      .map(
        ([k, l]) =>
          `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${l}</option>`,
      )
      .join("");
  $("#billing").innerHTML = !enabled
    ? ""
    : f === "monthly"
      ? `<label>Billing day<select name="billDay">${opts([...Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]), ["last", "Last day of month"]], day)}</select></label>`
      : f === "weekly"
        ? `<label>Billing weekday<select name="weekday">${opts(
            [
              "Sunday",
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ].map((x, i) => [i, x]),
            e.weekday ?? 1,
          )}</select></label>`
        : f === "yearly"
          ? `<label>Billing month<select name="billMonth">${opts(
              Array.from({ length: 12 }, (_, i) => [
                i + 1,
                new Date(2020, i, 1).toLocaleDateString("en-GB", {
                  month: "long",
                }),
              ]),
              e.billMonth || 1,
            )}</select></label><label>Billing day<select name="billDay">${opts(
              Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]),
              day,
            )}</select></label>`
          : `<label>${f === "once" ? "Payment date" : "First payment date"}<input required type="date" name="anchor" value="${attr(e.anchor || e.start || today())}"></label>`;
}
function openEditor(e) {
  editing = e?.id || null;
  form.reset();
  $("#editTitle").textContent = e ? "Edit expense" : "New expense";
  for (let key of [
    "name",
    "amount",
    "freq",
    "interval",
    "unit",
    "start",
    "end",
    "notice",
    "category",
    "website",
    "notes",
  ])
    if (e && e[key] != null) form.elements[key].value = e[key];
  for (let key of ["schedule", "variable"])
    form.elements[key].checked = !!e?.[key];
  billFields(e);
  dialog.showModal();
}
form.elements.freq.onchange = () => billFields();
form.elements.schedule.onchange = () => billFields();
$("#add").onclick = () => openEditor();
$("#close").onclick = () => dialog.close();
form.onsubmit = async (ev) => {
  ev.preventDefault();
  let f = Object.fromEntries(new FormData(form)),
    old = get(editing),
    e = {
      ...old,
      ...f,
      id: editing || crypto.randomUUID(),
      name: f.name.trim(),
      amount: Number(f.amount),
      interval: Number(f.interval),
      notice: Number(f.notice || 0),
      schedule: !!f.schedule,
      variable: !!f.variable,
    };
  if (!e.name) return alert("Enter a name");
  if (e.start && e.end && e.end < e.start)
    return alert("End date must not precede start date");
  if (
    e.schedule &&
    e.freq === "yearly" &&
    Number(e.billDay) > new Date(2024, Number(e.billMonth), 0).getDate()
  )
    return alert("Choose a valid day for that month.");
  if (old && old.amount !== e.amount && old.prices?.length) {
    return alert(
      "Use Price change to update the amount without rewriting price history.",
    );
  }
  if (old) state.expenses = list().map((x) => (x.id === e.id ? e : x));
  else list().push(e);
  await persist();
  dialog.close();
  page = "expenses";
  render();
};
async function action(el) {
  let a = el.dataset.action,
    id = el.dataset.id,
    e = get(id),
    changed = false;
  if (a === "nav") {
    page = id;
    window.scrollTo(0, 0);
  } else if (a === "filter") {
    filter = id;
  } else if (a === "edit") {
    return openEditor(e);
  } else if (a === "month") {
    month = shiftMonth(month, Number(id));
    selected = month;
  } else if (a === "day") {
    selected = id;
  } else if (a === "year") {
    statsYear += Number(id);
  } else if (a === "export" || a === "emergency") {
    return exportBackup(a === "emergency");
  } else if (a === "import") {
    return $("#importFile").click();
  } else if (a === "storage") {
    let ok = await navigator.storage?.persist?.();
    alert(
      ok
        ? "Persistent storage granted."
        : "Persistent storage not granted or unsupported. Keep external backups.",
    );
  } else if (a === "erase") {
    if (!confirm("Erase all Recur expenses? Export a backup first.")) return;
    state.expenses = [];
    changed = true;
  } else if (a === "delete") {
    if (!confirm(`Permanently delete ${e.name} and its history?`)) return;
    state.expenses = list().filter((x) => x.id !== id);
    changed = true;
  } else if (a === "cancel") {
    let d = prompt("First date with no further payments (YYYY-MM-DD)", today());
    if (d === null) return;
    if (!validDate(d)) return alert("Invalid date");
    e.cancelled = d;
    changed = true;
  } else if (a === "resume") {
    if (
      !confirm(
        "Resume the existing billing schedule? This also restores scheduled payments in the cancelled interval.",
      )
    )
      return;
    delete e.cancelled;
    changed = true;
  } else if (a === "price") {
    let d = prompt("New price effective from (YYYY-MM-DD)", today());
    if (d === null) return;
    if (!validDate(d)) return alert("Invalid date");
    let v = prompt("New amount (€)", price(e, d));
    if (v === null) return;
    if (!v.trim() || !Number.isFinite(Number(v)) || Number(v) < 0)
      return alert("Invalid amount");
    e.prices = (e.prices || []).filter((p) => p.date !== d);
    e.prices.push({ date: d, amount: Number(v) });
    changed = true;
  } else if (a === "payment") {
    let d = el.dataset.date,
      v = prompt(
        "Actual or expected payment amount (€)",
        e.overrides?.[d]?.amount ?? price(e, d),
      );
    if (v === null) return;
    if (!v.trim() || !Number.isFinite(Number(v)) || Number(v) < 0)
      return alert("Invalid amount");
    let paid = confirm(
      "Mark this payment as confirmed paid? Cancel keeps it unconfirmed.",
    );
    e.overrides = { ...e.overrides, [d]: { amount: Number(v), paid } };
    changed = true;
  } else if (a === "history") {
    let from = e.start || e.anchor || shiftMonth(today(), -12),
      to = today();
    main.innerHTML = `<h1>${esc(e.name)} · History</h1>${btn("Back", "nav", "expenses")}<section class="card"><p class="muted">${e.start || e.anchor ? "From " + fmt(from) : "Last 12 months (start unknown). Scheduled estimates, not verified transactions."}</p>${paymentRows(payments([e], from, to))}</section>`;
    return;
  }
  if (changed) await persist();
  render();
}
document.addEventListener("click", (ev) => {
  let el = ev.target.closest("[data-action]");
  if (el) action(el).catch((err) => alert("Operation failed: " + err.message));
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "search") {
    query = ev.target.value;
    let pos = ev.target.selectionStart;
    render();
    $("#search").focus();
    $("#search").setSelectionRange(pos, pos);
  }
});
document.addEventListener("change", async (ev) => {
  let el = ev.target,
    s = state.settings;
  if (el.id === "theme") s.theme = el.value;
  else if (el.id === "backupInterval") s.backupInterval = Number(el.value);
  else if (el.dataset.reminder !== undefined) {
    let n = Number(el.dataset.reminder);
    s.reminders = el.checked
      ? [...s.reminders, n]
      : s.reminders.filter((x) => x !== n);
  } else return;
  await persist(false);
  render();
});
$("#importFile").onchange = async (ev) => {
  try {
    let file = ev.target.files[0];
    if (!file) return;
    let x = validateBackup(JSON.parse(await file.text()));
    if (
      !confirm(
        `Replace all current expenses with ${x.expenses.length} imported expenses?`,
      )
    )
      return;
    state = { expenses: x.expenses, settings: { ...defaults, ...x.settings } };
    if (!["auto", "light", "dark"].includes(state.settings.theme))
      state.settings.theme = "auto";
    if (![0, 1, 7, 30].includes(state.settings.backupInterval))
      state.settings.backupInterval = 7;
    if (!Array.isArray(state.settings.reminders))
      state.settings.reminders = [0, 1, 7, 30];
    await persist(false);
    render();
  } catch (err) {
    alert("Restore failed: " + err.message);
  } finally {
    ev.target.value = "";
  }
};
openDB()
  .then(() => {
    render();
    navigator.storage?.persist?.().catch(() => {});
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("./sw.js").catch(console.warn);
  })
  .catch((err) => {
    main.textContent = "Unable to open local storage: " + err.message;
  });
