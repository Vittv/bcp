import { useMemo, useState } from "react";
import { Platform, Text } from "react-native";
import { feastBySlug } from "../../lib/calendar/feastsByTradition";
import {
  sanctoraleBySlug,
  tokenizeSanctoraleMentions,
} from "../../lib/calendar/sanctorale";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useSaintPopover } from "./SaintPopover";

function MentionLink({
  slug,
  text,
  todaySlug,
  collect,
}: {
  slug: string;
  text: string;
  todaySlug?: string;
  collect?: boolean;
}) {
  const { openSaint } = useSaintPopover();
  const styles = useThemedStyles(mentionStyles);
  const [hovered, setHovered] = useState(false);
  // SAFETY: react-native-web supports pointer hover props on Text; RN types omit them.
  const hoverProps = (
    Platform.OS === "web"
      ? {
          onPointerEnter: () => setHovered(true),
          onPointerLeave: () => setHovered(false),
        }
      : {}
  ) as { onPointerEnter?: () => void; onPointerLeave?: () => void };
  return (
    <Text
      onPress={() => openSaint(slug)}
      {...hoverProps}
      style={[
        styles.mention,
        collect && styles.collectMention,
        hovered && styles.mentionHover,
        slug === todaySlug && styles.mentionToday,
      ]}
      accessibilityRole="button"
    >
      {text}
    </Text>
  );
}

// a text run with saint names rendered as tappable mentions. saints are
// linked by exact-case surface (word-boundary guarded), so first names in
// prose ("we bring before you all you saints" style bodies) never fire.
// the commemoration of the day is picked out in a stronger accent.
export function MentionedText({
  text,
  todaySlug,
  slug,
  collect,
}: {
  text: string;
  todaySlug?: string;
  /** link the whole run to this feast, whatever its printed wording. */
  slug?: string;
  /** emphasize the link when it names a collect. */
  collect?: boolean;
}) {
  const runs = useMemo(() => tokenizeSanctoraleMentions(text), [text]);
  // a slug links the whole run to its feast, whatever the printed title
  const forcedSlug = slug
    ? (sanctoraleBySlug(slug)?.slug ?? (feastBySlug(slug) ? slug : undefined))
    : undefined;
  if (forcedSlug) {
    return (
      <MentionLink
        slug={forcedSlug}
        text={text}
        todaySlug={todaySlug}
        collect={collect}
      />
    );
  }
  // keyed by text start-offset (not the array index): unique and stable
  // even when the same surface repeats, and purely positional
  let cursor = 0;
  return (
    <>
      {runs.map((run) => {
        const key = cursor;
        cursor += run.text.length;
        if (!run.entry) {
          return (
            <Text key={key} style={collect ? { fontWeight: "600" } : undefined}>
              {run.text}
            </Text>
          );
        }
        const entry = run.entry;
        return (
          <MentionLink
            key={key}
            slug={entry.slug}
            text={run.text}
            todaySlug={todaySlug}
            collect={collect}
          />
        );
      })}
    </>
  );
}

const mentionStyles = defineThemedStyles({
  mention: {
    color: "var(--accent)",
    textDecorationLine: "underline" as const,
    textDecorationColor: "var(--accent)",
    textDecorationStyle: "solid" as const,
    cursor: "pointer",
  },
  mentionHover: {
    textDecorationLine: "none" as const,
  },
  collectMention: {
    fontWeight: "600",
  },
  mentionToday: {
    fontWeight: "600",
  },
});
