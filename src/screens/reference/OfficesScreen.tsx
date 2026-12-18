import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Bcp1662ieOfficeView } from "../../components/office/Bcp1662ieOfficeView";
import { Bcp1662OfficeView } from "../../components/office/Bcp1662OfficeView";
import {
  Bcp1962LitanyView,
  LitanyView,
} from "../../components/office/Bcp1962LitanyView";
import { Bcp1962OfficeView } from "../../components/office/Bcp1962OfficeView";
import { OfficeControlsRailProvider } from "../../components/office/OfficeControlHost";
import { Segmented } from "../../components/office/OfficeControls";
import {
  OFFICE_EDITION_LABELS,
  OfficeHeader,
} from "../../components/office/OfficeHeader";
import { OfficeView } from "../../components/office/OfficeView";
import { OfficeRail } from "../../components/office/rail/OfficeRail";
import type { RailOutlineSource } from "../../components/office/rail/railEntries";
import { useEdition } from "../../context/EditionContext";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import {
  type Bcp1662ComposedOffice,
  composeBcp1662Litany,
  composeBcp1662OfficeForDate,
  officeDocument,
} from "../../lib/content/bcp1662";
import {
  type Bcp1662ieComposedOffice,
  composeBcp1662ieLitany,
  composeBcp1662ieOfficeForDate,
} from "../../lib/content/bcp1662ie";
import {
  type Bcp1962ComposedOffice,
  composeBcp1962Compline,
  composeBcp1962Litany,
  composeBcp1962Noonday,
  composeBcp1962OfficeForDate,
  officeDocument as officeDocument1962,
} from "../../lib/content/bcp1962";
import { composeBcp1979Litany } from "../../lib/content/litany";
import type { OfficeId } from "../../lib/content/types";
import { composeOffice } from "../../lib/office";
import { DEFAULT_PREFS, type OfficeDocument } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import {
  DetailPage,
  type RefOfficeBase,
  refOfficeId,
  useReference,
} from "./shared";
import { detailPageScale, sharedStyles as styleDef } from "./styles";

const IS_WEB = Platform.OS === "web";

export function OfficesScreen({
  onScrollProgress,
  isMobile,
  fontScale = 1,
}: {
  // the page scrolls in its own ScrollView (the shell's outer scroller
  // is hidden on reference pages), so it reports progress up to the
  // status bar itself
  onScrollProgress?: (pct: number) => void;
  isMobile: boolean;
  fontScale?: number;
}) {
  const { openOffice, officeRite } = useReference();
  const { edition } = useEdition();
  // the rail's outline for whichever document the detail body is showing
  const [outline, setOutline] = useState<RailOutlineSource | null>(null);
  // the text mode lives here because the rail header owns its control on
  // desktop while the body still composes with it
  const [fullText, setFullText] = useState(false);
  // the composed 1979 office, so the rail can open its pickers
  const [officeDocument, setOfficeDocument] = useState<OfficeDocument | null>(
    null,
  );
  // the bar picks the office; the page just renders it full-width.
  // height 100% is what bounds the ScrollView: the shell wrapper above
  // is a plain block, so flex alone leaves it unbounded and unscrollable
  const current = openOffice ?? "morning";

  // document switches reset scroll position; report that too, since a
  // programmatic reset emits no scroll event (latest-ref keeps the
  // callback out of the dependency list)
  const progressRef = useRef(onScrollProgress);
  useEffect(() => {
    progressRef.current = onScrollProgress;
  });
  // fires on document *identity* change (scroll reset), not value reads
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    progressRef.current?.(0);
  }, [current, officeRite]);

  const styles = useThemedStyles(styleDef);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const max = contentSize.height - layoutMeasurement.height;
    onScrollProgress?.(max > 0 ? Math.round((contentOffset.y / max) * 100) : 0);
  };

  if (isMobile) {
    return (
      <View style={[styles.container, { height: "100%" }]}>
        <OfficeControlsRailProvider enabled={false}>
          <DetailPage compact>
            <OfficeDetailBody
              base={current}
              fullText={fullText}
              onFullTextChange={setFullText}
            />
          </DetailPage>
        </OfficeControlsRailProvider>
      </View>
    );
  }

  if (IS_WEB) {
    return (
      <View style={[styles.container, { height: "100%" }]}>
        <View style={{ flexDirection: "row", flex: 1, minHeight: 0 }}>
          <div
            key={current}
            style={{
              boxSizing: "border-box",
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              overflowY: "auto",
              zoom: fontScale !== 1 ? String(fontScale) : undefined,
            }}
            onScroll={(e) => {
              const el = e.currentTarget;
              const max = el.scrollHeight - el.clientHeight;
              onScrollProgress?.(
                max > 0 ? Math.round((el.scrollTop / max) * 100) : 0,
              );
            }}
          >
            <View
              style={[
                styles.detailPage,
                detailPageScale(fontScale, { preserveMeasure: true }),
              ]}
            >
              <OfficeDetailBody
                base={current}
                onOutline={setOutline}
                onDocument={setOfficeDocument}
                fullText={fullText}
                onFullTextChange={setFullText}
                showTextMode={outline === null}
              />
            </View>
          </div>
          {outline ? (
            <OfficeRail
              outline={outline}
              document={officeDocument ?? undefined}
              header={
                edition === "1979" ||
                current === "morning" ||
                current === "evening" ? (
                  <Segmented
                    stretch
                    value={fullText ? "full" : "reading"}
                    options={[
                      { id: "reading", label: "Reading" },
                      { id: "full", label: "Full text" },
                    ]}
                    accessibilityLabel="Office text mode"
                    onChange={(id) => setFullText(id === "full")}
                  />
                ) : null
              }
            />
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height: "100%" }]}>
      {/* key resets scroll when switching offices */}
      <ScrollView
        key={current}
        style={styles.list}
        contentContainerStyle={{ alignItems: "center" }}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <View style={[styles.detailPage, detailPageScale(fontScale)]}>
          <OfficeDetailBody
            base={current}
            fullText={fullText}
            onFullTextChange={setFullText}
          />
        </View>
      </ScrollView>
    </View>
  );
}

