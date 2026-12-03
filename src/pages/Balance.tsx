import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { useFilters } from "../filters";
import {
  canEdit,
  dateLabel,
  num,
  parseWeight,
  periodBalance,
  type Stock,
  type Transaction,
} from "../domain";
import { Badge, Dialog, DownloadButton, Empty, Panel } from "../components/ui";
import { TransactionEditor } from "../components/TransactionEditor";
import { download } from "../services";
export default function Balance() {
  const { state, role, update } = useStore(),
    { ids: globalIds, start, end } = useFilters(),
    [params] = useSearchParams(),
    [expanded, setExpanded] = useState(""),
    [edit, setEdit] = useState<Transaction | null>(null),
    [stock, setStock] = useState<Stock | null>(null),
    [opening, setOpening] = useState(""),
    [closing, setClosing] = useState(""),
    [reason, setReason] = useState(""),
    [error, setError] = useState("");
  const ids = params.get("fasilitas")
    ? globalIds.filter((id) => id === params.get("fasilitas"))
    : globalIds;
  const rows = state.facilities
      .filter((f) => ids.includes(f.id))
      .map((f) => ({ f, b: periodBalance(state, [f.id], start, end) })),
    total = periodBalance(state, ids, start, end);
  const exportCsv = () =>
    download(
      "neraca-material.csv",
      "\uFEFF" +
        [
          [
            "Fasilitas",
            "Awal periode",
            "Akhir periode",
            "Stok awal kg",
            "Masuk kg",
            "Material keluar kg",
            "Residu keluar kg",
            "Stok akhir kg",
            "Selisih kg",
            "Residu persen",
            "Kelengkapan",
          ],
          ...rows.map(({ f, b }) => [
            f.name,
            start,
            end,
            b.opening,
            b.incoming,
            b.material,
            b.residue,
            b.closing,
            b.difference,
            b.ratio,
            b.complete ? "Lengkap" : "Belum lengkap",
          ]),
        ]
          .map((r) =>
            r
              .map(
                (v) =>
                  '"' +
                  String(v ?? "Belum tersedia").replaceAll('"', '""') +
                  '"',
              )
              .join(";"),
          )
          .join("\r\n"),
    );
  const openStock = (facilityId: string) => {
    const s = state.stocks.find(
      (s) => s.facilityId === facilityId && s.date === end,
    ) || { facilityId, date: end, opening: null, closing: null };
    setStock(s);
    setOpening(s.opening == null ? "" : String(s.opening).replace(".", ","));
    setClosing(s.closing == null ? "" : String(s.closing).replace(".", ","));
    setReason("");
    setError("");
  };
  const saveStock = () => {
    if (!stock || !canEdit(role, stock.facilityId)) return;
    const o = parseWeight(opening),
      c = parseWeight(closing);
    if (!Number.isFinite(o) || !Number.isFinite(c) || o < 0 || c < 0) {
      setError(
        "Stok awal dan akhir harus berupa angka 0 atau lebih. Gunakan koma desimal.",
      );
      return;
    }
    if (!reason.trim()) {
      setError("Isi alasan pencatatan atau perubahan stok.");
      return;
    }
    update((s) => ({
      ...s,
      stocks: [
        ...s.stocks.filter(
          (x) => !(x.facilityId === stock.facilityId && x.date === stock.date),
        ),
        { ...stock, opening: o, closing: c },
      ],
      audits: [
        {
          id: crypto.randomUUID(),
          target: stock.facilityId,
          before: `Stok ${stock.date}: awal ${stock.opening ?? "kosong"}, akhir ${stock.closing ?? "kosong"}`,
          after: `Stok awal ${o} kg, akhir ${c} kg`,
          reason,
          role,
          at: new Date().toISOString(),
        },
        ...s.audits,
      ],
    }));
    setStock(null);
  };
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Akuntabilitas aliran sampah</p>
          <h1>Neraca material</h1>
          <p>
            {dateLabel(start)}
            {start !== end ? " sampai " + dateLabel(end) : ""}. Seluruh massa
            dalam kilogram.
          </p>
        </div>
        <DownloadButton onClick={exportCsv} />
      </div>
      <div className="notice">
        <strong>Masuk dan stok harus dapat dipertanggungjawabkan.</strong>{" "}
        Selisih = stok awal + masuk − material keluar − residu keluar − stok
        akhir. Material yang masih tersimpan tetap menjadi stok.
      </div>
      <div className="balance-summary">
        <div>
          <span>Sampah masuk</span>
          <strong>
            {num(total.incoming)} <small>kg</small>
          </strong>
        </div>
        <div>
          <span>Material keluar</span>
          <strong>
            {num(total.material)} <small>kg</small>
          </strong>
        </div>
        <div>
          <span>Residu keluar</span>
          <strong>
            {num(total.residue)} <small>kg</small>
          </strong>
        </div>
        <div>
          <span>Selisih neraca</span>
          <strong className={total.difference === null ? "small-value" : ""}>
            {total.difference === null
              ? "Belum dapat dihitung"
              : num(total.difference) + " kg"}
          </strong>
        </div>
      </div>
      <Panel
        title="Neraca per fasilitas"
        subtitle="Klik arus massa untuk memeriksa transaksi pembentuknya"
      >
        <div className="table-scroll">
          <table className="balance-table">
            <thead>
              <tr>
                <th>Fasilitas</th>
                <th>
                  Stok awal
                  <br />
                  kg
                </th>
                <th>
                  Masuk
                  <br />
                  kg
                </th>
                <th>
                  Material keluar
                  <br />
                  kg
                </th>
                <th>
                  Residu keluar
                  <br />
                  kg
                </th>
                <th>
                  Stok akhir
                  <br />
                  kg
                </th>
                <th>
                  Selisih
                  <br />
                  kg
                </th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ f, b }) => (
                <tr key={f.id}>
                  <td>
                    <strong>{f.name}</strong>
                    {role !== "reader" && (
                      <button
                        className="text-link"
                        onClick={() =>
                          setExpanded(expanded === f.id ? "" : f.id)
                        }
                      >
                        Periksa transaksi
                      </button>
                    )}
                    {canEdit(role, f.id) && (
                      <button
                        className="text-link"
                        onClick={() => openStock(f.id)}
                      >
                        Catat stok {dateLabel(end, true)}
                      </button>
                    )}
                  </td>
                  {[
                    b.opening,
                    b.incoming,
                    b.material,
                    b.residue,
                    b.closing,
                    b.difference,
                  ].map((v, i) => (
                    <td className="number" key={i}>
                      {v == null ? (
                        <span className="missing">Belum dicatat</span>
                      ) : i > 0 && i < 4 && role !== "reader" ? (
                        <button
                          className="number-link"
                          onClick={() => setExpanded(f.id)}
                        >
                          {num(v)}
                        </button>
                      ) : (
                        num(v)
                      )}
                    </td>
                  ))}
                  <td>
                    <Badge
                      tone={
                        !b.complete
                          ? "amber"
                          : Math.abs(b.difference!) > state.config.tolerance
                            ? "red"
                            : b.unverified
                              ? "amber"
                              : "green"
                      }
                    >
                      {!b.complete
                        ? "Belum lengkap"
                        : Math.abs(b.difference!) > state.config.tolerance
                          ? "Periksa selisih"
                          : b.unverified
                            ? "Perlu verifikasi"
                            : "Seimbang"}
                    </Badge>
                    <small className="ratio-label">
                      Residu{" "}
                      {b.ratio == null ? "belum dihitung" : num(b.ratio) + "%"}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <Empty title="Tidak ada fasilitas pada filter ini" />}
        <p className="caption">
          Persentase residu = residu keluar / sampah masuk × 100%. Arus ini
          dapat mencakup stok lama. Data wajib yang hilang atau masuk 0 kg
          membuat rasio belum dapat dihitung. Toleransi selisih{" "}
          {state.config.tolerance} kg adalah asumsi simulasi.
        </p>
      </Panel>
      {expanded && role !== "reader" && (
        <Panel
          title={
            "Transaksi " + state.facilities.find((f) => f.id === expanded)?.name
          }
          subtitle="Transaksi pada periode terpilih"
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID / tanggal</th>
                  <th>Arus</th>
                  <th>Massa</th>
                  <th>Status</th>
                  <th>Pemeriksaan</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .find((x) => x.f.id === expanded)
                  ?.b.transactions.map((t) => (
                    <tr key={t.id}>
                      <td>
                        {t.id}
                        <small>
                          {dateLabel(t.date, true)} · {t.time} WIB
                        </small>
                      </td>
                      <td>{t.flow}</td>
                      <td>{num(t.net)} kg</td>
                      <td>
                        {t.verified ? "Terverifikasi" : "Perlu verifikasi"}
                      </td>
                      <td>
                        <button
                          className="text-link"
                          onClick={() => setEdit(t)}
                        >
                          Periksa catatan
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      {edit && (
        <TransactionEditor
          tx={state.transactions.find((t) => t.id === edit.id)!}
          onClose={() => setEdit(null)}
        />
      )}
      {stock && (
        <Dialog
          title={"Catat stok · " + dateLabel(stock.date, true)}
          onClose={() => setStock(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveStock();
            }}
          >
            <p>
              {state.facilities.find((f) => f.id === stock.facilityId)?.name}.
              Stok termasuk material terpilah yang belum keluar.
            </p>
            <div className="form-two">
              <label>
                Stok awal (kg)
                <input
                  inputMode="decimal"
                  value={opening}
                  onChange={(e) => setOpening(e.target.value)}
                />
              </label>
              <label>
                Stok akhir (kg)
                <input
                  inputMode="decimal"
                  value={closing}
                  onChange={(e) => setClosing(e.target.value)}
                />
              </label>
            </div>
            <label>
              Alasan pencatatan / perubahan
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button"
                onClick={() => setStock(null)}
              >
                Batal
              </button>
              <button className="button primary">Simpan stok</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
