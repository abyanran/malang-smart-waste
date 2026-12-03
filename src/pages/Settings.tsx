import { useState } from "react";
import { useStore } from "../store";
import { stamp } from "../domain";
import { Empty, Panel } from "../components/ui";
export default function Settings() {
  const { state, role, update } = useStore(),
    [threshold, setThreshold] = useState(String(state.config.threshold)),
    [interval, setInterval] = useState(String(state.config.interval)),
    [tolerance, setTolerance] = useState(String(state.config.tolerance)),
    [reason, setReason] = useState(""),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  if (role !== "admin")
    return (
      <Empty title="Konfigurasi khusus admin DLH">
        Peran aktif dapat membaca kondisi perangkat melalui menu Perangkat.
      </Empty>
    );
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Administrasi</p>
          <h1>Konfigurasi simulasi</h1>
          <p>
            Parameter demo lokal. Perubahan tidak dikirim sebagai downlink ke
            perangkat.
          </p>
        </div>
      </div>
      <div className="detail-grid">
        <Panel title="Aturan pemantauan">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (role !== "admin") return;
              const t = Number(threshold),
                i = Number(interval),
                tol = Number(tolerance);
              if (
                !Number.isInteger(t) ||
                t < 1 ||
                t > 100 ||
                !Number.isInteger(i) ||
                i < 1 ||
                i > 1440 ||
                !Number.isFinite(tol) ||
                tol < 0 ||
                !reason.trim()
              ) {
                setError(
                  "Ambang 1–100%, interval 1–1440 menit, toleransi 0 kg atau lebih. Isi alasan perubahan.",
                );
                return;
              }
              update((s) => ({
                ...s,
                config: { threshold: t, interval: i, tolerance: tol },
                audits: [
                  {
                    id: crypto.randomUUID(),
                    target: "Konfigurasi",
                    before: JSON.stringify(s.config),
                    after: JSON.stringify({
                      threshold: t,
                      interval: i,
                      tolerance: tol,
                    }),
                    reason,
                    role,
                    at: new Date().toISOString(),
                  },
                  ...s.audits,
                ],
              }));
              setError("");
              setSaved(true);
            }}
          >
            <label>
              Ambang keterisian (%)
              <input
                type="number"
                min="1"
                max="100"
                value={threshold}
                onChange={(e) => {
                  setThreshold(e.target.value);
                  setSaved(false);
                }}
              />
            </label>
            <label>
              Interval pelaporan (menit)
              <input
                type="number"
                min="1"
                max="1440"
                value={interval}
                onChange={(e) => {
                  setInterval(e.target.value);
                  setSaved(false);
                }}
              />
              <small>
                Offline setelah {Number(interval) * 3 || "…"} menit tanpa data.
              </small>
            </label>
            <label>
              Toleransi selisih massa (kg)
              <input
                type="number"
                min="0"
                step="0.1"
                value={tolerance}
                onChange={(e) => {
                  setTolerance(e.target.value);
                  setSaved(false);
                }}
              />
            </label>
            <label>
              Alasan perubahan
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            {error && <p className="field-error">{error}</p>}
            {saved && (
              <p className="notice success" role="status">
                Konfigurasi simulasi tersimpan.
              </p>
            )}
            <button className="button primary">Simpan konfigurasi</button>
          </form>
        </Panel>
        <Panel title="Riwayat perubahan">
          <div className="audit-list">
            {state.audits
              .filter((a) => a.target === "Konfigurasi")
              .map((a) => (
                <article key={a.id}>
                  <strong>{a.reason}</strong>
                  <p>Sebelum: {a.before}</p>
                  <p>Sesudah: {a.after}</p>
                  <small>
                    {stamp(a.at)} · {a.role}
                  </small>
                </article>
              ))}
            {!state.audits.some((a) => a.target === "Konfigurasi") && (
              <Empty title="Belum ada perubahan">
                Ambang awal 80%, interval 10 menit, toleransi 1 kg merupakan
                asumsi demo.
              </Empty>
            )}
          </div>
        </Panel>
      </div>
      <Panel title="Jejak akses dan perubahan">
        <div className="audit-list">
          {state.audits.slice(0, 25).map((a) => (
            <article key={a.id}>
              <strong>
                {a.target} · {a.reason}
              </strong>
              <p>
                {a.before} menjadi {a.after}
              </p>
              <small>
                {stamp(a.at)} · {a.role}
              </small>
            </article>
          ))}
        </div>
      </Panel>
    </>
  );
}
