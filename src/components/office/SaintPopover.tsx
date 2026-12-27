import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { Pressable, Text } from "react-native";
import { useEdition } from "../../context/EditionContext";
import { useNavigation } from "../../context/NavigationContext";
import {
  feastBySlug,
  observationForTradition,
} from "../../lib/calendar/feastsByTradition";
import { sanctoraleBySlug } from "../../lib/calendar/sanctorale";
import { traditionForEdition } from "../../lib/calendar/tradition";
import { CHROME_FONT, HEADING_FONT } from "../../lib/fonts";
import { CONTROL_TRANSITION } from "../../lib/theme/motion";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useReference } from "../../screens/reference/shared";
import { AppModal } from "../shell/AppModal";
import { FeastCard } from "./FeastCard";
import { SanctoraleCard } from "./SanctoraleCard";

// tapping a saint mention anywhere in an office opens a reusable modal
// window (the same chrome as Settings/About) holding the saint's bio, so
// the reader never leaves the prayer to look the saint up. the liturgy
// is left out here (bio-only) since the mention is a quick lookup, not
// the full reference page. appmodal handles the standard dismissals
// (Esc, backdrop, X). context lives at module scope so any office node
// can open it without prop drilling.
type SaintPopoverValue = {
  openSaint: (slug: string) => void;
  close: () => void;
};

const SaintPopoverContext = createContext<SaintPopoverValue | null>(null);

export function useSaintPopover(): SaintPopoverValue {
  const ctx = useContext(SaintPopoverContext);
  if (!ctx) throw new Error("useSaintPopover outside SaintPopoverProvider");
  return ctx;
}

export function SaintPopoverProvider({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(saintPopoverStyles);
  const [slug, setSlug] = useState<string | null>(null);
  const { navigateTo } = useNavigation();
  const { setOpenSaint } = useReference();
  const { edition } = useEdition();

  const openSaint = useCallback((s: string) => setSlug(s), []);
  const close = useCallback(() => setSlug(null), []);

  const openInSaints = () => {
    if (!slug) return;
    // the saints page opens the same saint through the pending-ref
    // handshake mirrored in BibleProvider
    setOpenSaint(slug);
    setSlug(null);
    navigateTo({ page: "saints" });
  };

  const entry = slug ? sanctoraleBySlug(slug) : undefined;
  const feast = slug ? feastBySlug(slug) : undefined;
  const tradition = traditionForEdition(edition);
  const modalTitle = feast
    ? observationForTradition(feast, tradition).name
    : (entry?.title ?? "");

  return (
    <SaintPopoverContext.Provider value={{ openSaint, close }}>
      {children}
      {slug && entry ? (
        <AppModal
          title={modalTitle}
          onClose={close}
          titleStyle={{
            fontFamily: HEADING_FONT,
            fontWeight: "500",
          }}
          footer={
            <Pressable
              style={({ hovered }) => [
                styles.saintsBtn,
                hovered && styles.saintsBtnHover,
              ]}
              onPress={openInSaints}
              accessibilityRole="button"
            >
              <Text style={styles.saintsBtnText}>Open in Holy Days</Text>
            </Pressable>
          }
        >
          {feast ? (
            <FeastCard
              feast={feast}
              tradition={tradition}
              showTitle={false}
              showLiturgy={false}
            />
          ) : (
            <SanctoraleCard slug={slug} showTitle={false} showLiturgy={false} />
          )}
        </AppModal>
      ) : null}
    </SaintPopoverContext.Provider>
  );
}

const saintPopoverStyles = defineThemedStyles({
  saintsBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "var(--border)",
    ...CONTROL_TRANSITION,
  },
  saintsBtnHover: {
    backgroundColor: "var(--chrome)",
  },
  saintsBtnText: {
    fontFamily: CHROME_FONT,
    fontSize: 13,
    fontWeight: "600",
    color: "var(--accent)",
  },
});
