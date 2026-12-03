import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { useFilters } from "../filters";
import {
  dateLabel,
  flowLabels,
  num,
  periodBalance,
  reconcile,
  stamp,
  syncWis,
  transactionCsv,
  csvCell,
  type Transaction,
} from "../domain";
import { download } from "../services";
import { Badge, DownloadButton, Empty, Icon, Panel } from "../components/ui";
import { TransactionEditor } from "../components/TransactionEditor";
export default function Reports() {
  const { state, role, update, scenario } = useStore(),
    { ids: globalIds, start, end } = useFilters(),
    [params, setParams] = useSearchParams(),
    [edit, setEdit] = useState<Transaction | null>(null),
    [busy, setBusy] = useState(false),
    [verify, setVerify] = useState(params.get("verifikasi") || "all");
  const tab = role === "reader" ? "rekap" : params.get("tab") || "transaksi";
  const ids = params.get("fasilitas")
      ? globalIds.filter((id) => id === params.get("fasilitas"))
      : globalIds,
    b = periodBalance(state, ids, start, end),
    tx = b.transactions
      .filter(
        (t) =>
          verify === "all" || (verify === "belum" ? !t.verified : t.verified),
      )
      .slice()
      .reverse();
  const residue = b.transactions.filter((t) => t.flow === "residu");
  const exportReport = () => {
    if (tab === "transaksi") {
      download("transaksi-sampah.csv", transactionCsv(tx, state.facilities));
      return;
    }
    const rows: unknown[][] =
      tab === "wis"
        ? [
            [
              "Referensi angkutan",
              "Fasilitas",
              "Tanggal WIB",
              "Waktu WIB",
              "Massa hulu kg",
              "Massa TPA kg",
              "Selisih kg",
              "Pencocokan",
              "Sinkronisasi lokal",
            ],
            ...residue.map((t) => {
              const m = reconcile(t, state.wis, state.config.tolerance);
              return [
                t.reference,
                state.facilities.find((f) => f.id === t.facilityId)?.name,
                t.date,
                t.time,
                t.net,
                m.record?.facilityIds.length === 1
                  ? m.record.net
                  : "Muatan gabungan / belum tersedia",
                m.record?.facilityIds.length === 1 ? m.difference : null,
                m.status,
                state.syncedIds.includes(t.id)
                  ? "Dicocokkan"
                  : "Belum disimulasikan",
              ];
            }),
          ]
        : [
            [
              "Fasilitas",
              "Awal periode",
              "Akhir periode",
              "Stok awal kg",
              "Sampah masuk kg",
              "Material keluar kg",
              "Residu keluar kg",
              "Stok akhir kg",
              "Selisih kg",
              "Rasio residu persen",
              "Kelengkapan",
            ],
            ...state.facilities
              .filter((f) => ids.includes(f.id))
              .map((f) => {
                const r = periodBalance(state, [f.id], start, end);
                return [
                  f.name,
                  start,
                  end,
                  r.opening,
                  r.incoming,
                  r.material,
                  r.residue,
                  r.closing,
                  r.difference,
                  r.ratio,
                  r.complete ? "Lengkap" : "Belum lengkap",
                ];
              }),
          ];
    download(
      tab === "wis" ? "pencocokan-wis-simulasi.csv" : "rekap-material.csv",
      "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n"),
    );
  };
  const runSync = async () => {
    if (role === "reader" || busy) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 450));
    update((s) => {
      const filtered = s.transactions.filter(
        (t) => ids.includes(t.facilityId) && t.date >= start && t.date <= end,
      );
      const result = syncWis(
        { ...s, transactions: filtered },
        scenario === "wis-fail",
      );
      return { ...result, transactions: s.transactions };
    });
    setBusy(false);
  };
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Rekap internal dan rekonsiliasi</p>
          <h1>Laporan dan pencocokan WIS</h1>
          <p>
            {dateLabel(start)}
            {start !== end ? " sampai " + dateLabel(end) : ""} · {ids.length}{" "}
            fasilitas
          </p>
        </div>
        <div className="button-group">
          <button className="button" onClick={() => window.print()}>
            <Icon name="print" size={17} />
            Cetak / simpan PDF
          </button>
          <DownloadButton onClick={exportReport} />
        </div>
      </div>
      <p className="notice">
        Contoh rekap internal. Format resmi DLH dan Sistem Informasi Pengelolaan
        Sampah Nasional (SIPSN) belum dikonfirmasi. WIS adalah Waste Information
        System.
      </p>
      <div className="tabs" role="tablist" aria-label="Jenis laporan">
        {[
          ["transaksi", "Catatan timbang"],
          ["wis", "Pencocokan WIS"],
          ["rekap", "Rekap periode"],
        ]
          .filter(([key]) => role !== "reader" || key === "rekap")
          .map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "active" : ""}
              onClick={() => {
                const p = new URLSearchParams(params);
                p.set("tab", key);
                setParams(p);
              }}
            >
              {label}
            </button>
          ))}
      </div>
      {tab === "transaksi" && (
        <Panel
          title="Catatan penimbangan"
          subtitle={`${tx.length} transaksi sesuai filter`}
          action={
            <label className="compact-label">
              Verifikasi
              <select
                value={verify}
                onChange={(e) => setVerify(e.target.value)}
              >
                <option value="all">Semua catatan</option>
                <option value="belum">Perlu verifikasi</option>
                <option value="sudah">Terverifikasi</option>
              </select>
            </label>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID / waktu WIB</th>
                  <th>Fasilitas</th>
                  <th>Arus / kategori</th>
                  <th>Bruto / tara</th>
                  <th>Netto</th>
                  <th>Status</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {tx.map((t) => (
                  <tr key={t.id}>
                    <td>
                      {t.id}
                      <small>
                        {dateLabel(t.date, true)} · {t.time}
                      </small>
                    </td>
                    <td>
                      {
                        state.facilities.find((f) => f.id === t.facilityId)
                          ?.name
                      }
                    </td>
                    <td>
                      {flowLabels[t.flow]}
                      <small>{t.category}</small>
                    </td>
                    <td>
                      {t.gross == null
                        ? "Input netto manual"
                        : num(t.gross) + " / " + num(t.tare!) + " kg"}
                    </td>
                    <td className="number">{num(t.net)} kg</td>
                    <td>
                      <Badge tone={t.verified ? "green" : "amber"}>
                        {t.verified ? "Terverifikasi" : "Perlu verifikasi"}
                      </Badge>
                    </td>
                    <td>
                      <button className="text-link" onClick={() => setEdit(t)}>
                        Periksa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!tx.length && (
            <Empty title="Tidak ada catatan sesuai filter">
              <button className="button" onClick={() => setVerify("all")}>
                Tampilkan semua verifikasi
              </button>
            </Empty>
          )}
        </Panel>
      )}
      {tab === "wis" && (
        <>
          <div className="wis-banner">
            <div>
              <Icon name="report" size={24} />
              <div>
                <strong>Simulasi WIS. Belum terhubung ke sistem DLH.</strong>
                <p>
                  Contoh data TPA dicocokkan berdasarkan referensi angkutan,
                  asal, waktu, dan massa.
                </p>
              </div>
            </div>
            {role !== "reader" && (
              <button
                className="button primary"
                onClick={runSync}
                disabled={busy}
              >
                <Icon name="refresh" size={17} />
                {busy ? "Mencocokkan…" : "Simulasikan sinkronisasi"}
              </button>
            )}
          </div>
          <Panel
            title="Residu hulu dan catatan timbang TPA"
            subtitle="Muatan beberapa fasilitas ditandai untuk pemeriksaan, tanpa menggandakan massa"
          >
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Referensi angkutan</th>
                    <th>Fasilitas asal</th>
                    <th>Hulu</th>
                    <th>TPA</th>
                    <th>Selisih</th>
                    <th>Pencocokan</th>
                    <th>Sinkronisasi lokal</th>
                  </tr>
                </thead>
                <tbody>
                  {residue.map((t) => {
                    const m = reconcile(t, state.wis, state.config.tolerance);
                    return (
                      <tr key={t.id}>
                        <td>
                          {t.reference || "Belum diisi"}
                          <small>
                            {dateLabel(t.date, true)} · {t.time} WIB
                          </small>
                        </td>
                        <td>
                          {
                            state.facilities.find((f) => f.id === t.facilityId)
                              ?.name
                          }
                        </td>
                        <td>{num(t.net)} kg</td>
                        <td>
                          {m.record
                            ? m.record.facilityIds.length > 1
                              ? "Muatan gabungan"
                              : num(m.record.net) + " kg"
                            : "Belum tersedia"}
                        </td>
                        <td>
                          {m.difference === null ||
                          m.record?.facilityIds.length !== 1
                            ? "Perlu data"
                            : num(m.difference) + " kg"}
                        </td>
                        <td>
                          <Badge
                            tone={
                              m.status === "Cocok"
                                ? "green"
                                : m.status === "Berbeda massa"
                                  ? "red"
                                  : "amber"
                            }
                          >
                            {m.status}
                          </Badge>
                          {m.record && <small>{stamp(m.record.at)}</small>}
                        </td>
                        <td>
                          {state.syncedIds.includes(t.id)
                            ? "Dicocokkan"
                            : "Belum disimulasikan"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!residue.length && <Empty title="Belum ada transaksi residu" />}
          </Panel>
          <Panel
            title="Log simulasi"
            subtitle="Pengiriman ulang tidak menambahkan transaksi yang sama"
          >
            <div className="audit-list">
              {state.logs.slice(0, 12).map((l) => (
                <article key={l.id}>
                  <Badge tone={l.status === "Gagal" ? "red" : "green"}>
                    {l.status}
                  </Badge>
                  <p>{l.message}</p>
                  <small>{stamp(l.at)}</small>
                </article>
              ))}
              {!state.logs.length && (
                <Empty title="Belum ada simulasi sinkronisasi">
                  Data contoh TPA tersedia untuk diperiksa tanpa koneksi API.
                </Empty>
              )}
            </div>
          </Panel>
        </>
      )}
      {tab === "rekap" && (
        <Panel
          title="Rekap massa periode terpilih"
          subtitle="Agregat dihitung dari transaksi dan saldo batas periode"
        >
          <dl className="balance-lines">
            {[
              ["Sampah masuk", b.incoming],
              ["Material termanfaatkan keluar", b.material],
              ["Residu keluar", b.residue],
              ["Stok awal periode", b.opening],
              ["Stok akhir periode", b.closing],
              ["Selisih", b.difference],
            ].map(([name, value]) => (
              <div key={String(name)}>
                <dt>{name}</dt>
                <dd>
                  {value === null
                    ? "Belum dapat dihitung"
                    : num(Number(value)) + " kg"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="notice">
            Rasio residu:{" "}
            {b.ratio === null
              ? "Belum dapat dihitung. Data stok belum lengkap atau massa masuk 0 kg."
              : num(b.ratio) + "%"}
            . Rasio menggunakan jumlah massa, tanpa merata-ratakan persentase
            per fasilitas. Saldo stok harian tidak dijumlahkan.
          </p>
        </Panel>
      )}
      {edit && (
        <TransactionEditor
          tx={state.transactions.find((t) => t.id === edit.id)!}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
