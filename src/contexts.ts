import { createContext, useContext } from "react";
import type { Role, State, Transaction } from "./domain";

export interface StoreContext {
  state: State;
  role: Role;
  setRole: (r: Role) => void;
  update: (fn: (s: State) => State) => void;
  addTransaction: (t: Transaction) => boolean;
  reset: () => void;
  storageError: string;
  now: number;
  scenario: string;
  setScenario: (v: string) => void;
}
export interface FiltersContext {
  facility: string;
  setFacility: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  period: string;
  setPeriod: (v: string) => void;
  start: string;
  end: string;
  ids: string[];
}
export const Store = createContext<StoreContext>(null!);
export const Filters = createContext<FiltersContext>(null!);
export const useStore = () => useContext(Store);
export const useFilters = () => useContext(Filters);
