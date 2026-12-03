import { useState } from "react";
import { useStore } from "../store";
import { useFilters } from "../filters";
import { sensorState, stamp } from "../domain";
import { Badge, Dialog, Empty, Icon, Panel } from "../components/ui";
export default function Devices() {
  const { state, now } = useStore(),
    { ids } = useFilters(),
    [type, setType] = useState("all"),
    [selected, setSelected] = useState("");
  const sensors = state.readings.map((r) => ({
    id: r.id,
    type: "Sensor keterisian",
    facilityId: r.facilityId,
    facility:
      state.facilities.find((f) => f.id === r.facilityId)!.name +
      " · " +
      r.kind,
    at: r.receivedAt,
    battery: r.battery,
    offline: sensorState(r, now, state.config.interval).offline,
    signal: -93,
  }));
  const scales = state.facilities.map((f, i) => ({
    id: `UC300-${i + 1}`,
    type: "Timbangan + converter",
    facilityId: f.id,
    facility: f.name,
    at: state.anchor,
    battery: null,
    offline:
      now - Date.parse(state.anchor) >= state.config.interval * 3 * 60000,
    signal: -88,
  }));
  const gateways = [1, 2].map((i) => ({
    id: `UG65-0${i}`,
    type: "Gateway LoRaWAN",
    facilityId: "all",
    facility: "Gateway pilot " + i,
    at: state.anchor,
    battery: null,
    offline:
      now - Date.parse(state.anchor) >= state.config.interval * 3 * 60000,
    signal: null,
  }));
  const devices = [...sensors, ...scales, ...gateways].filter(
      (d) =>
        (d.facilityId === "all" || ids.includes(d.facilityId)) &&
        (type === "all" || d.type === type),
    ),
    d = devices.find((d) => d.id === selected);
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Kesehatan perangkat</p>
          <h1>Perangkat pilot</h1>
          <p>
            18 sensor keterisian, 6 rangkaian timbangan, dan 2 gateway.
            Seluruhnya rancangan simulasi.
          </p>
        </div>
        <Badge tone="neutral">
          Interval demo {state.config.interval} menit
        </Badge>
      </div>
      <div className="notice">
        <Icon name="info" size={18} /> Offline dihitung setelah 3 interval tanpa
        data diterima. Baterai rendah tidak berarti perangkat offline.
      </div>
      <Panel
        title="Daftar perangkat"
        action={
          <label className="compact-label">
            Tipe
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">Semua tipe</option>
              <option>Sensor keterisian</option>
              <option>Timbangan + converter</option>
              <option>Gateway LoRaWAN</option>
            </select>
          </label>
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID perangkat</th>
                <th>Fasilitas / penempatan</th>
                <th>Tipe</th>
                <th>Koneksi</th>
                <th>Terakhir diterima</th>
                <th>Baterai</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong>{d.id}</strong>
                  </td>
                  <td>{d.facility}</td>
                  <td>{d.type}</td>
                  <td>
                    <Badge tone={d.offline ? "neutral" : "green"}>
                      {d.offline ? "Offline" : "Aktif"}
                    </Badge>
                  </td>
                  <td>{stamp(d.at)}</td>
                  <td>
                    {d.battery === null ? (
                      "Catu listrik"
                    ) : (
                      <span className={d.battery < 20 ? "warning-text" : ""}>
                        {d.battery}%{d.battery < 20 ? " · Rendah" : ""}
                      </span>
                    )}
                  </td>
                  <td>
                    <button
                      className="text-link"
                      onClick={() => setSelected(d.id)}
                    >
                      Periksa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!devices.length && <Empty />}
      </Panel>
      {d && (
        <Dialog title={d.id} onClose={() => setSelected("")}>
          <dl className="balance-lines">
            <div>
              <dt>Tipe</dt>
              <dd>{d.type}</dd>
            </div>
            <div>
              <dt>Lokasi</dt>
              <dd>{d.facility}</dd>
            </div>
            <div>
              <dt>Terakhir diterima</dt>
              <dd>{stamp(d.at)}</dd>
            </div>
            <div>
              <dt>Koneksi</dt>
              <dd>{d.offline ? "Offline" : "Aktif"}</dd>
            </div>
            {d.battery !== null && (
              <div>
                <dt>Baterai</dt>
                <dd>{d.battery}%</dd>
              </div>
            )}
            <div>
              <dt>Sinyal RSSI</dt>
              <dd>
                {d.signal === null
                  ? "Backhaul Ethernet / 4G simulasi"
                  : d.signal + " dBm (contoh)"}
              </dd>
            </div>
            {d.signal !== null && (
              <div>
                <dt>SNR</dt>
                <dd>8 dB (contoh)</dd>
              </div>
            )}
          </dl>
          <p className="notice">
            Telemetri contoh. Bukan pembacaan perangkat lapangan.
          </p>
        </Dialog>
      )}
    </>
  );
}
