import type { State } from "./domain";

const text = (v: unknown) => typeof v === "string";
const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const mass = (v: unknown) => v === null || (finite(v) && Number(v) >= 0);
const at = (v: unknown) => text(v) && Number.isFinite(Date.parse(String(v)));
const list = (v: unknown, check: (row: any) => boolean): boolean =>
  Array.isArray(v) &&
  v.every((row) => row !== null && typeof row === "object" && check(row));

export function validState(value: unknown): value is State {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, any>;
  if (s.version !== 1 || !at(s.anchor) || !s.config) return false;
  const c = s.config;
  if (
    !finite(c.threshold) ||
    c.threshold < 1 ||
    c.threshold > 100 ||
    !finite(c.interval) ||
    c.interval < 1 ||
    c.interval > 1440 ||
    !finite(c.tolerance) ||
    c.tolerance < 0
  )
    return false;
  if (
    !list(
      s.facilities,
      (f) =>
        text(f.id) &&
        text(f.name) &&
        ["TPS 3R", "TPST"].includes(f.type) &&
        finite(f.lat) &&
        finite(f.lng),
    ) ||
    !s.facilities.length
  )
    return false;
  const facility = (id: unknown) =>
    s.facilities.some((f: { id: string }) => f.id === id);
  const isoDay = (d: unknown) =>
    text(d) &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(d)) &&
    at(String(d) + "T12:00:00+07:00");
  return (
    list(
      s.readings,
      (r) =>
        text(r.id) &&
        facility(r.facilityId) &&
        text(r.kind) &&
        finite(r.fill) &&
        r.fill >= 0 &&
        r.fill <= 100 &&
        finite(r.battery) &&
        at(r.measuredAt) &&
        at(r.receivedAt) &&
        (!r.verification ||
          (finite(r.verification.fill) &&
            r.verification.fill >= 0 &&
            r.verification.fill <= 100 &&
            at(r.verification.at) &&
            text(r.verification.note))),
    ) &&
    list(
      s.transactions,
      (t) =>
        text(t.id) &&
        facility(t.facilityId) &&
        isoDay(t.date) &&
        text(t.time) &&
        /^\d{2}:\d{2}$/.test(t.time) &&
        ["masuk", "material", "residu"].includes(t.flow) &&
        finite(t.net) &&
        t.net > 0 &&
        mass(t.gross) &&
        mass(t.tare) &&
        text(t.source) &&
        text(t.category) &&
        text(t.container) &&
        text(t.reference) &&
        text(t.note) &&
        typeof t.verified === "boolean" &&
        at(t.createdAt),
    ) &&
    list(
      s.stocks,
      (r) =>
        facility(r.facilityId) &&
        isoDay(r.date) &&
        mass(r.opening) &&
        mass(r.closing),
    ) &&
    list(
      s.audits,
      (a) =>
        text(a.id) &&
        text(a.target) &&
        text(a.before) &&
        text(a.after) &&
        text(a.reason) &&
        at(a.at) &&
        ["admin", "operator", "reader"].includes(a.role),
    ) &&
    list(
      s.jobs,
      (j) =>
        text(j.id) &&
        text(j.readingId) &&
        facility(j.facilityId) &&
        [
          "Perlu diperiksa",
          "Dijadwalkan",
          "Dalam pengangkutan",
          "Selesai",
        ].includes(j.status) &&
        text(j.owner) &&
        text(j.schedule) &&
        text(j.note) &&
        typeof j.acknowledged === "boolean",
    ) &&
    list(
      s.wis,
      (w) =>
        text(w.id) &&
        text(w.reference) &&
        Array.isArray(w.facilityIds) &&
        w.facilityIds.every(facility) &&
        at(w.at) &&
        finite(w.net) &&
        w.net >= 0,
    ) &&
    Array.isArray(s.syncedIds) &&
    s.syncedIds.every(text) &&
    list(
      s.logs,
      (l) =>
        text(l.id) &&
        at(l.at) &&
        ["Berhasil", "Gagal"].includes(l.status) &&
        text(l.message),
    )
  );
}
