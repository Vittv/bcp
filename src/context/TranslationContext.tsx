import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import type { ApocryphaCorpus, Translation } from "../lib/content/bible";
import { readStorageString, writeStorageString } from "../lib/storage";

type TranslationContextValue = {
  translation: Translation;
  setTranslation: (t: Translation) => void;
  apocrypha: ApocryphaCorpus;
  setApocrypha: (a: ApocryphaCorpus) => void;
  // flow Bible verses into paragraphs instead of one verse per line
  paragraphs: boolean;
  setParagraphs: (v: boolean) => void;
  // flow the Bible text into two columns; never offered on mobile
  columns: boolean;
  setColumns: (v: boolean) => void;
};

const STORAGE_KEY = "bcp-translation";
const APOCRYPHA_STORAGE_KEY = "bcp-apocrypha";
const PARAGRAPHS_STORAGE_KEY = "bcp-bible-paragraphs";
const COLUMNS_STORAGE_KEY = "bcp-bible-columns";

function loadTranslation(): Translation {
  const v = readStorageString(STORAGE_KEY);
  if (v === "kjv" || v === "web") return v;
  // WEB is the default: the World English Bible is the most widely used
  // modern translation, and KJV remains one click away
  return "web";
}

function loadApocrypha(): ApocryphaCorpus {
  const v = readStorageString(APOCRYPHA_STORAGE_KEY);
  if (v === "kjva" || v === "web") return v;
  // WEB is the default here too, so a reader's experience does not change
  // until they choose the 1611 apocrypha
  return "web";
}

function loadParagraphs(): boolean {
  // paragraphs are the reader default; only an explicit off turns them off
  return readStorageString(PARAGRAPHS_STORAGE_KEY) !== "0";
}

function loadColumns(): boolean {
  // columns are the default; only an explicit off turns them off
  return readStorageString(COLUMNS_STORAGE_KEY) !== "0";
}

function persistTranslation(t: Translation) {
  writeStorageString(STORAGE_KEY, t);
}

function persistApocrypha(a: ApocryphaCorpus) {
  writeStorageString(APOCRYPHA_STORAGE_KEY, a);
}

function persistParagraphs(v: boolean) {
  writeStorageString(PARAGRAPHS_STORAGE_KEY, v ? "1" : "0");
}

function persistColumns(v: boolean) {
  writeStorageString(COLUMNS_STORAGE_KEY, v ? "1" : "0");
}

const Ctx = createContext<TranslationContextValue>({
  translation: "web",
  setTranslation: () => {},
  apocrypha: "web",
  setApocrypha: () => {},
  paragraphs: true,
  setParagraphs: () => {},
  columns: true,
  setColumns: () => {},
});

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [translation, setTranslationState] =
    useState<Translation>(loadTranslation);
  const [apocrypha, setApocryphaState] =
    useState<ApocryphaCorpus>(loadApocrypha);
  const [paragraphs, setParagraphsState] = useState<boolean>(loadParagraphs);
  const [columns, setColumnsState] = useState<boolean>(loadColumns);

  const setTranslation = useCallback((t: Translation) => {
    setTranslationState(t);
    persistTranslation(t);
  }, []);

  const setApocrypha = useCallback((a: ApocryphaCorpus) => {
    setApocryphaState(a);
    persistApocrypha(a);
  }, []);

  const setParagraphs = useCallback((v: boolean) => {
    setParagraphsState(v);
    persistParagraphs(v);
  }, []);

  const setColumns = useCallback((v: boolean) => {
    setColumnsState(v);
    persistColumns(v);
  }, []);

  return (
    <Ctx.Provider
      value={{
        translation,
        setTranslation,
        apocrypha,
        setApocrypha,
        paragraphs,
        setParagraphs,
        columns,
        setColumns,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useTranslation(): TranslationContextValue {
  return useContext(Ctx);
}
