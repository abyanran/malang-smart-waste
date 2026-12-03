import { Filters } from "./contexts";
import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { day, offsetDay } from "./domain";
import { useStore } from "./store";

export function FilterProvider({ children }: { children: ReactNode }) {
  const { state, role } = useStore();
  const location = useLocation(),
    navigate = useNavigate();
  const [facility, setFacilityState] = useState("all");
  const [date, setDate] = useState(day()),
    [period, setPeriod] = useState("day");
  const query = new URLSearchParams(location.search);
  const detailId = location.pathname.match(/^\/fasilitas\/(F0[1-6])$/)?.[1];
  const routeId = query.get("fasilitas") || detailId;
  const validRouteId = state.facilities.some((f) => f.id === routeId)
    ? routeId
    : null;
  const active = role === "operator" ? "F01" : validRouteId || facility;

  useEffect(() => {
    if (validRouteId && role !== "operator") setFacilityState(validRouteId);
  }, [validRouteId, role]);

  const setFacility = (value: string) => {
    if (role === "operator") return;
    setFacilityState(value);
    if (detailId) {
      navigate(value === "all" ? "/fasilitas" : `/fasilitas/${value}`);
      return;
    }
    if (query.has("fasilitas")) {
      query.delete("fasilitas");
      navigate(
        { pathname: location.pathname, search: query.toString() },
        { replace: true },
      );
    }
  };
  const ids = active === "all" ? state.facilities.map((f) => f.id) : [active];
  return (
    <Filters.Provider
      value={{
        facility: active,
        setFacility,
        date,
        setDate,
        period,
        setPeriod,
        start: period === "week" ? offsetDay(date, -6) : date,
        end: date,
        ids,
      }}
    >
      {children}
    </Filters.Provider>
  );
}
export { useFilters } from "./contexts";
