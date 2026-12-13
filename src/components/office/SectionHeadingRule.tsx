import type { ReactNode } from "react";
import { Text, View } from "react-native";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useSectionHeading } from "./contentHeadings";
import { MenuAnchor } from "./OfficeControls";
import { officeDocumentStyles } from "./officeDocumentStyles";
import { StickyHeading } from "./StickyHeading";

const styles = defineThemedStyles({
  headingText: { ...officeDocumentStyles.headingText, flexShrink: 1 },
  headingRow: officeDocumentStyles.headingRow,
  stackedRow: {
    position: "relative",
    alignSelf: "flex-start",
    marginTop: 6,
    marginBottom: 4,
  },
});

/** one section rule, with an optional inline or stacked control. */
export function SectionHeadingRule({
  text,
  sticky = false,
  control,
  layout = "row",
}: {
  text: string;
  sticky?: boolean;
  control?: ReactNode;
  layout?: "row" | "stacked";
}) {
  const sectionHeading = useSectionHeading();
  const s = useThemedStyles(styles);
  if (!control) {
    return (
      <StickyHeading sticky={sticky}>
        <Text style={sectionHeading}>{text}</Text>
      </StickyHeading>
    );
  }
  if (layout === "stacked") {
    return (
      <StickyHeading sticky={sticky} withControl>
        <View>
          <Text style={sectionHeading}>{text}</Text>
          <MenuAnchor style={s.stackedRow}>{control}</MenuAnchor>
        </View>
      </StickyHeading>
    );
  }
  return (
    <StickyHeading sticky={sticky} withControl>
      <MenuAnchor style={s.headingRow}>
        <Text style={[sectionHeading, s.headingText]}>{text}</Text>
        {control}
      </MenuAnchor>
    </StickyHeading>
  );
}
