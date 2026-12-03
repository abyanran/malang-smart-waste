export type Role = "admin" | "operator" | "reader";
export type Flow = "masuk" | "material" | "residu";
export interface Facility {
  id: string;
  name: string;
  type: "TPS 3R" | "TPST";
  lat: number;
  lng: number;
}
export interface Reading {
  id: string;
  facilityId: string;
  kind: string;
  fill: number;
  measuredAt: string;
  receivedAt: string;
  battery: number;
  verification?: { fill: number; at: string; note: string };
}
export interface Transaction {
  id: string;
  facilityId: string;
  date: string;
  time: string;
  flow: Flow;
  category: string;
  container: string;
  gross: number | null;
  tare: number | null;
  net: number;
  source: string;
  reference: string;
  note: string;
  verified: boolean;
  createdAt: string;
}
export interface Stock {
  facilityId: string;
  date: string;
  opening: number | null;
  closing: number | null;
}
export interface Audit {
  id: string;
  target: string;
  before: string;
  after: string;
  reason: string;
  at: string;
  role: Role;
}
export interface Job {
  id: string;
  readingId: string;
  facilityId: string;
  status: "Perlu diperiksa" | "Dijadwalkan" | "Dalam pengangkutan" | "Selesai";
  owner: string;
  schedule: string;
  note: string;
  acknowledged: boolean;
}
export interface WisRecord {
  id: string;
  reference: string;
  facilityIds: string[];
  at: string;
  net: number;
}
export interface SyncLog {
  id: string;
  at: string;
  status: "Berhasil" | "Gagal";
  message: string;
}
export interface State {
  version: 1;
  anchor: string;
  facilities: Facility[];
  readings: Reading[];
  transactions: Transaction[];
  stocks: Stock[];
  audits: Audit[];
  jobs: Job[];
  wis: WisRecord[];
  syncedIds: string[];
  logs: SyncLog[];
  config: { threshold: number; interval: number; tolerance: number };
}
export const flowLabels: Record<Flow, string> = {
  masuk: "Sampah masuk",
  material: "Material termanfaatkan keluar",
  residu: "Residu keluar ke TPA",
};
export const num = (n: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);
export const day = (at = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
export const dateLabel = (d: string, short = false) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: short ? "short" : "long",
    year: short ? undefined : "numeric",
  }).format(new Date(d + "T12:00:00+07:00"));
export const stamp = (s: string) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(s)) + " WIB";
export const offsetDay = (d: string, n: number) =>
  day(new Date(new Date(d + "T12:00:00+07:00").getTime() + n * 86400000));
export const age = (r: Reading, now: number) =>
  Math.max(0, Math.floor((now - Date.parse(r.measuredAt)) / 60000));
export const sensorState = (r: Reading, now: number, interval: number) => ({
  stale: age(r, now) >= interval * 3,
  offline: now - Date.parse(r.receivedAt) >= interval * 3 * 60000,
  lowBattery: r.battery < 20,
});
export const hasFieldVerification = (r: Reading) =>
  Boolean(
    r.verification && Date.parse(r.verification.at) > Date.parse(r.measuredAt),
  );
export const fillLevel = (r: Reading) =>
  hasFieldVerification(r) ? r.verification!.fill : r.fill;
export const isCapacityAlert = (r: Reading, threshold: number) =>
  fillLevel(r) >= threshold;
export const canEdit = (role: Role, facilityId: string) =>
  role === "admin" || (role === "operator" && facilityId === "F01");
