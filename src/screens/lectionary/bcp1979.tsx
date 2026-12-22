import { useEffect, useState } from "react";
import { Platform, ScrollView, Text, View } from "react-native";

import { useMinheading } from "../../components/office/contentHeadings";
import { LessonCitation } from "../../components/office/LessonCitation";
import { OFFICE_EDITION_LABELS } from "../../components/office/OfficeHeader";
import { OfficeStickyLabel } from "../../components/office/OfficeStickyLabel";
import { PsalmText } from "../../components/office/PsalmText";
import { ScriptureView } from "../../components/office/ScriptureView";
import { SectionHeadingRule } from "../../components/office/SectionHeadingRule";
import { StickyHeading } from "../../components/office/StickyHeading";
import { useEdition } from "../../context/EditionContext";
import { useTranslation } from "../../context/TranslationContext";
import type { CalendarDate } from "../../lib/calendar/types";
import { lectionaryForDate } from "../../lib/content";
import { getScripturePassagesFromDolRef } from "../../lib/content/bible";
import type {
  LectionaryLesson,
  LectionaryOffice,
} from "../../lib/content/lectionary";
import { parsePsalmCitation } from "../../lib/content/psalms";
import { psalmPassage } from "../../lib/content/psalter";
import type { KjvPassage } from "../../lib/content/types";
import { dayLabel } from "../../lib/office";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { lectionaryStyles } from "./styles";

const IS_WEB = Platform.OS === "web";

function LessonRow({ lesson }: { lesson: LectionaryLesson }) {
  const styles = useThemedStyles(lectionaryStyles);
  const minheading = useMinheading();
  const { translation, apocrypha } = useTranslation();
  const [passages, setPassages] = useState<KjvPassage[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setPassages(null);
    getScripturePassagesFromDolRef({ translation, apocrypha }, lesson.ref).then(
      (ps) => {
        if (!cancelled) setPassages(ps);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [lesson.ref, translation, apocrypha]);

  return (
    <View style={styles.lesson}>
      <LessonCitation
        style={minheading}
        label={lesson.label}
        citation={lesson.ref}
      />
      {passages === null ? (
        <Text style={styles.lessonMissing}>Loading…</Text>
      ) : passages.length === 0 ? (
        <Text style={styles.lessonMissing}>Reading text not available</Text>
      ) : (
        passages.map((p) => {
          const first = p.verses[0]?.number;
          const last = p.verses[p.verses.length - 1]?.number;
          return (
            <ScriptureView
              key={`${p.book}-${p.chapter}-${first ?? "x"}-${last ?? "x"}`}
              passage={p}
              size="body"
              showReference={false}
            />
          );
        })
      )}
    </View>
  );
}

// each psalm is its own labeled block the way lessons are: the citation
// line ("Psalm 20") leads, the psalm text follows underneath.
function PsalmsBlock({ citations }: { citations: string[] }) {
  const styles = useThemedStyles(lectionaryStyles);
  const minheading = useMinheading();
  if (citations.length === 0) return null;
  return (
    <View style={styles.psalmBlock}>
      {citations.map((citation, i) => {
        const parsed = parsePsalmCitation(citation);
        const passage = parsed ? psalmPassage(parsed) : undefined;
        return (
          <View key={citation} style={i === 0 ? undefined : styles.psalmItem}>
            <Text style={[styles.psalmRef, minheading]}>Psalm {citation}</Text>
            {passage ? <PsalmText passage={passage} size="body" /> : null}
          </View>
        );
      })}
    </View>
  );
}

function OfficeBlock({ office }: { office: LectionaryOffice }) {
  return (
    <View>
      <StickyHeading>
        <SectionHeadingRule text={office.label} />
      </StickyHeading>
      <PsalmsBlock citations={office.psalms} />
      {office.lessons.map((lesson) => (
        <LessonRow key={lesson.ref} lesson={lesson} />
      ))}
    </View>
  );
}

export function Lectionary1979Screen({ date }: { date: CalendarDate }) {
  const styles = useThemedStyles(lectionaryStyles);
  const { edition } = useEdition();
  const day = lectionaryForDate(date);
  const inner = (
    <OfficeStickyLabel>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Readings</Text>
        <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
        <Text style={styles.editionLabel}>
          {OFFICE_EDITION_LABELS[edition]}
        </Text>
        {day?.entry.title ? (
          <Text style={styles.properTitle}>{day.entry.title}</Text>
        ) : null}
      </View>
      {day?.kind === "split" ? (
        <>
          <OfficeBlock office={day.morning} />
          <OfficeBlock office={day.evening} />
        </>
      ) : day?.kind === "shared" ? (
        <>
          <View>
            <StickyHeading>
              <SectionHeadingRule text="Morning Psalms" />
            </StickyHeading>
            <PsalmsBlock citations={day.psalms.morning} />
          </View>
          <View>
            <StickyHeading>
              <SectionHeadingRule text="Readings" />
            </StickyHeading>
            <Text style={styles.officeNote}>
              Appointed for both offices: two lessons at Morning Prayer and one
              at Evening Prayer.
            </Text>
            {day.lessons.map((lesson) => (
              <LessonRow key={lesson.ref} lesson={lesson} />
            ))}
          </View>
          <View>
            <StickyHeading>
              <SectionHeadingRule text="Evening Psalms" />
            </StickyHeading>
            <PsalmsBlock citations={day.psalms.evening} />
          </View>
        </>
      ) : null}
    </OfficeStickyLabel>
  );

  if (IS_WEB) return inner;
  return <ScrollView>{inner}</ScrollView>;
}
