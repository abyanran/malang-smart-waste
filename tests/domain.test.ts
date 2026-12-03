import { test } from "node:test";
import assert from "node:assert/strict";
import { createSeed } from "../src/seed";
import { validState } from "../src/validation";
import {
  canEdit,
  csvCell,
  day,
  isCapacityAlert,
  fillLevel,
  offsetDay,
  parseWeight,
  periodBalance,
  reconcile,
  saveTransaction,
  sensorState,
  syncWis,
  transactionCsv,
  type Transaction,
} from "../src/domain";
const now = new Date("2026-12-03T09:00:00Z");
const fresh = () => createSeed(now);
test("contoh neraca menghasilkan selisih 0 dan residu 45%", () => {
  const b = periodBalance(fresh(), ["F01"], "2026-12-03", "2026-12-03");
  assert.equal(b.difference, 0);
  assert.equal(b.ratio, 45);
  assert.equal(b.opening, 100);
  assert.equal(b.closing, 150);
});
test("stok kosong berbeda dari nol, masuk nol tidak menghasilkan rasio 0%", () => {
  const s = fresh();
  const stock = s.stocks.find(
    (x) => x.facilityId === "F01" && x.date === "2026-12-03",
  )!;
  stock.closing = null;
  assert.equal(
    periodBalance(s, ["F01"], "2026-12-03", "2026-12-03").difference,
    null,
  );
  stock.closing = 0;
  assert.equal(
    periodBalance(s, ["F01"], "2026-12-03", "2026-12-03").complete,
    true,
  );
  s.transactions = s.transactions.filter(
    (t) =>
      !(
        t.facilityId === "F01" &&
        t.date === "2026-12-03" &&
        t.flow === "masuk"
      ),
  );
  assert.equal(
    periodBalance(s, ["F01"], "2026-12-03", "2026-12-03").ratio,
    null,
  );
});
test("agregasi memakai stok batas periode dan rasio dari jumlah massa", () => {
  const s = fresh();
  const b = periodBalance(s, ["F01", "F02"], "2026-12-02", "2026-12-03");
  assert.equal(b.opening, 225);
  assert.equal(b.closing, 325);
  const tx = s.transactions.filter(
    (t) => ["F01", "F02"].includes(t.facilityId) && t.date >= "2026-12-02",
  );
  const sum = (flow: string) =>
    tx.filter((t) => t.flow === flow).reduce((n, t) => n + t.net, 0);
  assert.equal(b.incoming, sum("masuk"));
  assert.equal(b.ratio, (sum("residu") / sum("masuk")) * 100);
  s.stocks = s.stocks.filter(
    (x) => !(x.facilityId === "F01" && x.date === "2026-12-02"),
  );
  assert.equal(
    periodBalance(s, ["F01"], "2026-12-01", "2026-12-03").complete,
    false,
  );
});
test("ambang 80 aktif, 79 tidak, data usang tetap ditandai", () => {
  const s = fresh(),
    r = { ...s.readings[0], fill: 80 };
  assert.equal(isCapacityAlert(r, 80), true);
  assert.equal(isCapacityAlert({ ...r, fill: 79 }, 80), false);
  const stale = s.readings.find((r) => r.id === "S-F04-3")!;
  assert.equal(sensorState(stale, +now, 10).stale, true);
  assert.equal(sensorState(stale, +now, 10).offline, true);
  const low = s.readings.find((r) => r.id === "S-F05-1")!;
  assert.equal(sensorState(low, +now, 10).lowBattery, true);
  assert.equal(sensorState(low, +now, 10).offline, false);
});
test("simpan timbang memperbarui detail, neraca, ringkasan dan CSV, submit ulang idempoten", () => {
  const s = fresh();
  const tx: Transaction = {
    ...s.transactions.find(
      (t) => t.facilityId === "F01" && t.date === "2026-12-03",
    )!,
    id: "TX-TEST",
    net: 25,
    note: 'Catatan; "khusus"',
  };
  const next = saveTransaction(s, tx, "operator");
  assert.equal(next.transactions.filter((t) => t.id === "TX-TEST").length, 1);
  assert.equal(
    periodBalance(next, ["F01"], "2026-12-03", "2026-12-03").incoming,
    1025,
  );
  assert.equal(
    periodBalance(
      next,
      next.facilities.map((f) => f.id),
      "2026-12-03",
      "2026-12-03",
    ).incoming,
    8285,
  );
  assert.match(
    transactionCsv(
      next.transactions.filter((t) => t.id === "TX-TEST"),
      next.facilities,
    ),
    /"25"/,
  );
  assert.match(transactionCsv([tx], next.facilities), /"Catatan; ""khusus"""/);
  assert.equal(
    saveTransaction(next, tx, "operator").transactions.length,
    next.transactions.length,
  );
});
test("sinkronisasi ulang WIS tidak menggandakan catatan dan gagal dapat dikirim ulang", () => {
  const s = fresh(),
    failed = syncWis(s, true);
  assert.equal(failed.syncedIds.length, 0);
  const first = syncWis(failed),
    next = syncWis(first);
  assert.equal(next.syncedIds.length, first.syncedIds.length);
  assert.equal(next.transactions.length, s.transactions.length);
  assert.match(next.logs[0].message, /0 catatan baru/);
});
test("pencocokan memakai angkutan, asal, waktu, massa, dan menandai muatan gabungan", () => {
  const s = fresh(),
    t = s.transactions.find(
      (t) =>
        t.facilityId === "F01" &&
        t.date === "2026-12-03" &&
        t.flow === "residu",
    )!;
  assert.equal(reconcile(t, s.wis, 1).status, "Cocok");
  assert.equal(
    reconcile({ ...t, reference: "tidak-ada" }, s.wis, 1).status,
    "Belum ditemukan",
  );
  assert.equal(
    reconcile({ ...t, net: t.net + 20 }, s.wis, 1).status,
    "Berbeda massa",
  );
  assert.equal(
    reconcile(
      t,
      s.wis.map((w) =>
        w.reference === t.reference ? { ...w, facilityIds: ["F01", "F02"] } : w,
      ),
      1,
    ).status,
    "Perlu diperiksa",
  );
  assert.equal(
    reconcile({ ...t, time: "00:00", date: "2026-12-01" }, s.wis, 1).status,
    "Perlu diperiksa",
  );
});
test("operator hanya fasilitas tugas, baca-saja tidak bisa menyimpan", () => {
  const s = fresh(),
    tx = { ...s.transactions[0], id: "TX-ACCESS", facilityId: "F02" };
  assert.equal(canEdit("operator", "F01"), true);
  assert.equal(canEdit("operator", "F02"), false);
  assert.equal(saveTransaction(s, tx, "operator"), s);
  assert.equal(saveTransaction(s, { ...tx, facilityId: "F01" }, "reader"), s);
  assert.equal(canEdit("reader", "F01"), false);
});
test("WIB konsisten dan desimal Indonesia tidak ambigu", () => {
  assert.equal(day(new Date("2026-12-02T18:01:00Z")), "2026-12-03");
  assert.equal(offsetDay("2026-12-03", -1), "2026-12-02");
  assert.equal(parseWeight("1250,5"), 1250.5);
  assert.equal(Number.isNaN(parseWeight("1.000")), true);
  assert.equal(csvCell(" =SUM(A1)"), '"\' =SUM(A1)"');
  assert.equal(csvCell('teks;"a"'), '"teks;""a"""');
});

