import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useStore } from "./store";
import { useFilters } from "./filters";
import { day, dateLabel, isCapacityAlert, type Role } from "./domain";
import { Badge, Dialog, Empty, Icon } from "./components/ui";
import Overview from "./pages/Overview";
import { Facilities, FacilityDetail } from "./pages/Facilities";
import Weighing from "./pages/Weighing";
import Balance from "./pages/Balance";
import FollowUp from "./pages/FollowUp";
import Devices from "./pages/Devices";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
const nav = [
  ["/", "overview", "Ringkasan"],
  ["/fasilitas", "facility", "Fasilitas"],
  ["/timbang", "scale", "Penimbangan"],
  ["/neraca", "balance", "Neraca material"],
  ["/tindak-lanjut", "alert", "Tindak lanjut"],
  ["/perangkat", "device", "Perangkat"],
  ["/laporan", "report", "Laporan & WIS"],
];
export default function App() {
  const { state, role, setRole, reset, storageError, scenario, setScenario } =
      useStore(),
    filters = useFilters(),
    location = useLocation(),
    [mobile, setMobile] = useState(false),
    [demo, setDemo] = useState(false),
    [confirmReset, setConfirmReset] = useState(false),
    [narrow, setNarrow] = useState(
      window.matchMedia("(max-width:767px)").matches,
    );
  useEffect(() => {
    const mq = window.matchMedia("(max-width:767px)");
    const change = () => setNarrow(mq.matches);
    mq.addEventListener("change", change);
    return () => mq.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!mobile) return;
    const previous = document.activeElement as HTMLElement;
    document.querySelector<HTMLElement>(".sidebar a")?.focus();
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobile(false);
    };
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("keydown", close);
      previous?.focus();
    };
  }, [mobile]);
  useEffect(() => {
    setMobile(false);
    window.scrollTo(0, 0);
    document.title =
      (location.pathname === "/pengaturan"
        ? "Konfigurasi"
        : nav.find(
            ([url]) => url !== "/" && location.pathname.startsWith(url),
          )?.[2] || "Ringkasan") + " | Malang Smart Waste";
  }, [location.pathname]);
  return (
    <>
      <a className="skip-link" href="#main">
        Lewati navigasi
      </a>
      <aside
        inert={narrow && !mobile}
        className={`sidebar ${mobile ? "open" : ""}`}
      >
        <Link className="brand" to="/">
          <span className="brand-symbol">
            <Icon name="facility" size={28} />
          </span>
          <span>
            Malang<strong>Smart Waste</strong>
          </span>
        </Link>
        <div className="workspace-label">Operasional fasilitas hulu</div>
        <nav aria-label="Navigasi utama">
          {nav
            .filter(([url]) => role !== "reader" || url !== "/timbang")
            .map(([url, icon, label]) => (
              <NavLink key={url} to={url} end={url === "/"}>
                <Icon name={icon} />
                <span>{label}</span>
                {url === "/tindak-lanjut" && (
                  <span className="nav-count">
                    {
                      state.readings.filter(
                        (r) =>
                          filters.ids.includes(r.facilityId) &&
                          isCapacityAlert(r, state.config.threshold),
                      ).length
                    }
                  </span>
                )}
              </NavLink>
            ))}
        </nav>
        <div className="sidebar-bottom">
          {role === "admin" && (
            <NavLink to="/pengaturan">
              <Icon name="settings" />
              <span>Konfigurasi</span>
            </NavLink>
          )}
          <button onClick={() => setDemo(true)}>
            <Icon name="info" />
            <span>Panduan dan skenario demo</span>
          </button>
          <div className="sidebar-note">
            <span className="status-mark" />
            Prototipe · Data simulasi<p>6 fasilitas pilot Kota Malang</p>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-scrim"
          aria-label="Tutup navigasi"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              aria-label="Buka navigasi"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <Icon name="menu" />
            </button>
            <span className="topbar-context">
              Dinas Lingkungan Hidup <span>/ Kota Malang</span>
            </span>
            <Badge tone="neutral">Data simulasi</Badge>
          </div>
          <label className="role-select">
            <span className="role-avatar">
              <Icon name="user" size={17} />
            </span>
            <span>
              <small>Peran demo</small>
              <select
                aria-label="Peran demo"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
              >
                <option value="admin">Admin DLH</option>
                <option value="operator">Operator · Pilot 01</option>
                <option value="reader">Baca-saja</option>
              </select>
            </span>
          </label>
        </header>
        <div className="filterbar">
          <span className="filter-title">
            <Icon name="calendar" size={17} />
            {dateLabel(filters.date)}
          </span>
          <div className="global-filters">
            <label>
              <span className="sr-only">Filter fasilitas</span>
              <select
                aria-label="Filter fasilitas"
                value={filters.facility}
                disabled={role === "operator"}
                onChange={(e) => filters.setFacility(e.target.value)}
              >
                <option value="all">Semua fasilitas</option>
                {state.facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Periode</span>
              <select
                aria-label="Periode"
                value={filters.period}
                onChange={(e) => filters.setPeriod(e.target.value)}
              >
                <option value="day">Harian</option>
                <option value="week">7 hari</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Tanggal akhir periode</span>
              <input
                aria-label="Tanggal akhir periode"
                type="date"
                value={filters.date}
                onInput={(e) => {
                  if (e.currentTarget.value)
                    filters.setDate(e.currentTarget.value);
                }}
                onChange={(e) => {
                  if (e.target.value) filters.setDate(e.target.value);
                }}
              />
            </label>
          </div>
        </div>
        <main id="main" tabIndex={-1}>
          {storageError && (
            <div role="alert" className="notice error">
              {storageError}
            </div>
          )}
          {scenario === "load-fail" ? (
            <Empty title="Data simulasi gagal dimuat">
              <p>Data terakhir tetap tersimpan di perangkat.</p>
              <button
                className="button primary"
                onClick={() => setScenario("normal")}
              >
                Ulangi pemuatan
              </button>
            </Empty>
          ) : scenario === "empty" ? (
            <Empty title="Tidak ada data pada skenario ini">
              <p>Data tersimpan tidak dihapus.</p>
              <button
                className="button primary"
                onClick={() => setScenario("normal")}
              >
                Kembali ke data demo
              </button>
            </Empty>
          ) : (
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/fasilitas" element={<Facilities />} />
              <Route path="/fasilitas/:id" element={<FacilityDetail />} />
              <Route path="/timbang" element={<Weighing />} />
              <Route path="/neraca" element={<Balance />} />
              <Route path="/tindak-lanjut" element={<FollowUp />} />
              <Route path="/perangkat" element={<Devices />} />
              <Route path="/laporan" element={<Reports />} />
              <Route path="/pengaturan" element={<Settings />} />
              <Route
                path="*"
                element={
                  <Empty title="Halaman tidak ditemukan">
                    <Link className="button" to="/">
                      Buka ringkasan
                    </Link>
                  </Empty>
                }
              />
            </Routes>
          )}
          <footer className="main-footer">
            <span>Malang Smart Waste</span>
            <span>
              Data simulasi untuk demonstrasi. Bukan laporan operasional resmi.
            </span>
          </footer>
        </main>
      </div>
      {demo && (
        <Dialog
          title="Panduan dan skenario demo"
          onClose={() => setDemo(false)}
        >
          <p>
            Prototipe pemantauan fasilitas pengolahan sampah hulu Kota Malang.
            Peran dan akses disimulasikan di browser.
          </p>
          <ol className="demo-steps">
            <li>Buka TPS 3R Pilot 01 dengan residu 86%.</li>
            <li>
              Akui peringatan, usulkan dan jadwalkan angkut sebagai admin.
            </li>
            <li>
              Pilih peran Operator, catat penimbangan residu dengan referensi
              angkutan.
            </li>
            <li>
              Periksa neraca, verifikasi catatan, lalu simulasikan pencocokan
              WIS.
            </li>
          </ol>
          <label>
            Skenario pengujian
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
            >
              <option value="normal">Normal</option>
              <option value="load-fail">Gagal memuat</option>
              <option value="empty">Data kosong</option>
              <option value="wis-fail">Sinkronisasi WIS gagal</option>
            </select>
          </label>
          <p className="caption">
            Skenario tidak menghapus data. Perubahan demo disimpan melalui local
            storage pada browser ini. Tidak ada autentikasi server, integrasi
            IoT, atau pesan sungguhan.
          </p>
          {role === "admin" && (
            <button
              className="button danger"
              onClick={() => {
                setDemo(false);
                setConfirmReset(true);
              }}
            >
              Reset data demo
            </button>
          )}
          <button
            className="button"
            onClick={() => {
              filters.setDate(day());
              setDemo(false);
            }}
          >
            Gunakan tanggal hari ini
          </button>
        </Dialog>
      )}
      {confirmReset && (
        <Dialog title="Reset data demo?" onClose={() => setConfirmReset(false)}>
          <p>
            Semua transaksi, koreksi, dan pekerjaan angkut lokal akan diganti
            dengan data simulasi awal. File sumber proposal dan workbook tidak
            berubah.
          </p>
          <div className="form-actions">
            <button className="button" onClick={() => setConfirmReset(false)}>
              Batal
            </button>
            <button
              className="button danger"
              onClick={() => {
                if (role === "admin") {
                  reset();
                  filters.setDate(day());
                  setConfirmReset(false);
                }
              }}
            >
              Reset perubahan lokal
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
