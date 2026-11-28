"use strict";
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
const today = () => iso(new Date());
const addDays = (s, n) => {
  let d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const days = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
const monthDate = (y, m, d) => {
  let base = new Date(y, m, 1, 12);
  return iso(
    new Date(
      base.getFullYear(),
      base.getMonth(),
      Math.min(
        d,
        new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate(),
      ),
      12,
    ),
  );
};
const shiftMonth = (s, n, day) => {
  let d = parse(s);
  return monthDate(d.getFullYear(), d.getMonth() + n, day || d.getDate());
};
const money = (n) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    n,
  );
const fmt = (s) =>
  s
    ? parse(s).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Unknown";
const active = (e, d = today()) =>
  (!e.start || e.start <= d) &&
  (!e.end || e.end >= d) &&
  (!e.cancelled || e.cancelled > d) &&
  e.freq !== "once";
const effectiveEnd = (e) =>
  [e.end, e.cancelled ? addDays(e.cancelled, -1) : ""]
    .filter(Boolean)
    .sort()[0] || "9999-12-31";
const rate = (e) =>
  ({
    daily: 365.2425,
    weekly: 365.2425 / 7,
    monthly: 12,
    yearly: 1,
    once: 0,
    custom:
      ({ days: 365.2425, weeks: 365.2425 / 7, months: 12, years: 1 }[e.unit] ||
        0) / e.interval,
  })[e.freq] || 0;
const price = (e, d) => {
  let p = e.amount;
  for (const x of [...(e.prices || [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  ))
    if (x.date <= d) p = x.amount;
  return p;
};
function occurrences(e, from, to) {
  const end = effectiveEnd(e);
  if (to > end) to = end;
  if (e.start && from < e.start) from = e.start;
  if (from > to) return [];
  let anchor = e.schedule ? e.anchor : e.start;
  if (e.freq === "once") {
    let d = anchor;
    return d && d >= from && d <= to ? [d] : [];
  }
  if (e.schedule && ["monthly", "weekly", "yearly"].includes(e.freq)) {
    if (e.freq === "monthly") {
      let d = parse(from);
      anchor = monthDate(
        d.getFullYear(),
        d.getMonth(),
        e.billDay === "last" ? 31 : Number(e.billDay),
      );
      if (anchor < from)
        anchor = shiftMonth(
          anchor,
          1,
          e.billDay === "last" ? 31 : Number(e.billDay),
        );
    }
    if (e.freq === "weekly")
      anchor = addDays(
        from,
        (Number(e.weekday) - parse(from).getDay() + 7) % 7,
      );
    if (e.freq === "yearly") {
      let d = parse(from);
      anchor = monthDate(
        d.getFullYear(),
        Number(e.billMonth) - 1,
        Number(e.billDay),
      );
      if (anchor < from)
        anchor = monthDate(
          d.getFullYear() + 1,
          Number(e.billMonth) - 1,
          Number(e.billDay),
        );
    }
  }
  if (!anchor) return [];
  let step = e.freq === "custom" ? Number(e.interval) : 1,
    unit =
      e.freq === "custom"
        ? e.unit
        : {
            daily: "days",
            weekly: "weeks",
            monthly: "months",
            yearly: "years",
          }[e.freq];
  if (!step || !unit) return [];
  let a = parse(anchor),
    f = parse(from),
    day =
      e.schedule && ["monthly", "yearly"].includes(e.freq)
        ? e.billDay === "last"
          ? 31
          : Number(e.billDay)
        : a.getDate();
  let k = 0;
  if (unit === "days" || unit === "weeks")
    k = Math.max(
      0,
      Math.floor(days(anchor, from) / (step * (unit === "weeks" ? 7 : 1))),
    );
  else
    k = Math.max(
      0,
      Math.floor(
        ((f.getFullYear() - a.getFullYear()) * 12 +
          f.getMonth() -
          a.getMonth()) /
          (step * (unit === "years" ? 12 : 1)),
      ),
    );
  let out = [];
  for (let i = k; i < k + 40000; i++) {
    let d =
      unit === "days" || unit === "weeks"
        ? addDays(anchor, i * step * (unit === "weeks" ? 7 : 1))
        : shiftMonth(anchor, i * step * (unit === "years" ? 12 : 1), day);
    if (d > to) break;
    if (d >= from) out.push(d);
  }
  return out;
}
function payments(list, from, to) {
  return list
    .flatMap((e) =>
      occurrences(e, from, to).map((date) => ({
        e,
        date,
        amount: e.overrides?.[date]?.amount ?? price(e, date),
        paid: !!e.overrides?.[date]?.paid,
      })),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.e.name.localeCompare(b.e.name),
    );
}
if (typeof module !== "undefined")
  module.exports = { occurrences, rate, price, active, payments, shiftMonth };