test("periode beberapa hari tetap seimbang dengan stok berkesinambungan", () => {
  const s = fresh();
  assert.equal(
    periodBalance(s, ["F01", "F02"], "2026-11-14", "2026-12-03").difference,
    0,
  );
  const b = periodBalance(s, ["F01"], "2026-12-03", "2026-12-03");
  const t = s.transactions.find(
    (t) =>
      t.facilityId === "F01" && t.date === "2026-12-03" && t.flow === "residu",
  )!;
  t.net = 1500;
  assert.equal(
    periodBalance(s, ["F01"], "2026-12-03", "2026-12-03").ratio,
    150,
  );
});

test("state lokal rusak atau versi berbeda ditolak untuk fallback", () => {
  const s = fresh();
  assert.equal(validState(s), true);
  assert.equal(validState({ ...s, version: 2 }), false);
  assert.equal(validState({ ...s, transactions: [null] }), false);
  assert.equal(
    validState({ ...s, config: { ...s.config, interval: 0 } }),
    false,
  );
  assert.equal(
    validState({ ...s, readings: [{ ...s.readings[0], measuredAt: "rusak" }] }),
    false,
  );
  assert.equal(csvCell(-105), '"-105"');
});

test("verifikasi lapangan tidak mengubah telemetri atau koneksi sensor", () => {
  const r = {
    ...fresh().readings.find((r) => r.id === "S-F04-3")!,
    fill: 86,
    verification: {
      fill: 20,
      at: now.toISOString(),
      note: "Wadah diperiksa kosong sebagian.",
    },
  };
  assert.equal(fillLevel(r), 20);
  assert.equal(isCapacityAlert(r, 80), false);
  assert.equal(r.fill, 86);
  assert.equal(sensorState(r, +now, 10).offline, true);
  assert.equal(sensorState(r, +now, 10).stale, true);
  assert.equal(
    fillLevel({
      ...r,
      fill: 85,
      measuredAt: new Date(+now + 60000).toISOString(),
    }),
    85,
  );
});
