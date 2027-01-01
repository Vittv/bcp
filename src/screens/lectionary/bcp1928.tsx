import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { useMinheading } from "../../components/office/contentHeadings";
import { LessonCitation } from "../../components/office/LessonCitation";
import { PsalmText } from "../../components/office/PsalmText";
import { ScriptureView } from "../../components/office/ScriptureView";
import { SectionHeadingRule } from "../../components/office/SectionHeadingRule";
import type { CalendarDate } from "../../lib/calendar/types";
import { composeBcp1928OfficeForDate } from "../../lib/content/bcp1928";
import type { EditionOfficeDocument } from "../../lib/content/officeDocument";
import { dayLabel } from "../../lib/office";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { lectionaryStyles } from "./styles";

type Office = "morning" | "evening";
const OFFICES: Office[] = ["morning", "evening"];
const OFFICE_LABEL = {
  morning: "Morning Prayer",
  evening: "Evening Prayer",
} as const;

type LessonNode = Extract<
  EditionOfficeDocument["sections"][number]["nodes"][number],
  { kind: "lesson" }
>;

function LessonBlock({
  label,
  lesson,
}: {
  label: string;
  lesson?: LessonNode;
}) {
  const styles = useThemedStyles(lectionaryStyles);
  const minheading = useMinheading();
  return (
    <View style={styles.lesson}>
      <LessonCitation
        style={minheading}
        label={label}
        citation={lesson?.ref ?? ""}
      />
      {!lesson || lesson.passages.length === 0 ? (
        <Text style={styles.lessonMissing}>
          {lesson?.ref ? "Reading text not available" : "No lesson appointed."}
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

export function Lectionary1928Screen({ date }: { date: CalendarDate }) {
  const styles = useThemedStyles(lectionaryStyles);
  const minheading = useMinheading();
  const [docs, setDocs] = useState<
    Record<Office, EditionOfficeDocument | null>
  >({
    morning: null,
    evening: null,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [morning, evening] = await Promise.all([
        composeBcp1928OfficeForDate(date, "morning", "1945").catch(() => null),
        composeBcp1928OfficeForDate(date, "evening", "1945").catch(() => null),
      ]);
      if (!cancelled) setDocs({ morning, evening });
    })();
    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Office Lectionary</Text>
        <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
        <Text style={styles.editionLabel}>
          1928 Book of Common Prayer (1945 revised lectionary)
        </Text>
      </View>
      {OFFICES.map((office) => {
        const doc = docs[office];
        const lessons = doc?.sections.find((s) => s.key === "lessons");
        const psalms = doc?.sections.find((s) => s.key === "psalms");
        const refs = (lessons?.nodes ?? []).filter(
          (n): n is LessonNode => n.kind === "lesson",
        );
        const psalmNodes = (psalms?.nodes ?? []).filter(
          (n) => n.kind === "psalm",
        );
        return (
          <View key={office}>
            <SectionHeadingRule text={OFFICE_LABEL[office]} />
            {psalmNodes.flatMap((node) =>
              node.kind === "psalm"
                ? (node.passages ?? []).map((p) => (
                    <View
                      key={`${office}-psalm-${p.ref}`}
                      style={styles.lesson}
                    >
                      <Text style={minheading}>Psalm {p.ref}</Text>
                      <PsalmText passage={p.passage} size="body" />
                    </View>
                  ))
                : [],
            )}
            <LessonBlock label="First Lesson" lesson={refs[0]} />
            <LessonBlock label="Second Lesson" lesson={refs[1]} />
          </View>
        );
      })}
    </View>
  );
}
