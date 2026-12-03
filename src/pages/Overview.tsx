import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { useFilters } from "../filters";
import {
  age,
  dateLabel,
  isCapacityAlert,
  fillLevel,
  hasFieldVerification,
  num,
  periodBalance,
  sensorState,
} from "../domain";
import { Badge, Empty, Icon, Panel, Trend } from "../components/ui";
import { FacilityMap } from "../components/FacilityMap";
export default function Overview() {
  const { state, now, role } = useStore(),
    { ids, start, end } = useFilters(),
    navigate = useNavigate();
  const [selected, setSelected] = useState("F01");
  const balance = periodBalance(state, ids, start, end);
  const readings = state.readings.filter((r) => ids.includes(r.facilityId));
  const alerts = readings.filter((r) =>
    isCapacityAlert(r, state.config.threshold),
  );
  const stale = readings.filter(
    (r) => sensorState(r, now, state.config.interval).stale,
  );
  const facilities = state.facilities.filter((f) => ids.includes(f.id));
  const selectedFacility =
    facilities.find((f) => f.id === selected) || facilities[0];
  const queue = [
    ...alerts.map((r) => ({
      id: r.id,
      facilityId: r.facilityId,
      title: `${r.kind} ${fillLevel(r)}%. Periksa jadwal angkut.`,
      sub: `Data terakhir ${age(r, now)} menit lalu`,
      tone: "amber",
      icon: "truck",
    })),
    ...stale.map((r) => ({
      id: r.id + "-stale",
      facilityId: r.facilityId,
      title: `Sensor ${r.kind.toLowerCase()} tidak mengirim data.`,
      sub: `Data terakhir ${age(r, now)} menit lalu`,
      tone: "gray",
      icon: "device",
    })),
  ];
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Pemantauan fasilitas hulu</p>
          <h1>
            {role === "operator"
              ? "Catatan kerja fasilitas"
              : "Ringkasan operasional"}
          </h1>
          <p>
            Kondisi wadah dan aliran sampah untuk menentukan langkah hari ini.
          </p>
        </div>
        {role !== "reader" && (
          <Link to="/timbang" className="button primary">
            <Icon name="plus" size={18} />
            Catat penimbangan
          </Link>
        )}
      </div>
      <div className="metrics">
        <button
          className="metric"
          onClick={() => navigate("/fasilitas?kondisi=kapasitas")}
        >
          <div className="metric-label">
            Wadah perlu ditangani <Icon name="alert" size={18} />
          </div>
          <div className="metric-value">
            {alerts.length}
            <span>wadah</span>
          </div>
          <p>
            <span className="status-mark amber" />
            Keterisian ≥ {state.config.threshold}%
          </p>
        </button>
        <Link className="metric" to="/neraca">
          <div className="metric-label">
            Sampah masuk <Icon name="scale" size={18} />
          </div>
          <div className="metric-value">
            {num(balance.incoming)}
            <span>kg</span>
          </div>
          <p>
            {facilities.length} fasilitas · {dateLabel(start, true)}
            {start !== end ? " s.d. " + dateLabel(end, true) : ""}
          </p>
        </Link>
        <Link className="metric" to="/neraca">
          <div className="metric-label">
            Residu keluar <Icon name="truck" size={18} />
          </div>
          <div className="metric-value">
            {num(balance.residue)}
            <span>kg</span>
          </div>
          <p>Dari transaksi menuju TPA</p>
        </Link>
        <Link className="metric" to="/laporan?tab=transaksi&verifikasi=belum">
          <div className="metric-label">
            Perlu verifikasi <Icon name="report" size={18} />
          </div>
          <div className="metric-value">
            {balance.unverified}
            <span>catatan</span>
          </div>
          <p>Periksa sebelum menyusun laporan</p>
        </Link>
      </div>
      <div className="overview-grid">
        <Panel
          title="Sebaran fasilitas"
          subtitle={`${facilities.length} fasilitas pilot · 3 wadah per lokasi`}
          action={
            <Link className="text-link" to="/fasilitas">
              Daftar fasilitas <Icon name="chevron" size={16} />
            </Link>
          }
        >
          <FacilityMap
            state={state}
            ids={ids}
            selected={selectedFacility?.id || ""}
            onSelect={setSelected}
            now={now}
          />
          <div className="map-list">
            {facilities.map((f) => {
              const rs = readings.filter((r) => r.facilityId === f.id),
                isStale = rs.some(
                  (r) => sensorState(r, now, state.config.interval).stale,
                ),
                max = Math.max(...rs.map((r) => fillLevel(r)));
              return (
                <button
                  key={f.id}
                  className={`map-list-row ${selectedFacility?.id === f.id ? "active" : ""}`}
                  onClick={() => setSelected(f.id)}
                >
                  <span className="location-code">{f.id.slice(1)}</span>
                  <span>
                    <strong>{f.name}</strong>
                    <small>
                      {isStale
                        ? "Data usang, perlu pemeriksaan"
                        : max >= state.config.threshold
                          ? "Wadah melewati ambang"
                          : "Data sensor tersedia"}
                    </small>
                  </span>
                  <span
                    className={`fill-number ${isStale ? "gray" : max >= state.config.threshold ? "amber" : "green"}`}
                  >
                    {max}%<small>tertinggi{isStale ? " terakhir" : ""}</small>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="selected-facility">
            <strong>{selectedFacility?.name}</strong>
            <div>
              {state.readings
                .filter((r) => r.facilityId === selectedFacility?.id)
                .map((r) => (
                  <span key={r.id}>
                    {r.kind} <b>{fillLevel(r)}%</b>
                    {hasFieldVerification(r) ? " lapangan" : ""}
                    {sensorState(r, now, state.config.interval).stale
                      ? " · usang"
                      : ""}
                  </span>
                ))}
            </div>
          </div>
          <div className="panel-foot">
            <span>Detail fasilitas terpilih</span>
            <Link
              to={`/fasilitas/${selectedFacility?.id}`}
              className="text-link"
            >
              Periksa detail <Icon name="chevron" size={16} />
            </Link>
          </div>
        </Panel>
        <div className="overview-side">
          <Panel
            title="Perlu ditindaklanjuti"
            subtitle="Urutan berdasarkan kondisi yang tercatat"
            action={<span className="count-box">{queue.length}</span>}
            className="queue-panel"
          >
            <div className="queue-list">
              {queue.slice(0, 4).map((q, i) => (
                <Link
                  className="queue-item"
                  key={q.id}
                  to={`/fasilitas/${q.facilityId}`}
                >
                  <div className={`queue-icon ${q.tone}`}>
                    <Icon name={q.icon} />
                  </div>
                  <div>
                    <small>
                      {
                        state.facilities.find((f) => f.id === q.facilityId)
                          ?.name
                      }
                    </small>
                    <h3>{q.title}</h3>
                    <p>
                      <Icon name="clock" size={13} />
                      {q.sub}
                    </p>
                    {i === 0 && (
                      <span className="text-link">
                        Periksa fasilitas <Icon name="chevron" size={14} />
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
            {!queue.length && (
              <Empty title="Tidak ada peringatan sensor">
                Tetap periksa kelengkapan neraca harian.
              </Empty>
            )}
            <Link className="queue-footer text-link" to="/tindak-lanjut">
              Lihat semua tindak lanjut <Icon name="chevron" size={16} />
            </Link>
          </Panel>
          <div className="balance-notice">
            <Icon name="balance" size={22} />
            <div>
              <strong>
                {balance.complete
                  ? "Periksa neraca periode terpilih"
                  : "Neraca periode ini belum lengkap"}
              </strong>
              <p>
                {balance.complete
                  ? "Seluruh stok tersedia. Periksa selisih dan catatan yang belum diverifikasi."
                  : "Ada stok harian yang belum dicatat pada periode ini. Lengkapi untuk menghitung selisih."}
              </p>
              <Link className="text-link" to="/neraca">
                Periksa neraca <Icon name="chevron" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Panel
        title="Aliran material"
        subtitle="Riwayat massa dari catatan fasilitas"
        action={
          <Badge tone="neutral">
            {start === end ? "7 hari terakhir" : "Periode terpilih"}
          </Badge>
        }
      >
        <Trend state={state} ids={ids} start={start} end={end} />
      </Panel>
    </>
  );
}
