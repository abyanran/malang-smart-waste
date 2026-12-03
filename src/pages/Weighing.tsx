import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import {
  canEdit,
  day,
  flowLabels,
  num,
  parseWeight,
  type Flow,
  type Transaction,
} from "../domain";
import { Badge, Empty, Icon, Panel } from "../components/ui";
function readDraft() {
  try {
    const value = JSON.parse(sessionStorage.getItem("msw-weigh-draft") || "{}");
    if (!value || typeof value !== "object") return {};
    const draft: Record<string, string | boolean> = {};
    for (const key of [
      "facility",
      "category",
      "container",
      "gross",
      "tare",
      "netInput",
      "date",
      "time",
      "reference",
      "note",
      "source",
    ])
      if (typeof value[key] === "string") draft[key] = value[key];
    if (["masuk", "material", "residu"].includes(value.flow))
      draft.flow = value.flow;
    if (typeof value.direct === "boolean") draft.direct = value.direct;
    return draft as Record<string, any>;
  } catch {
    return {};
  }
}
export default function Weighing() {
  const { state, role, addTransaction } = useStore(),
    [params] = useSearchParams();
  const [draft] = useState(readDraft);
  const submitted = useRef(false);
  const [facility, setFacility] = useState(
      role === "operator"
        ? "F01"
        : params.get("fasilitas") || draft.facility || "",
    ),
    [flow, setFlow] = useState<Flow>(draft.flow ?? "masuk"),
    [category, setCategory] = useState(draft.category ?? "Campuran"),
    [container, setContainer] = useState(draft.container ?? ""),
    [gross, setGross] = useState(draft.gross ?? ""),
    [tare, setTare] = useState(draft.tare ?? ""),
    [direct, setDirect] = useState(draft.direct ?? false),
    [netInput, setNetInput] = useState(draft.netInput ?? ""),
    [date, setDate] = useState(draft.date ?? day()),
    [time, setTime] = useState(draft.time ?? "10:30"),
    [reference, setReference] = useState(draft.reference ?? ""),
    [note, setNote] = useState(draft.note ?? ""),
    [source, setSource] = useState(
      draft.source ?? "Input manual dari indikator timbang",
    ),
    [review, setReview] = useState(false),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [saved, setSaved] = useState(""),
    [busy, setBusy] = useState(false);
  const net = direct
      ? parseWeight(netInput)
      : parseWeight(gross) - parseWeight(tare),
    selected = state.facilities.find((f) => f.id === facility);
  useEffect(() => {
    if (role === "operator") setFacility("F01");
  }, [role]);
  useEffect(() => {
    try {
      if (saved) {
        sessionStorage.removeItem("msw-weigh-draft");
        return;
      }
      sessionStorage.setItem(
        "msw-weigh-draft",
        JSON.stringify({
          facility,
          flow,
          category,
          container,
          gross,
          tare,
          direct,
          netInput,
          date,
          time,
          reference,
          note,
          source,
        }),
      );
    } catch {}
  }, [
    facility,
    flow,
    category,
    container,
    gross,
    tare,
    direct,
    netInput,
    date,
    time,
    reference,
    note,
    source,
    saved,
  ]);
  if (role === "reader")
    return (
      <Empty title="Mode baca-saja">
        Pencatatan tersedia bagi admin DLH dan operator fasilitas melalui
        pemilih peran demo.
      </Empty>
    );
  const validate = () => {
    const e: Record<string, string> = {};
    if (!selected) e.facility = "Pilih fasilitas terlebih dahulu.";
    else if (!canEdit(role, facility))
      e.facility = "Operator hanya dapat mencatat fasilitas tugas.";
    if (!Number.isFinite(net) || net <= 0)
      e.weight =
        "Berat bersih harus lebih dari 0 kg. Gunakan koma untuk desimal, tanpa pemisah ribuan.";
    if (
      !direct &&
      (!Number.isFinite(parseWeight(tare)) || parseWeight(tare) < 0)
    )
      e.weight = "Isi tara dengan angka 0 atau lebih.";
    if (!date || !time) e.date = "Isi tanggal dan waktu transaksi.";
    if (flow === "residu" && !reference.trim())
      e.reference = "Referensi angkutan wajib untuk pencocokan WIS.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const save = () => {
    if (submitted.current || busy || saved || !validate()) return;
    submitted.current = true;
    setBusy(true);
    const id = "TX-DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    const tx: Transaction = {
      id,
      facilityId: facility,
      date,
      time,
      flow,
      category,
      container,
      gross: direct ? null : parseWeight(gross),
      tare: direct ? null : parseWeight(tare),
      net,
      source: direct ? "Input netto manual" : source,
      reference: reference.trim(),
      note,
      verified: false,
      createdAt: new Date().toISOString(),
    };
    if (addTransaction(tx)) {
      setSaved(id);
      setReview(false);
    }
    if (!canEdit(role, facility)) submitted.current = false;
    setBusy(false);
  };
  const reset = () => {
    submitted.current = false;
    setSaved("");
    setReview(false);
    setGross("");
    setTare("");
    setNetInput("");
    setReference("");
    setNote("");
  };
  return (
    <>
      <div className="page-title">
        <div>
          <p className="eyebrow">Pencatatan petugas</p>
          <h1>Catat penimbangan</h1>
          <p>Massa dicatat dalam kilogram dari timbangan atau input manual.</p>
        </div>
        <Badge tone="neutral">
          {role === "operator" ? "Operator · Pilot 01" : "Admin DLH"}
        </Badge>
      </div>
      {saved ? (
        <section className="saved-panel">
          <span className="saved-icon">
            <Icon name="check" size={30} />
          </span>
          <h2>Penimbangan tersimpan</h2>
          <p>
            Nomor catatan <strong>{saved}</strong>
          </p>
          <div className="saved-summary">
            <span>{selected?.name}</span>
            <strong>{num(net)} kg</strong>
            <span>{flowLabels[flow]}</span>
          </div>
          <p>Simulasi tersimpan di perangkat ini. Data belum dikirim ke WIS.</p>
          <div className="form-actions">
            <Link className="button" to={`/fasilitas/${facility}`}>
              Periksa detail fasilitas
            </Link>
            <Link className="button" to={`/neraca?fasilitas=${facility}`}>
              Periksa neraca
            </Link>
            <button className="button primary" onClick={reset}>
              Catat timbang berikutnya
            </button>
          </div>
        </section>
      ) : (
        <div className="weigh-layout">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (validate()) setReview(true);
            }}
            className="weigh-form"
          >
            <section className="form-section">
              <div className="section-heading">
                <span className="step-number">1</span>
                <div>
                  <h2>Fasilitas dan aliran material</h2>
                  <p>Pastikan lokasi dan jenis transaksi sesuai penimbangan.</p>
                </div>
              </div>
              <label>
                Fasilitas
                <select
                  value={facility}
                  disabled={role === "operator" || review}
                  onChange={(e) => setFacility(e.target.value)}
                  aria-invalid={!!errors.facility}
                >
                  <option value="">Pilih fasilitas</option>
                  {state.facilities
                    .filter((f) => role !== "operator" || f.id === "F01")
                    .map((f) => (
                      <option value={f.id} key={f.id}>
                        {f.name}
                      </option>
                    ))}
                </select>
                {errors.facility && (
                  <span className="field-error">{errors.facility}</span>
                )}
              </label>
              <fieldset disabled={review}>
                <legend>Jenis transaksi</legend>
                <div className="flow-options">
                  {Object.entries(flowLabels).map(([key, label]) => (
                    <label
                      className={`flow-option ${flow === key ? "selected" : ""}`}
                      key={key}
                    >
                      <input
                        type="radio"
                        name="flow"
                        checked={flow === key}
                        onChange={() => {
                          setFlow(key as Flow);
                          setCategory(
                            key === "residu"
                              ? "Residu"
                              : key === "material"
                                ? "Material terpilah"
                                : "Campuran",
                          );
                        }}
                      />
                      <Icon
                        name={
                          key === "residu"
                            ? "truck"
                            : key === "material"
                              ? "balance"
                              : "scale"
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="form-two">
                <label>
                  Kategori material
                  <select
                    value={category}
                    disabled={review}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {[
                      "Campuran",
                      "Organik",
                      "Anorganik",
                      "Material terpilah",
                      "Residu",
                    ].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Wadah terkait
                  <select
                    value={container}
                    disabled={review}
                    onChange={(e) => setContainer(e.target.value)}
                  >
                    <option value="">Tidak terkait wadah</option>
                    <option>Organik</option>
                    <option>Anorganik</option>
                    <option>Residu</option>
                  </select>
                </label>
              </div>
            </section>
            <section className="form-section">
              <div className="section-heading">
                <span className="step-number">2</span>
                <div>
                  <h2>Hasil penimbangan</h2>
                  <p>Gunakan koma untuk desimal. Contoh 1250,5 kg.</p>
                </div>
              </div>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={direct}
                  disabled={review}
                  onChange={(e) => setDirect(e.target.checked)}
                />
                Catat netto langsung dari input manual
              </label>
              {direct ? (
                <label>
                  Berat bersih / netto (kg)
                  <input
                    inputMode="decimal"
                    placeholder="0"
                    value={netInput}
                    disabled={review}
                    onChange={(e) => setNetInput(e.target.value)}
                  />
                </label>
              ) : (
                <>
                  <div className="form-two">
                    <label>
                      Berat bruto (kg)
                      <input
                        inputMode="decimal"
                        placeholder="Contoh 1040"
                        value={gross}
                        disabled={review}
                        onChange={(e) => setGross(e.target.value)}
                      />
                    </label>
                    <label>
                      Tara wadah (kg)
                      <input
                        inputMode="decimal"
                        placeholder="Contoh 40"
                        value={tare}
                        disabled={review}
                        onChange={(e) => setTare(e.target.value)}
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    className="text-link"
                    disabled={review}
                    onClick={() => {
                      setGross("1040");
                      setTare("40");
                      setSource("Contoh timbangan simulasi");
                    }}
                  >
                    Gunakan contoh bruto 1.040 kg dan tara 40 kg
                  </button>
                  <label>
                    Sumber pencatatan
                    <select
                      disabled={review}
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                    >
                      <option>Input manual dari indikator timbang</option>
                      <option>Contoh timbangan simulasi</option>
                    </select>
                  </label>
                </>
              )}
              {errors.weight && (
                <p className="field-error" role="alert">
                  {errors.weight}
                </p>
              )}
              <div className="net-result">
                <span>Berat bersih / netto</span>
                <strong>
                  {Number.isFinite(net) && net >= 0 ? num(net) : "0"}{" "}
                  <small>kg</small>
                </strong>
              </div>
            </section>
            <section className="form-section">
              <div className="section-heading">
                <span className="step-number">3</span>
                <div>
                  <h2>Waktu dan referensi</h2>
                  <p>Waktu transaksi menggunakan WIB.</p>
                </div>
              </div>
              <div className="form-two">
                <label>
                  Tanggal
                  <input
                    type="date"
                    value={date}
                    disabled={review}
                    onInput={(e) => setDate(e.currentTarget.value)}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label>
                  Waktu (WIB)
                  <input
                    type="time"
                    value={time}
                    disabled={review}
                    onInput={(e) => setTime(e.currentTarget.value)}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
              </div>
              {errors.date && <p className="field-error">{errors.date}</p>}
              {flow === "residu" && (
                <label>
                  Referensi angkutan
                  <input
                    placeholder="Contoh ANG-20261203-01"
                    value={reference}
                    disabled={review}
                    onChange={(e) => setReference(e.target.value)}
                  />
                  {errors.reference && (
                    <span className="field-error">{errors.reference}</span>
                  )}
                </label>
              )}
              <label>
                Catatan <span className="muted">(opsional)</span>
                <textarea
                  rows={3}
                  value={note}
                  disabled={review}
                  placeholder="Kondisi penimbangan atau informasi tambahan"
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </section>
            {!review && (
              <div className="form-actions">
                <span className="muted">
                  Draf otomatis disimpan dalam tab browser ini, jika penyimpanan
                  tersedia.
                </span>
                <button className="button primary" type="submit">
                  Periksa ringkasan
                </button>
              </div>
            )}
          </form>
          <aside className="weigh-aside">
            <Panel
              title={
                review ? "Periksa sebelum menyimpan" : "Ringkasan penimbangan"
              }
              subtitle="Catatan simulasi"
            >
              <dl className="summary-lines">
                <div>
                  <dt>Fasilitas</dt>
                  <dd>{selected?.name || "Belum dipilih"}</dd>
                </div>
                <div>
                  <dt>Jenis transaksi</dt>
                  <dd>{flowLabels[flow]}</dd>
                </div>
                <div>
                  <dt>Sumber</dt>
                  <dd>{direct ? "Input netto manual" : source}</dd>
                </div>
                <div>
                  <dt>Berat bersih</dt>
                  <dd className="big-number">
                    {Number.isFinite(net) && net > 0 ? num(net) : "0"} kg
                  </dd>
                </div>
                <div>
                  <dt>Status setelah simpan</dt>
                  <dd>Perlu verifikasi</dd>
                </div>
              </dl>
              {review ? (
                <>
                  <p className="notice">
                    Periksa lokasi, arus material, dan massa. Data akan masuk ke
                    neraca periode terkait.
                  </p>
                  <button
                    className="button primary full"
                    disabled={busy || !!saved}
                    onClick={save}
                  >
                    Simpan penimbangan
                  </button>
                  <button
                    className="button full"
                    onClick={() => setReview(false)}
                  >
                    Kembali mengubah isian
                  </button>
                </>
              ) : (
                <p className="caption">
                  <Icon name="info" size={16} /> Keterisian sensor tidak
                  digunakan untuk menghitung berat.
                </p>
              )}
            </Panel>
          </aside>
        </div>
      )}
    </>
  );
}
