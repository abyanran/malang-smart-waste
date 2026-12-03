import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { useFilters } from "../filters";
import {
  day,
  age,
  canEdit,
  isCapacityAlert,
  fillLevel,
  hasFieldVerification,
  sensorState,
  stamp,
  type Job,
  type Reading,
} from "../domain";
import { Badge, Dialog, Empty, Icon, Panel } from "../components/ui";
export default function FollowUp() {
  const { state, role, now, update } = useStore(),
    { ids } = useFilters(),
    [params] = useSearchParams(),
    [dialog, setDialog] = useState<{ kind: string; reading: Reading } | null>(
      null,
    ),
    [note, setNote] = useState(""),
    [owner, setOwner] = useState("Tim angkut demo"),
    [schedule, setSchedule] = useState(""),
    [fill, setFill] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const list = state.readings.filter(
    (r) =>
      ids.includes(r.facilityId) &&
      (!params.get("fasilitas") || r.facilityId === params.get("fasilitas")) &&
      (isCapacityAlert(r, state.config.threshold) ||
        sensorState(r, now, state.config.interval).stale),
  );
  const open = (kind: string, reading: Reading) => {
    setDialog({ kind, reading });
    setNote("");
    setSchedule("");
    setFill("");
    setError("");
  };
  const act = () => {
    if (!dialog || !canEdit(role, dialog.reading.facilityId)) return;
    const r = dialog.reading,
      job = state.jobs.find((j) => j.readingId === r.id);
    if (dialog.kind === "schedule" && role !== "admin") return;
    if (dialog.kind === "schedule" && (!owner.trim() || !schedule)) {
      setError("Isi penanggung jawab dan jadwal angkut.");
      return;
    }
    if (
      (dialog.kind === "finish" || dialog.kind === "verify") &&
      !note.trim()
    ) {
      setError("Catatan hasil wajib diisi.");
      return;
    }
    if (
      dialog.kind === "verify" &&
      (fill.trim() === "" ||
        !Number.isFinite(Number(fill)) ||
        Number(fill) < 0 ||
        Number(fill) > 100)
    ) {
      setError("Isi hasil pemeriksaan keterisian antara 0 dan 100%.");
      return;
    }
    update((s) => {
      const base: Job = job || {
        id: "ANG-DEMO-" + crypto.randomUUID().slice(0, 8),
        readingId: r.id,
        facilityId: r.facilityId,
        status: "Perlu diperiksa",
        owner: "",
        schedule: "",
        note: "",
        acknowledged: false,
      };
      const changed = {
        ...base,
        acknowledged: true,
        status:
          dialog.kind === "schedule"
            ? "Dijadwalkan"
            : dialog.kind === "start"
              ? "Dalam pengangkutan"
              : dialog.kind === "finish"
                ? "Selesai"
                : base.status,
        owner: dialog.kind === "schedule" ? owner : base.owner,
        schedule: dialog.kind === "schedule" ? schedule : base.schedule,
        note: note || base.note,
      } as Job;
      return {
        ...s,
        jobs:
          dialog.kind === "verify"
            ? s.jobs
            : [...s.jobs.filter((j) => j.id !== base.id), changed],
        readings:
          dialog.kind === "verify"
            ? s.readings.map((x) =>
                x.id === r.id
                  ? {
                      ...x,
                      verification: {
                        fill: Number(fill),
                        at: new Date().toISOString(),
                        note,
                      },
                    }
                  : x,
              )
            : s.readings,
        audits: [
          {
            id: crypto.randomUUID(),
            target: r.facilityId,
            before: `${r.kind} ${fillLevel(r)}% · ${base.status}`,
            after:
              dialog.kind === "verify"
                ? `Verifikasi lapangan ${fill}%. ${note}`
                : `${changed.status}. ${note}`,
            reason:
              dialog.kind === "verify"
                ? "Verifikasi wadah oleh petugas"
                : "Tindak lanjut: " + dialog.kind,
            at: new Date().toISOString(),
            role,
          },
          ...s.audits,
        ],
      };
    });
    setMessage(
      dialog.kind === "finish"
        ? "Hasil angkut tersimpan. Peringatan tetap aktif sampai ada data baru atau verifikasi wadah."
        : dialog.kind === "verify"
          ? "Hasil pemeriksaan lapangan tersimpan. Status kapasitas diperbarui dari hasil ini."
          : "Tindak lanjut tersimpan sebagai simulasi lokal.",
    );
    setDialog(null);
  };
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Peringatan dan pekerjaan angkut</p>
          <h1>Tindak lanjut fasilitas</h1>
          <p>Status peringatan terpisah dari status pekerjaan pengangkutan.</p>
        </div>
        <Badge tone="neutral">
          Ambang {state.config.threshold}% · Offline {state.config.interval * 3}{" "}
          menit
        </Badge>
      </div>
      {message && (
        <div className="notice success" role="status">
          {message}
        </div>
      )}
      <Panel
        title="Peringatan aktif"
        subtitle="Mengakui peringatan tidak mengubah pembacaan sensor"
      >
        <div className="alert-list">
          {list.map((r) => {
            const job = state.jobs.find((j) => j.readingId === r.id),
              s = sensorState(r, now, state.config.interval),
              editable = canEdit(role, r.facilityId);
            return (
              <article className="alert-row" key={r.id}>
                <div className={`queue-icon ${s.stale ? "gray" : "amber"}`}>
                  <Icon name={s.stale ? "device" : "truck"} />
                </div>
                <div className="alert-content">
                  <Link to={`/fasilitas/${r.facilityId}`} className="text-link">
                    {state.facilities.find((f) => f.id === r.facilityId)?.name}
                  </Link>
                  <h3>
                    {s.stale
                      ? `Sensor ${r.kind.toLowerCase()} usang. ${hasFieldVerification(r) ? `Hasil lapangan ${fillLevel(r)}%.` : `Pembacaan terakhir ${r.fill}%.`}`
                      : `${r.kind} ${fillLevel(r)}%. Periksa jadwal angkut.`}
                  </h3>
                  <p>
                    Diukur {stamp(r.measuredAt)} · {age(r, now)} menit lalu
                  </p>
                  <div className="inline-badges">
                    <Badge tone={s.stale ? "neutral" : "amber"}>
                      {s.stale ? "Data usang" : "Kapasitas melewati ambang"}
                    </Badge>
                    <span>
                      {job?.acknowledged ? "Sudah diakui" : "Belum diakui"}
                    </span>
                    <strong>{job?.status || "Belum ada pekerjaan"}</strong>
                  </div>
                  {job?.schedule && (
                    <p>
                      {job.owner} · {job.schedule.replace("T", " ")} WIB
                    </p>
                  )}
                  <div className="alert-actions">
                    {editable && (
                      <>
                        {!job && (
                          <button
                            className="button"
                            onClick={() => open("ack", r)}
                          >
                            Akui / usulkan angkut
                          </button>
                        )}
                        {job &&
                          role === "admin" &&
                          job.status === "Perlu diperiksa" && (
                            <button
                              className="button primary"
                              onClick={() => open("schedule", r)}
                            >
                              Tetapkan jadwal
                            </button>
                          )}
                        {job?.status === "Dijadwalkan" && (
                          <button
                            className="button"
                            onClick={() => open("start", r)}
                          >
                            Mulai pengangkutan
                          </button>
                        )}
                        {job?.status === "Dalam pengangkutan" && (
                          <button
                            className="button"
                            onClick={() => open("finish", r)}
                          >
                            Catat hasil angkut
                          </button>
                        )}
                        <button
                          className="text-link"
                          onClick={() => open("verify", r)}
                        >
                          Catat verifikasi wadah
                        </button>
                      </>
                    )}
                    <button
                      className="text-link"
                      onClick={() => open("notification", r)}
                    >
                      Preview notifikasi
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!list.length && (
          <Empty title="Tidak ada peringatan aktif">
            Tidak ada wadah di atas ambang atau data usang pada fasilitas
            terpilih.
          </Empty>
        )}
      </Panel>
      <Panel
        title="Riwayat pekerjaan angkut"
        subtitle="Pekerjaan tetap tercatat setelah peringatan teratasi"
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID pekerjaan</th>
                <th>Fasilitas</th>
                <th>Status pekerjaan</th>
                <th>Hasil / catatan</th>
              </tr>
            </thead>
            <tbody>
              {state.jobs
                .filter((j) => ids.includes(j.facilityId))
                .map((j) => (
                  <tr key={j.id}>
                    <td>{j.id}</td>
                    <td>
                      {
                        state.facilities.find((f) => f.id === j.facilityId)
                          ?.name
                      }
                    </td>
                    <td>{j.status}</td>
                    <td>{j.note || "Belum ada catatan hasil"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!state.jobs.some((j) => ids.includes(j.facilityId)) && (
          <Empty title="Belum ada pekerjaan angkut">
            Usulkan tindak lanjut dari salah satu peringatan.
          </Empty>
        )}
      </Panel>
      {dialog && (
        <Dialog
          title={
            dialog.kind === "notification"
              ? "Preview notifikasi simulasi"
              : dialog.kind === "verify"
                ? "Verifikasi kondisi wadah"
                : dialog.kind === "schedule"
                  ? "Tetapkan jadwal angkut"
                  : dialog.kind === "finish"
                    ? "Catat hasil pengangkutan"
                    : dialog.kind === "start"
                      ? "Mulai pengangkutan"
                      : "Akui peringatan dan usulkan angkut"
          }
          onClose={() => setDialog(null)}
        >
          {dialog.kind === "notification" ? (
            <>
              <p>
                <strong>
                  {
                    state.facilities.find(
                      (f) => f.id === dialog.reading.facilityId,
                    )?.name
                  }
                </strong>
              </p>
              <blockquote>
                {dialog.reading.kind} {fillLevel(dialog.reading)}%. Data
                terakhir {age(dialog.reading, now)} menit lalu. Periksa
                fasilitas dan jadwal angkut.
              </blockquote>
              <p className="notice">
                Preview Telegram / email. Tidak ada pesan yang dikirim.
              </p>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act();
              }}
            >
              <p>
                {
                  state.facilities.find(
                    (f) => f.id === dialog.reading.facilityId,
                  )?.name
                }{" "}
                · {dialog.reading.kind} {fillLevel(dialog.reading)}% terakhir
              </p>
              {dialog.kind === "schedule" && (
                <>
                  <label>
                    Penanggung jawab
                    <input
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                    />
                  </label>
                  <label>
                    Jadwal (WIB)
                    <input
                      type="datetime-local"
                      value={schedule}
                      onInput={(e) => setSchedule(e.currentTarget.value)}
                      onChange={(e) => setSchedule(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setSchedule(day() + "T18:00")}
                  >
                    Gunakan jadwal demo hari ini pukul 18.00 WIB
                  </button>
                </>
              )}
              {dialog.kind === "verify" && (
                <label>
                  Hasil keterisian lapangan (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={fill}
                    onChange={(e) => setFill(e.target.value)}
                  />
                </label>
              )}
              <label>
                {dialog.kind === "finish" || dialog.kind === "verify"
                  ? "Hasil pemeriksaan / pengangkutan (wajib)"
                  : "Catatan tindak lanjut (opsional)"}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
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
                  onClick={() => setDialog(null)}
                >
                  Batal
                </button>
                <button className="button primary">
                  Simpan{" "}
                  {dialog.kind === "verify" ? "verifikasi" : "tindak lanjut"}
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
