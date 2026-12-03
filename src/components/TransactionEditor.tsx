import { useState } from "react";
import { canEdit, num, parseWeight, stamp, type Transaction } from "../domain";
import { useStore } from "../store";
import { Badge, Dialog } from "./ui";
export function TransactionEditor({
  tx,
  onClose,
}: {
  tx: Transaction;
  onClose: () => void;
}) {
  const { state, role, update } = useStore(),
    [gross, setGross] = useState(String(tx.gross ?? "").replace(".", ",")),
    [tare, setTare] = useState(String(tx.tare ?? "").replace(".", ",")),
    [directNet, setNet] = useState(String(tx.net).replace(".", ",")),
    [reason, setReason] = useState(""),
    [error, setError] = useState("");
  const editable = canEdit(role, tx.facilityId),
    net =
      tx.gross === null
        ? parseWeight(directNet)
        : parseWeight(gross) - parseWeight(tare);
  const save = () => {
    if (!editable) return;
    if (!reason.trim()) {
      setError("Alasan koreksi wajib diisi.");
      return;
    }
    if (!Number.isFinite(net) || net <= 0) {
      setError(
        "Netto harus lebih dari 0 kg. Gunakan koma desimal, tanpa pemisah ribuan.",
      );
      return;
    }
    const after = {
      ...tx,
      gross: tx.gross === null ? null : parseWeight(gross),
      tare: tx.tare === null ? null : parseWeight(tare),
      net,
      verified: false,
    };
    update((s) => ({
      ...s,
      transactions: s.transactions.map((t) => (t.id === tx.id ? after : t)),
      audits: [
        {
          id: crypto.randomUUID(),
          target: tx.id,
          before: `Bruto ${tx.gross ?? "-"}; tara ${tx.tare ?? "-"}; netto ${tx.net} kg`,
          after: `Bruto ${after.gross ?? "-"}; tara ${after.tare ?? "-"}; netto ${net} kg`,
          reason,
          at: new Date().toISOString(),
          role,
        },
        ...s.audits,
      ],
    }));
    onClose();
  };
  return (
    <Dialog title="Periksa catatan timbang" onClose={onClose}>
      <p className="muted">
        {tx.id} · {stamp(tx.createdAt)}
      </p>
      <p>
        <strong>{num(tx.net)} kg</strong> · {tx.source}
      </p>
      <Badge tone={tx.verified ? "green" : "amber"}>
        {tx.verified ? "Terverifikasi" : "Perlu verifikasi"}
      </Badge>
      {editable && (
        <>
          <div className="form-two">
            {tx.gross === null ? (
              <label>
                Netto (kg)
                <input
                  inputMode="decimal"
                  value={directNet}
                  onChange={(e) => setNet(e.target.value)}
                />
              </label>
            ) : (
              <>
                <label>
                  Bruto (kg)
                  <input
                    inputMode="decimal"
                    value={gross}
                    onChange={(e) => setGross(e.target.value)}
                  />
                </label>
                <label>
                  Tara (kg)
                  <input
                    inputMode="decimal"
                    value={tare}
                    onChange={(e) => setTare(e.target.value)}
                  />
                </label>
              </>
            )}
          </div>
          <label>
            Alasan koreksi
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="field-error">
              {error}
            </p>
          )}
          <div className="form-actions">
            {!tx.verified && (
              <button
                className="button"
                onClick={() => {
                  update((s) => ({
                    ...s,
                    transactions: s.transactions.map((t) =>
                      t.id === tx.id ? { ...t, verified: true } : t,
                    ),
                    audits: [
                      {
                        id: crypto.randomUUID(),
                        target: tx.id,
                        before: "Perlu verifikasi",
                        after: "Terverifikasi",
                        reason: "Catatan timbang diperiksa",
                        at: new Date().toISOString(),
                        role,
                      },
                      ...s.audits,
                    ],
                  }));
                  onClose();
                }}
              >
                Verifikasi catatan asli
              </button>
            )}
            <button className="button primary" onClick={save}>
              Simpan koreksi
            </button>
          </div>
        </>
      )}
      <h3 className="history-heading">Riwayat perubahan</h3>
      <div className="audit-list">
        {state.audits
          .filter((a) => a.target === tx.id)
          .map((a) => (
            <article key={a.id}>
              <strong>{a.reason}</strong>
              <p>
                {a.before} menjadi {a.after}
              </p>
              <small>
                {stamp(a.at)} · {a.role}
              </small>
            </article>
          ))}
        {!state.audits.some((a) => a.target === tx.id) && (
          <p className="muted">Belum ada koreksi atau verifikasi tercatat.</p>
        )}
      </div>
    </Dialog>
  );
}