export function periodBalance(
  state: State,
  ids: string[],
  start: string,
  end: string,
) {
  const tx = state.transactions.filter(
    (t) => ids.includes(t.facilityId) && t.date >= start && t.date <= end,
  );
  const total = (flow: Flow) =>
    tx.filter((t) => t.flow === flow).reduce((s, t) => s + t.net, 0);
  let opening = 0,
    closing = 0,
    complete = ids.length > 0;
  for (const id of ids) {
    const first = state.stocks.find(
      (s) => s.facilityId === id && s.date === start,
    );
    const last = state.stocks.find(
      (s) => s.facilityId === id && s.date === end,
    );
    if (first?.opening == null || last?.closing == null) complete = false;
    else {
      opening += first.opening;
      closing += last.closing;
    }
    for (let d = start; d <= end; d = offsetDay(d, 1))
      if (
        !state.stocks.some(
          (s) =>
            s.facilityId === id &&
            s.date === d &&
            s.opening != null &&
            s.closing != null,
        )
      )
        complete = false;
  }
  const incoming = total("masuk"),
    material = total("material"),
    residue = total("residu");
  return {
    opening: complete ? opening : null,
    closing: complete ? closing : null,
    incoming,
    material,
    residue,
    difference: complete
      ? opening + incoming - material - residue - closing
      : null,
    ratio: complete && incoming > 0 ? (residue / incoming) * 100 : null,
    complete,
    unverified: tx.filter((t) => !t.verified).length,
    transactions: tx,
  };
}
export function reconcile(
  t: Transaction,
  records: WisRecord[],
  tolerance: number,
) {
  const matches = records.filter(
    (w) => w.reference === t.reference && w.facilityIds.includes(t.facilityId),
  );
  if (matches.length === 0)
    return { status: "Belum ditemukan", record: undefined, difference: null };
  const w = matches[0];
  const elapsed = Math.abs(
    Date.parse(w.at) - Date.parse(t.date + "T" + t.time + ":00+07:00"),
  );
  const difference = w.net - t.net;
  const status =
    matches.length > 1 || w.facilityIds.length !== 1 || elapsed > 86400000
      ? "Perlu diperiksa"
      : Math.abs(difference) <= tolerance
        ? "Cocok"
        : "Berbeda massa";
  return { status, record: w, difference };
}
export function syncWis(s: State, fail = false): State {
  const tx = s.transactions.filter((t) => t.flow === "residu");
  const ids = fail
    ? s.syncedIds
    : [...new Set([...s.syncedIds, ...tx.map((t) => t.id)])];
  return {
    ...s,
    syncedIds: ids,
    logs: [
      {
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        status: fail ? "Gagal" : "Berhasil",
        message: fail
          ? "Simulasi gagal. Catatan tetap tersedia untuk dikirim ulang."
          : `${tx.filter((t) => !s.syncedIds.includes(t.id)).length} catatan baru dicocokkan. ${tx.filter((t) => s.syncedIds.includes(t.id)).length} pengiriman ulang dilewati.`,
      },
      ...s.logs,
    ],
  };
}
export const parseWeight = (s: string) =>
  /^\d+(,\d{1,2})?$/.test(s.trim()) ? Number(s.replace(",", ".")) : NaN;
export const csvCell = (value: unknown) => {
  const raw = String(value ?? "");
  const safe =
    typeof value === "number"
      ? raw
      : raw.replace(/^(?:\s*[=+@\-]|[\t\r])/, "'$&");
  return '"' + safe.replaceAll('"', '""') + '"';
};
export function saveTransaction(s: State, t: Transaction, role: Role): State {
  if (
    !canEdit(role, t.facilityId) ||
    !Number.isFinite(t.net) ||
    t.net <= 0 ||
    s.transactions.some((x) => x.id === t.id)
  )
    return s;
  return { ...s, transactions: [...s.transactions, t] };
}
export function transactionCsv(tx: Transaction[], facilities: Facility[]) {
  const rows = [
    [
      "ID",
      "Fasilitas",
      "Tanggal WIB",
      "Waktu WIB",
      "Arus",
      "Kategori",
      "Bruto kg",
      "Tara kg",
      "Netto kg",
      "Sumber",
      "Referensi angkutan",
      "Verifikasi",
      "Catatan",
    ],
    ...tx.map((t) => [
      t.id,
      facilities.find((f) => f.id === t.facilityId)?.name,
      t.date,
      t.time,
      flowLabels[t.flow],
      t.category,
      t.gross,
      t.tare,
      t.net,
      t.source,
      t.reference,
      t.verified ? "Terverifikasi" : "Perlu verifikasi",
      t.note,
    ]),
  ];
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n");
}
