import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  dateLabel,
  num,
  offsetDay,
  periodBalance,
  type State,
} from "../domain";
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    facility: (
      <>
        <path d="M3 21V8l6 3V4h8v7l4-3v13H3Z" />
        <path d="M7 16v2m5-2v2m5-2v2" />
      </>
    ),
    scale: (
      <>
        <path d="M12 3v18M5 21h14M4 7h16M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z" />
      </>
    ),
    balance: (
      <>
        <path d="M4 3h16v18H4zM8 7h8M8 12h3m3 0h2M8 17h3m3 0h2" />
      </>
    ),
    alert: (
      <>
        <path d="m12 3 10 18H2L12 3Z" />
        <path d="M12 9v5m0 3v.1" />
      </>
    ),
    device: (
      <>
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4M10 10h4v4h-4z" />
      </>
    ),
    report: (
      <>
        <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7" />
      </>
    ),
    settings: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
        <circle cx="8" cy="6" r="2" />
        <circle cx="16" cy="12" r="2" />
        <circle cx="10" cy="18" r="2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
    pin: (
      <>
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    chevron: <path d="m9 5 7 7-7 7" />,
    refresh: (
      <>
        <path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4m10-4v4M3 10h18" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-3a8 8 0 0 1 16 0v3" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6m0-10v.1" />
      </>
    ),
    truck: (
      <>
        <path d="M2 6h12v11H2zM14 10h4l4 4v3h-8" />
        <circle cx="6" cy="18" r="2" />
        <circle cx="18" cy="18" r="2" />
      </>
    ),
    print: (
      <>
        <path d="M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6z" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.info}
    </svg>
  );
}
export function Badge({
  tone = "green",
  children,
}: {
  tone?: string;
  children: ReactNode;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty({
  title = "Tidak ada data",
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Icon name="report" size={28} />
      <h3>{title}</h3>
      <div className="empty-description">{children}</div>
    </div>
  );
}
export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    ref.current?.showModal();
    return () => {
      previous?.focus();
    };
  }, []);
  return (
    <dialog ref={ref} onCancel={onClose} aria-labelledby="dialog-title">
      <div className="dialog-head">
        <h2 id="dialog-title">{title}</h2>
        <button
          className="icon-button"
          aria-label="Tutup dialog"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Trend({
  state,
  ids,
  start,
  end,
}: {
  state: State;
  ids: string[];
  start: string;
  end: string;
}) {
  const days = [];
  for (
    let d = start === end ? offsetDay(start, -6) : start;
    d <= end;
    d = offsetDay(d, 1)
  )
    days.push(d);
  const selected = days.slice(-14),
    data = selected.map((d) => periodBalance(state, ids, d, d));
  const max = Math.max(
    1,
    ...data.flatMap((d) => [d.incoming, d.material, d.residue]),
  );
  const labels = ["Sampah masuk", "Material keluar", "Residu keluar"];
  const colors = ["#245c47", "#83a995", "#b78242"];
  return (
    <div className="trend">
      <div className="chart-legend">
        {labels.map((label, i) => (
          <span key={label}>
            <i style={{ background: colors[i] }} />
            {label}
          </span>
        ))}
        <small>kg / hari</small>
      </div>
      <svg
        viewBox="0 0 720 200"
        role="img"
        aria-label={`Tren massa ${dateLabel(selected[0])} sampai ${dateLabel(end)}. ${data.map((d, i) => `${dateLabel(selected[i], true)}: masuk ${d.incoming} kg, material ${d.material} kg, residu ${d.residue} kg`).join(". ")}`}
      >
        {[0, 0.5, 1].map((n, i) => (
          <g key={i}>
            <line
              x1="48"
              y1={155 - n * 130}
              x2="708"
              y2={155 - n * 130}
              stroke="#e6eae6"
              strokeDasharray="3 5"
            />
            <text x="0" y={159 - n * 130}>
              {num(Math.round(max * n))}
            </text>
          </g>
        ))}
        {(["incoming", "material", "residue"] as const).map((key, k) => (
          <g key={key}>
            <polyline
              points={data
                .map(
                  (d, i) =>
                    `${48 + (i * 660) / Math.max(1, data.length - 1)},${155 - (d[key] / max) * 130}`,
                )
                .join(" ")}
              fill="none"
              stroke={colors[k]}
              strokeWidth={k === 0 ? 3 : 2}
            />
            {data.map((d, i) => (
              <circle
                key={i}
                cx={48 + (i * 660) / Math.max(1, data.length - 1)}
                cy={155 - (d[key] / max) * 130}
                r="3"
                fill={colors[k]}
                tabIndex={0}
              >
                <title>
                  {dateLabel(selected[i], true)} · {labels[k]}: {num(d[key])} kg
                </title>
              </circle>
            ))}
          </g>
        ))}
        {selected.map(
          (d, i) =>
            (i % Math.ceil(selected.length / 6) === 0 ||
              i === selected.length - 1) && (
              <text
                key={d}
                x={48 + (i * 660) / Math.max(1, data.length - 1)}
                y="188"
                textAnchor={i === selected.length - 1 ? "end" : "middle"}
              >
                {dateLabel(d, true)}
              </text>
            ),
        )}
      </svg>
      <p className="caption">
        {dateLabel(selected[0], true)} sampai {dateLabel(end, true)}. Massa
        berasal dari transaksi timbang, terpisah dari keterisian sensor.
      </p>
    </div>
  );
}
export function DownloadButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="button" onClick={onClick}>
      <Icon name="download" size={17} />
      Ekspor CSV
    </button>
  );
}
export function FacilityLink({ id, name }: { id: string; name: string }) {
  return (
    <Link className="facility-link" to={`/fasilitas/${id}`}>
      {name}
      <Icon name="chevron" size={16} />
    </Link>
  );
}
