import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";

// the rail points at the office text while the reader hovers or opens one of
// its rows; the section list tints the row's own token, or its section when
// the token has no node of its own.

export type HighlightTarget = {
  // the row's DOM anchor id
  id: string;
  // the composed section the row belongs to, the fallback tint
  sectionKey: string;
};

type Highlight = {
  highlighted: HighlightTarget | null;
  setHighlighted: (target: HighlightTarget | null) => void;
};

const NOOP: Highlight = { highlighted: null, setHighlighted: () => {} };

const OfficeSectionHighlightContext = createContext<Highlight>(NOOP);

export function OfficeSectionHighlightProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [highlighted, setHighlighted] = useState<HighlightTarget | null>(null);
  const value = useMemo(() => ({ highlighted, setHighlighted }), [highlighted]);
  return (
    <OfficeSectionHighlightContext.Provider value={value}>
      {children}
    </OfficeSectionHighlightContext.Provider>
  );
}

export function useOfficeSectionHighlight(): Highlight {
  return useContext(OfficeSectionHighlightContext);
}
