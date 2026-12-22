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
import {
  type Bcp1662ResolvedOffice,
  type Bcp1662ResolvedPassage,
  composeBcp1662ForDate,
  resolveBcp1662OfficeForDate,
} from "../../lib/content/bcp1662";
import { editionPsalmPassage } from "../../lib/content/psalmsEdition";
import { dayLabel } from "../../lib/office";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { lectionaryStyles } from "./styles";

const IS_WEB = Platform.OS === "web";

export type OfficeLabels = { morning: string; evening: string };

const OFFICE_LABEL: OfficeLabels = { morning: "Matins", evening: "Evensong" };
const LESSON_LABEL = ["First Lesson", "Second Lesson"];

function LessonRow({
  lesson,
  label,
}: {
  lesson: Bcp1662ResolvedPassage;
  label: string;
}) {
  const styles = useThemedStyles(lectionaryStyles);
  const minheading = useMinheading();
  return (
    <View style={styles.lesson}>
      <LessonCitation style={minheading} label={label} citation={lesson.ref} />
      {lesson.passages.length === 0 ? (
        <Text style={styles.lessonMissing}>
          {lesson.error ?? "Reading text not available"}
        </Text>
      ) : (
        lesson.passages.map((p) => {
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

function PsalmsBlock({ refs }: { refs: string[] }) {
  const styles = useThemedStyles(lectionaryStyles);
  const minheading = useMinheading();
  const { edition } = useEdition();
  if (refs.length === 0) return null;
  return (
    <View style={styles.psalmBlock}>
      {refs.map((ref, i) => {
        const passage = editionPsalmPassage(edition, Number(ref));
        return (
          <View key={ref} style={i === 0 ? undefined : styles.psalmItem}>
            <Text style={[styles.psalmRef, minheading]}>Psalm {ref}</Text>
            {passage ? <PsalmText passage={passage} size="body" /> : null}
          </View>
        );
      })}
    </View>
  );
}

function OfficeBlock({
  office,
  labels,
}: {
  office: Bcp1662ResolvedOffice;
  labels: OfficeLabels;
}) {
  const psalms = office.psalms?.map(String) ?? office.monthlyPsalms ?? [];
  return (
    <View>
      <StickyHeading>
        <SectionHeadingRule text={labels[office.office]} />
      </StickyHeading>
      <PsalmsBlock refs={psalms} />
      {office.lessons.map((lesson, i) => (
        <LessonRow
          key={lesson.ref}
          lesson={lesson}
          label={LESSON_LABEL[i] ?? "Lesson"}
        />
      ))}
    </View>
  );
}

type Offices = {
  morning?: Bcp1662ResolvedOffice;
  evening?: Bcp1662ResolvedOffice;
};

export function Lectionary1662Screen({
  date,
  officeLabels = OFFICE_LABEL,
}: {
  date: CalendarDate;
  officeLabels?: OfficeLabels;
}) {
  const styles = useThemedStyles(lectionaryStyles);
  const { edition } = useEdition();
  const { translation, apocrypha } = useTranslation();
  const [offices, setOffices] = useState<Offices>({});
  const composed = composeBcp1662ForDate(date);
  const title =
    composed.sundayProper?.name ??
    composed.holyDayProper?.name ??
    composed.daily?.resolvedFeastName;

  useEffect(() => {
    let cancelled = false;
    setOffices({});
    const settings = { translation, apocrypha };
    Promise.all([
      resolveBcp1662OfficeForDate(date, "morning", settings),
      resolveBcp1662OfficeForDate(date, "evening", settings),
    ]).then(([morning, evening]) => {
      if (!cancelled) setOffices({ morning, evening });
    });
    return () => {
      cancelled = true;
    };
  }, [date, translation, apocrypha]);

  const inner = (
    <OfficeStickyLabel>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Readings</Text>
        <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
        <Text style={styles.editionLabel}>
          {OFFICE_EDITION_LABELS[edition]}
        </Text>
        {composed.notes.map((note) => (
          <Text key={note} style={styles.officeNote}>
            {note}
          </Text>
        ))}
        {title ? <Text style={styles.properTitle}>{title}</Text> : null}
      </View>
      {offices.morning ? (
        <OfficeBlock office={offices.morning} labels={officeLabels} />
      ) : null}
      {offices.evening ? (
        <OfficeBlock office={offices.evening} labels={officeLabels} />
      ) : null}
    </OfficeStickyLabel>
  );

  if (IS_WEB) return inner;
  return <ScrollView>{inner}</ScrollView>;
}
