import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { useFilters } from "../filters";
import {
  age,
  canEdit,
  dateLabel,
  flowLabels,
  isCapacityAlert,
  fillLevel,
  hasFieldVerification,
  num,
  periodBalance,
  sensorState,
  stamp,
} from "../domain";
import { Badge, Dialog, Empty, Icon, Panel, Trend } from "../components/ui";
export function Facilities() {
  const { state, now } = useStore(),
    { ids } = useFilters(),
    [query, setQuery] = useState(""),
    [type, setType] = useState("all"),
    [status, setStatus] = useState("all"),
    [params] = useSearchParams(),
    [condition, setCondition] = useState(params.get("kondisi") || "all");
  const facilities = state.facilities.filter((f) => {
    const rs = state.readings.filter((r) => r.facilityId === f.id),
      stale = rs.some((r) => sensorState(r, now, state.config.interval).stale);
    return (
      ids.includes(f.id) &&
      f.name.toLowerCase().includes(query.toLowerCase()) &&
      (type === "all" || f.type === type) &&
      (status === "all" || (status === "usang" ? stale : !stale)) &&
      (condition === "all" ||
        rs.some((r) => isCapacityAlert(r, state.config.threshold)))
    );
  });
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Fasilitas pilot</p>
          <h1>Kenali kondisi setiap lokasi</h1>
          <p>
            Sensor menunjukkan keterisian. Massa dicatat melalui penimbangan.
          </p>
        </div>
      </div>
      <div className="toolbar">
        <label className="search-field">
          <Icon name="search" />
          <input
            aria-label="Cari fasilitas"
            placeholder="Cari nama fasilitas"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Jenis
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">Semua jenis</option>
            <option>TPS 3R</option>
            <option>TPST</option>
          </select>
        </label>
        <label>
          Mutu data
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Semua data</option>
            <option value="baru">Data baru</option>
            <option value="usang">Data usang</option>
          </select>
        </label>
        <label>
          Kondisi wadah
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          >
            <option value="all">Semua kondisi</option>
            <option value="kapasitas">Melewati ambang</option>
          </select>
        </label>
      </div>
      <div className="facility-grid">
        {facilities.map((f) => {
          const rs = state.readings.filter((r) => r.facilityId === f.id),
            stale = rs.some(
              (r) => sensorState(r, now, state.config.interval).stale,
            );
          return (
            <section className="facility-card" key={f.id}>
              <div className="facility-card-head">
                <div className="location-code">{f.id.slice(1)}</div>
                <Badge
                  tone={
                    stale
                      ? "neutral"
                      : rs.some((r) =>
                            isCapacityAlert(r, state.config.threshold),
                          )
                        ? "amber"
                        : "green"
                  }
                >
                  {stale
                    ? "Data usang"
                    : rs.some((r) => isCapacityAlert(r, state.config.threshold))
                      ? "Perlu ditangani"
                      : "Terpantau"}
                </Badge>
              </div>
              <h2>
                <Link to={`/fasilitas/${f.id}`}>{f.name}</Link>
              </h2>
              <p className="muted">{f.type} · Lokasi simulasi</p>
              <div className="container-bars">
                {rs.map((r) => (
                  <div key={r.id}>
                    <div>
                      <span>{r.kind}</span>
                      <strong>
                        {fillLevel(r)}%
                        {sensorState(r, now, state.config.interval).stale
                          ? " terakhir"
                          : ""}
                      </strong>
                    </div>
                    <div className="meter">
                      <i
                        className={
                          sensorState(r, now, state.config.interval).stale
                            ? "gray"
                            : isCapacityAlert(r, state.config.threshold)
                              ? "amber"
                              : "green"
                        }
                        style={{ width: fillLevel(r) + "%" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="facility-card-foot">
                <small>
                  Data {Math.max(...rs.map((r) => age(r, now)))} menit lalu
                </small>
                <Link className="text-link" to={`/fasilitas/${f.id}`}>
                  Periksa detail <Icon name="chevron" size={16} />
                </Link>
              </div>
            </section>
          );
        })}
      </div>
      {!facilities.length && (
        <Empty title="Fasilitas tidak ditemukan">
          <button
            className="button"
            onClick={() => {
              setQuery("");
              setType("all");
              setStatus("all");
              setCondition("all");
            }}
          >
            Hapus filter daftar
          </button>
        </Empty>
      )}
    </>
  );
}
export function FacilityDetail() {
  const { id } = useParams(),
    { state, now, role, update } = useStore(),
    { start, end } = useFilters(),
    [incident, setIncident] = useState(false),
    [note, setNote] = useState(""),
    [success, setSuccess] = useState("");
  const f = state.facilities.find((f) => f.id === id);
  if (!f)
    return (
      <Empty title="Fasilitas tidak ditemukan">
        <Link to="/fasilitas">Kembali ke daftar</Link>
      </Empty>
    );
  if (role === "operator" && id !== "F01")
    return (
      <Empty title="Akses fasilitas tidak tersedia">
        Operator demo bertugas di TPS 3R Pilot 01.{" "}
        <Link to="/fasilitas/F01">Buka fasilitas tugas</Link>
      </Empty>
    );
  const rs = state.readings.filter((r) => r.facilityId === id),
    b = periodBalance(state, [f.id], start, end),
    editable = canEdit(role, f.id);
  return (
    <>
      <Link className="breadcrumb" to="/fasilitas">
        Fasilitas / Detail fasilitas
      </Link>
      <div className="page-title">
        <div>
          <p className="eyebrow">{f.id} · Lokasi simulasi</p>
          <h1>{f.name}</h1>
          <p>Pemantauan wadah dan catatan material fasilitas.</p>
        </div>
        {editable && (
          <Link className="button primary" to={`/timbang?fasilitas=${f.id}`}>
            <Icon name="plus" />
            Catat penimbangan
          </Link>
        )}
      </div>
      {success && (
        <div className="notice success" role="status">
          {success}
        </div>
      )}
      <div className="reading-grid">
        {rs.map((r) => {
          const s = sensorState(r, now, state.config.interval),
            high = isCapacityAlert(r, state.config.threshold);
          return (
            <section key={r.id} className="reading-card">
              <div className="reading-heading">
                <h2>{r.kind}</h2>
                <Badge tone={s.stale ? "neutral" : high ? "amber" : "green"}>
                  {s.stale
                    ? "Data usang"
                    : high
                      ? "Perlu ditangani"
                      : "Di bawah ambang"}
                </Badge>
              </div>
              <div className="reading-value">
                {fillLevel(r)}
                <span>
                  %{" "}
                  {hasFieldVerification(r)
                    ? "lapangan"
                    : s.stale
                      ? "terakhir"
                      : ""}
                </span>
              </div>
              <div className="meter">
                <i
                  className={s.stale ? "gray" : high ? "amber" : "green"}
                  style={{ width: fillLevel(r) + "%" }}
                />
              </div>
              <p>
                {hasFieldVerification(r)
                  ? "Hasil pemeriksaan lapangan. Status sensor tetap ditampilkan di bawah."
                  : s.stale
                    ? "Kondisi terkini belum diketahui."
                    : high
                      ? `Melewati ambang ${state.config.threshold}%. Periksa jadwal angkut.`
                      : "Pembacaan terakhir masih baru."}
              </p>
              {hasFieldVerification(r) && (
                <p className="caption">
                  Verifikasi {stamp(r.verification!.at)}. {r.verification!.note}
                </p>
              )}
              <dl className="metadata">
                <div>
                  <dt>Sensor terakhir</dt>
                  <dd>{r.fill}%</dd>
                </div>
                <div>
                  <dt>Diukur</dt>
                  <dd>{stamp(r.measuredAt)}</dd>
                </div>
                <div>
                  <dt>Diterima</dt>
                  <dd>{stamp(r.receivedAt)}</dd>
                </div>
                <div>
                  <dt>Usia data</dt>
                  <dd>{age(r, now)} menit</dd>
                </div>
                <div>
                  <dt>Koneksi</dt>
                  <dd>{s.offline ? "Offline" : "Aktif"}</dd>
                </div>
                <div>
                  <dt>Baterai</dt>
                  <dd className={s.lowBattery ? "warning-text" : ""}>
                    {r.battery}% {s.lowBattery ? "· Rendah" : ""}
                  </dd>
                </div>
              </dl>
              {high && editable && (
                <Link
                  to={`/tindak-lanjut?fasilitas=${f.id}`}
                  className="button"
                >
                  Usulkan pengangkutan
                </Link>
              )}
            </section>
          );
        })}
      </div>
      <div className="detail-grid">
        <Panel
          title="Neraca material"
          subtitle={`${dateLabel(start, true)}${start !== end ? " sampai " + dateLabel(end, true) : ""} · kg`}
          action={
            <Link to={`/neraca?fasilitas=${f.id}`} className="text-link">
              Periksa neraca <Icon name="chevron" size={16} />
            </Link>
          }
        >
          <dl className="balance-lines">
            {[
              ["Stok awal", b.opening],
              ["Sampah masuk", b.incoming],
              ["Material termanfaatkan keluar", b.material],
              ["Residu keluar menuju TPA", b.residue],
              ["Stok akhir", b.closing],
              ["Selisih", b.difference],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <dt>{label}</dt>
                <dd>
                  {value == null ? "Belum dicatat" : num(Number(value)) + " kg"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="caption">
            {b.complete
              ? `Persentase residu ${b.ratio == null ? "belum dapat dihitung" : num(b.ratio) + "%"}.`
              : "Neraca belum lengkap. Catat stok yang belum tersedia."}
          </p>
        </Panel>
        <Panel
          title="Catatan lapangan"
          subtitle="Pemeriksaan sensor dan perubahan wadah"
          action={
            editable && (
              <button className="button" onClick={() => setIncident(true)}>
                Catat kejadian
              </button>
            )
          }
        >
          <div className="audit-list">
            {state.audits
              .filter((a) => a.target === f.id)
              .map((a) => (
                <article key={a.id}>
                  <strong>{a.reason}</strong>
                  <p>{a.after}</p>
                  <small>
                    {stamp(a.at)} · {a.role}
                  </small>
                </article>
              ))}
            {!state.audits.some((a) => a.target === f.id) && (
              <Empty title="Belum ada kejadian tercatat">
                Gunakan catatan untuk sensor kotor, kalibrasi, atau penggantian
                wadah.
              </Empty>
            )}
          </div>
        </Panel>
      </div>
      {role !== "reader" && (
        <Panel
          title="Transaksi terbaru"
          subtitle="Catatan pada periode terpilih"
          action={
            <Link
              className="text-link"
              to={`/laporan?tab=transaksi&fasilitas=${f.id}`}
            >
              Periksa catatan <Icon name="chevron" size={16} />
            </Link>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Waktu WIB</th>
                  <th>Jenis transaksi</th>
                  <th>Netto</th>
                  <th>Sumber</th>
                  <th>Verifikasi</th>
                </tr>
              </thead>
              <tbody>
                {b.transactions
                  .slice()
                  .reverse()
                  .slice(0, 8)
                  .map((t) => (
                    <tr key={t.id}>
                      <td>
                        {dateLabel(t.date, true)} · {t.time}
                      </td>
                      <td>{flowLabels[t.flow]}</td>
                      <td className="number">{num(t.net)} kg</td>
                      <td>{t.source}</td>
                      <td>
                        <Badge tone={t.verified ? "green" : "amber"}>
                          {t.verified ? "Terverifikasi" : "Perlu verifikasi"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <Panel title="Tren aliran material">
        <Trend state={state} ids={[f.id]} start={start} end={end} />
      </Panel>
      {incident && (
        <Dialog
          title="Catat kejadian lapangan"
          onClose={() => setIncident(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!note.trim() || !editable) return;
              update((s) => ({
                ...s,
                audits: [
                  {
                    id: crypto.randomUUID(),
                    target: f.id,
                    before: "",
                    after: note,
                    reason: "Kejadian lapangan",
                    role,
                    at: new Date().toISOString(),
                  },
                  ...s.audits,
                ],
              }));
              setIncident(false);
              setSuccess("Kejadian lapangan tersimpan di perangkat ini.");
              setNote("");
            }}
          >
            <label>
              Jenis kejadian
              <select
                name="kind"
                onChange={(e) => setNote(e.target.value + ": ")}
                defaultValue=""
              >
                <option value="" disabled>
                  Pilih jenis kejadian
                </option>
                <option>Sensor kotor</option>
                <option>Wadah diganti</option>
                <option>Kalibrasi</option>
                <option>Pemeriksaan lapangan</option>
              </select>
            </label>
            <label>
              Hasil pemeriksaan
              <textarea
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="button"
                onClick={() => setIncident(false)}
              >
                Batal
              </button>
              <button className="button primary">Simpan kejadian</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
