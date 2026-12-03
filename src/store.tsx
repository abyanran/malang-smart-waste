import { Store } from "./contexts";
import { useState, useEffect, type ReactNode } from "react";
import { createSeed } from "./seed";
import { validState } from "./validation";
import {
  canEdit,
  saveTransaction,
  type State,
  type Role,
  type Transaction,
} from "./domain";
const KEY = "malang-smart-waste:v1";
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (validState(s)) return { state: s as State, error: "" };
      return {
        state: createSeed(),
        error: "Versi atau isi data lokal tidak sesuai. Data awal dimuat.",
      };
    }
  } catch {
    return {
      state: createSeed(),
      error: "Data lokal tidak dapat dibaca. Data awal dimuat.",
    };
  }
  return { state: createSeed(), error: "" };
}
const initial = load();
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial.state),
    [role, setRoleState] = useState<Role>("admin"),
    [storageError, setError] = useState(initial.error),
    [now, setNow] = useState(Date.now()),
    [scenario, setScenario] = useState("normal");
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      setError(
        "Penyimpanan perangkat gagal. Perubahan hanya tersedia selama halaman ini terbuka.",
      );
    }
  }, [state]);
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(i);
  }, []);
  const update = (fn: (s: State) => State) => setState(fn);
  const setRole = (r: Role) => {
    setRoleState(r);
    update((s) => ({
      ...s,
      audits: [
        {
          id: crypto.randomUUID(),
          target: "Peran demo",
          before: role,
          after: r,
          reason: "Pergantian peran demo",
          at: new Date().toISOString(),
          role: r,
        },
        ...s.audits,
      ],
    }));
  };
  const addTransaction = (t: Transaction) => {
    if (!canEdit(role, t.facilityId) || !Number.isFinite(t.net) || t.net <= 0)
      return false;
    setState((s) => saveTransaction(s, t, role));
    return true;
  };
  return (
    <Store.Provider
      value={{
        state,
        role,
        setRole,
        update,
        addTransaction,
        reset: () => {
          setState(createSeed());
          try {
            sessionStorage.removeItem("msw-weigh-draft");
          } catch {}
          setScenario("normal");
          setError("");
        },
        storageError,
        now,
        scenario,
        setScenario,
      }}
    >
      {children}
    </Store.Provider>
  );
}
export { useStore } from "./contexts";
