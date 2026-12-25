import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { isCalendarEdition } from "../lib/calendar/tradition";
import { type CalendarEdition, DEFAULT_EDITION } from "../lib/calendar/types";
import { readStorageString, writeStorageString } from "../lib/storage";

export type BcpEdition = CalendarEdition;

const STORAGE_KEY = "bcp-edition";

function loadEdition(): BcpEdition {
  if (typeof window !== "undefined") {
    const fromUrl = new URLSearchParams(window.location.search).get("edition");
    if (isCalendarEdition(fromUrl)) return fromUrl;
  }
  const v = readStorageString(STORAGE_KEY);
  if (isCalendarEdition(v)) return v;
  return DEFAULT_EDITION;
}

function persistEdition(e: BcpEdition): void {
  writeStorageString(STORAGE_KEY, e);
}

type EditionContextValue = {
  edition: BcpEdition;
  setEdition: (e: BcpEdition) => void;
};

const Ctx = createContext<EditionContextValue>({
  edition: DEFAULT_EDITION,
  setEdition: () => {},
});

export function EditionProvider({ children }: { children: ReactNode }) {
  const [edition, setEditionState] = useState<BcpEdition>(loadEdition);

  const setEdition = useCallback((e: BcpEdition) => {
    setEditionState(e);
    persistEdition(e);
  }, []);

  return (
    <Ctx.Provider value={{ edition, setEdition }}>{children}</Ctx.Provider>
  );
}

export function useEdition(): EditionContextValue {
  return useContext(Ctx);
}
