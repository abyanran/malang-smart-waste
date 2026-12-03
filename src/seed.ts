import { day, offsetDay, type State, type Transaction } from "./domain";
export function createSeed(now = new Date()): State {
  const today = day(now),
    anchor = now.toISOString();
  const facilities = Array.from({ length: 6 }, (_, i) => ({
    id: `F0${i + 1}`,
    name: i === 5 ? "TPST Pilot 01" : `TPS 3R Pilot 0${i + 1}`,
    type: (i === 5 ? "TPST" : "TPS 3R") as "TPST" | "TPS 3R",
    lat: [-7.941, -7.953, -7.969, -7.976, -8.002, -8.009][i],
    lng: [112.619, 112.648, 112.613, 112.655, 112.624, 112.649][i],
  }));
  const transactions: Transaction[] = [],
    stocks: State["stocks"] = [];
  for (let d = -20; d <= 0; d++)
    for (let i = 0; i < 6; i++) {
      const date = offsetDay(today, d),
        inc =
          d === 0 && i === 0
            ? 1000
            : 760 + i * 180 + (((d + 21) * 37 + i * 43) % 290);
      const opening = i === 0 ? 100 : 100 + i * 25,
        closing = opening + (d === 0 ? 50 : 0);
      const mat = d === 0 && i === 0 ? 500 : Math.round(inc * 0.48),
        res = inc - mat - (closing - opening);
      stocks.push({
        facilityId: facilities[i].id,
        date,
        opening,
        closing: d === 0 && i === 4 ? null : closing,
      });
      for (const [j, flow] of (
        ["masuk", "material", "residu"] as const
      ).entries()) {
        const net = [inc, mat, res][j],
          id = `TX-${date.replaceAll("-", "")}-${i + 1}${j + 1}`;
        transactions.push({
          id,
          facilityId: facilities[i].id,
          date,
          time: ["07:20", "09:10", "10:30"][j],
          flow,
          category: ["Campuran", "Material terpilah", "Residu"][j],
          container: j === 2 ? "Residu" : "",
          gross: net + 40,
          tare: 40,
          net,
          source: "Contoh timbangan",
          reference: j === 2 ? `ANG-${date.replaceAll("-", "")}-${i + 1}` : "",
          note: "Data simulasi",
          verified: !(
            d === 0 &&
            ((i === 0 && j === 2) ||
              (i === 3 && j === 0) ||
              (i === 4 && j === 1))
          ),
          createdAt: date + "T10:30:00+07:00",
        });
      }
    }
  const fills = [
    [62, 45, 86],
    [40, 58, 64],
    [80, 43, 51],
    [49, 35, 68],
    [34, 52, 47],
    [57, 61, 82],
  ];
  const readings = facilities.flatMap((f, i) =>
    ["Organik", "Anorganik", "Residu"].map((kind, j) => {
      const at = new Date(
        now.getTime() - (i === 3 && j === 2 ? 42 : 2 + i) * 60000,
      ).toISOString();
      return {
        id: `S-${f.id}-${j + 1}`,
        facilityId: f.id,
        kind,
        fill: fills[i][j],
        measuredAt: at,
        receivedAt: new Date(Date.parse(at) + 15000).toISOString(),
        battery: i === 4 && j === 0 ? 14 : 91 - i * 6 - j * 3,
      };
    }),
  );
  const resid = transactions.filter((t) => t.flow === "residu");
  const wis = resid
    .filter((t) => !t.reference.endsWith("-3") && !t.reference.endsWith("-5"))
    .map((t) => ({
      id: "WIS-" + t.id,
      reference: t.reference,
      facilityIds:
        t.facilityId === "F06" ? [t.facilityId, "F05"] : [t.facilityId],
      at: t.date + "T11:00:00+07:00",
      net: t.net + (t.facilityId === "F02" ? 25 : 0),
    }));
  const corrected = transactions.find(
    (t) => t.facilityId === "F02" && t.date === today && t.flow === "masuk",
  )!;
  return {
    version: 1,
    anchor,
    facilities,
    readings,
    transactions,
    stocks,
    audits: [
      {
        id: "AUD-001",
        target: corrected.id,
        before: "Tara 50 kg; netto " + (corrected.net - 10) + " kg",
        after: "Tara 40 kg; netto " + corrected.net + " kg",
        reason: "Tara keranjang diperiksa ulang dengan beban kosong.",
        at: anchor,
        role: "operator",
      },
    ],
    jobs: [],
    wis,
    syncedIds: [],
    logs: [],
    config: { threshold: 80, interval: 10, tolerance: 1 },
  };
}