export { OfficesBar } from "./OfficesScreen.bar";

// memoized so bar interactions (e.g. the date picker popover) don't
// recompose the whole office text
const OfficeDetailBody = memo(function OfficeDetailBody({
  base,
  onOutline,
  onDocument,
  fullText,
  onFullTextChange,
  showTextMode = true,
}: {
  base: RefOfficeBase;
  // reports the outline of whatever document is on screen, for the rail
  onOutline?: (outline: RailOutlineSource | null) => void;
  // reports the composed 1979 document, so the rail's pickers can act on it
  onDocument?: (document: OfficeDocument | null) => void;
  fullText: boolean;
  onFullTextChange: (full: boolean) => void;
  // false when the rail header carries the control instead
  showTextMode?: boolean;
}) {
  const { edition } = useEdition();
  const { officeDate, officeRite } = useReference();
  const { showRubrics, showSpeakers, customizationFor, lectionaryForEdition } =
    useOfficeSettings();
  // the Litany has its own composer in every edition; compose a safe 1979 id
  // so the office pickers below still get a valid id for other base offices
  // SAFETY: base is narrowed to a non-litany id, so refOfficeId returns a real
  // 1979 OfficeId; litany is mapped to morning before the call
  const officeId = refOfficeId(
    base === "litany" ? "morning" : base,
    officeRite,
  ) as OfficeId;
  const customization = customizationFor(officeId);
  const lectionaryEdition = lectionaryForEdition(edition);
  const document = useMemo(() => {
    if (edition !== "1979" || base === "litany") return null;
    return composeOffice(officeDate, officeId, {
      ...DEFAULT_PREFS,
      rite: officeRite,
      personalMode: false,
      showRubrics,
      fullText,
      customization,
      lectionaryEdition,
    });
  }, [
    edition,
    base,
    officeDate,
    officeId,
    officeRite,
    showRubrics,
    fullText,
    customization,
    lectionaryEdition,
  ]);
  useEffect(() => {
    onDocument?.(document);
  }, [document, onDocument]);

  const [bcp1662Doc, setBcp1662Doc] = useState<Bcp1662ComposedOffice | null>(
    null,
  );
  const [bcp1662Loading, setBcp1662Loading] = useState(false);
  const [bcp1662Error, setBcp1662Error] = useState<string | null>(null);

  useEffect(() => {
    if (edition !== "1662") return;
    if (base === "litany") {
      setBcp1662Doc(composeBcp1662Litany(officeDate));
      setBcp1662Error(null);
      setBcp1662Loading(false);
      return;
    }
    if (base !== "morning" && base !== "evening") {
      setBcp1662Doc(null);
      setBcp1662Error(null);
      setBcp1662Loading(false);
      return;
    }
    let cancelled = false;
    setBcp1662Loading(true);
    setBcp1662Error(null);
    void composeBcp1662OfficeForDate(
      officeDate,
      base,
      undefined,
      lectionaryEdition,
    )
      .then((doc) => {
        if (!cancelled) setBcp1662Doc(doc);
      })
      .catch((e) => {
        if (!cancelled) {
          setBcp1662Doc(null);
          setBcp1662Error(
            e instanceof Error ? e.message : "Failed to compose 1662 office",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setBcp1662Loading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, base, officeDate, lectionaryEdition]);

  const [bcp1662ieDoc, setBcp1662ieDoc] =
    useState<Bcp1662ieComposedOffice | null>(null);
  const [bcp1662ieLoading, setBcp1662ieLoading] = useState(false);
  const [bcp1662ieError, setBcp1662ieError] = useState<string | null>(null);

  useEffect(() => {
    if (edition !== "1662ie") return;
    if (base !== "morning" && base !== "evening") {
      setBcp1662ieDoc(null);
      setBcp1662ieError(null);
      setBcp1662ieLoading(false);
      return;
    }
    let cancelled = false;
    setBcp1662ieLoading(true);
    setBcp1662ieError(null);
    void composeBcp1662ieOfficeForDate(
      officeDate,
      base,
      undefined,
      lectionaryEdition,
    )
      .then((doc) => {
        if (!cancelled) setBcp1662ieDoc(doc);
      })
      .catch((e) => {
        if (!cancelled) {
          setBcp1662ieDoc(null);
          setBcp1662ieError(
            e instanceof Error ? e.message : "Failed to compose 1662 IE office",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setBcp1662ieLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, base, officeDate, lectionaryEdition]);

  const [bcp1962Doc, setBcp1962Doc] = useState<Bcp1962ComposedOffice | null>(
    null,
  );
  const [bcp1962Loading, setBcp1962Loading] = useState(false);
  const [bcp1962Error, setBcp1962Error] = useState<string | null>(null);

  useEffect(() => {
    if (edition !== "1962") return;
    if (base !== "morning" && base !== "evening") {
      setBcp1962Doc(null);
      setBcp1962Error(null);
      setBcp1962Loading(false);
      return;
    }
    let cancelled = false;
    setBcp1962Loading(true);
    setBcp1962Error(null);
    void composeBcp1962OfficeForDate(
      officeDate,
      base,
      undefined,
      lectionaryEdition,
    )
      .then((doc) => {
        if (!cancelled) setBcp1962Doc(doc);
      })
      .catch((e) => {
        if (!cancelled) {
          setBcp1962Doc(null);
          setBcp1962Error(
            e instanceof Error ? e.message : "Failed to compose 1962 office",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setBcp1962Loading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [edition, base, officeDate, lectionaryEdition]);

  // the outline the rail shows: the same document the body renders, in the
  // shared section contract. memoized so the parent is not told every render
  const outline = useMemo<RailOutlineSource | null>(() => {
    if (edition === "1662")
      return bcp1662Doc ? officeDocument(bcp1662Doc) : null;
    if (edition === "1662ie")
      return bcp1662ieDoc ? officeDocument(bcp1662ieDoc) : null;
    if (edition === "1962") {
      if (base === "noonday")
        return officeDocument1962(composeBcp1962Noonday(officeDate));
      if (base === "compline")
        return officeDocument1962(composeBcp1962Compline(officeDate));
      return bcp1962Doc ? officeDocument1962(bcp1962Doc) : null;
    }
    if (base === "litany") return null;
    return document;
  }, [
    edition,
    base,
    document,
    bcp1662Doc,
    bcp1662ieDoc,
    bcp1962Doc,
    officeDate,
  ]);

  useEffect(() => {
    onOutline?.(outline);
  }, [outline, onOutline]);

  // full text mode is available wherever the office prints alternatives
  const textModeControl =
    showTextMode &&
    (edition === "1979" || base === "morning" || base === "evening") ? (
      <View
        style={{
          flexDirection: "row",
          justifyContent: "flex-end",
          marginBottom: 4,
        }}
      >
        <Segmented
          value={fullText ? "full" : "reading"}
          options={[
            { id: "reading", label: "Reading" },
            { id: "full", label: "Full text" },
          ]}
          accessibilityLabel="Office text mode"
          onChange={(id) => onFullTextChange(id === "full")}
        />
      </View>
    ) : null;

  if (edition === "1662") {
    if (base !== "morning" && base !== "evening" && base !== "litany") {
      return (
        <Text style={{ opacity: 0.7 }}>
          This office is not yet available in the 1662 Book of Common Prayer.
        </Text>
      );
    }
    if (bcp1662Loading && !bcp1662Doc) {
      return <Text style={{ opacity: 0.7 }}>Composing office…</Text>;
    }
    if (bcp1662Error) {
      return <Text style={{ opacity: 0.7 }}>{bcp1662Error}</Text>;
    }
    if (!bcp1662Doc) return null;
    return (
      <>
        {textModeControl}
        <Bcp1662OfficeView
          doc={officeDocument(bcp1662Doc)}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          fullText={fullText}
        />
      </>
    );
  }

  if (edition === "1962") {
    if (base === "litany") {
      return (
        <Bcp1962LitanyView
          doc={composeBcp1962Litany(officeDate)}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
        />
      );
    }
    if (base === "noonday" || base === "compline") {
      return (
        <Bcp1962OfficeView
          doc={officeDocument1962(
            base === "noonday"
              ? composeBcp1962Noonday(officeDate)
              : composeBcp1962Compline(officeDate),
          )}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
        />
      );
    }
    if (base !== "morning" && base !== "evening") {
      return (
        <Text style={{ opacity: 0.7 }}>
          This office is not yet available in the 1962 Book of Common Prayer.
        </Text>
      );
    }
    if (bcp1962Loading && !bcp1962Doc) {
      return <Text style={{ opacity: 0.7 }}>Composing office…</Text>;
    }
    if (bcp1962Error) {
      return <Text style={{ opacity: 0.7 }}>{bcp1962Error}</Text>;
    }
    if (!bcp1962Doc) return null;
    return (
      <>
        {textModeControl}
        <Bcp1962OfficeView
          doc={officeDocument1962(bcp1962Doc)}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          fullText={fullText}
        />
      </>
    );
  }

  if (edition === "1662ie") {
    if (base === "litany") {
      return (
        <LitanyView
          doc={composeBcp1662ieLitany(officeDate)}
          edition="1662ie"
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
        />
      );
    }
    if (base !== "morning" && base !== "evening") {
      return (
        <Text style={{ opacity: 0.7 }}>
          This office is not yet available in the 1662 International Edition.
        </Text>
      );
    }
    if (bcp1662ieLoading && !bcp1662ieDoc) {
      return <Text style={{ opacity: 0.7 }}>Composing office…</Text>;
    }
    if (bcp1662ieError) {
      return <Text style={{ opacity: 0.7 }}>{bcp1662ieError}</Text>;
    }
    if (!bcp1662ieDoc) return null;
    return (
      <>
        {textModeControl}
        <Bcp1662ieOfficeView
          doc={bcp1662ieDoc}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          fullText={fullText}
        />
      </>
    );
  }

  if (base === "litany") {
    return (
      <LitanyView
        doc={composeBcp1979Litany(officeDate)}
        edition="1979"
        showRubrics={showRubrics}
        showSpeakers={showSpeakers}
      />
    );
  }

  if (!document) return null;
  return (
    <>
      {/* the reference page can print the office as the book does, with the
          whole opening menu and the canticle table rather than one pick */}
      {textModeControl}
      {/* same masthead as Today: name, date, feast line */}
      <OfficeHeader
        officeName={document.officeName}
        date={document.date}
        title={document.entryTitle}
        editionLabel={OFFICE_EDITION_LABELS["1979"]}
      />
      <OfficeView
        document={document}
        showRubrics={showRubrics}
        showSpeakers={showSpeakers}
      />
    </>
  );
});
