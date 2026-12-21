import { Fragment } from "react";
import { View } from "react-native";
import { SurfaceToneProvider } from "../../../lib/theme/surfaceTone";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../../lib/theme/themedStyles";
import { OFFICE_RESET_TOKEN, useHostedControls } from "../OfficeControlHost";
import { OfficePrintButton } from "../OfficeHeader";
import { TocChip } from "./TocChip";

/**
 * The TOC's action row, seated above the outline. "shared" is the drawer and
 * stacked TOC bar: the office reset leads and the bare print/toggle glyphs sit
 * at the right. "rail" is the desktop column's header, where the three read as
 * one chip row in toggle-print-reset order.
 */
export function OfficeTocBar({
  open,
  onToggle,
  layout = "shared",
  hideToggle = false,
}: {
  open: boolean;
  onToggle: () => void;
  layout?: "shared" | "rail";
  // the phone drawer, where the office bar already carries the TOC switch
  hideToggle?: boolean;
}) {
  const styles = useThemedStyles(tocBarStyles);
  const hosted = useHostedControls();
  const reset = hosted.get(OFFICE_RESET_TOKEN) ?? [];
  const resetNodes = reset.map(({ id, node }) => (
    <Fragment key={id}>{node}</Fragment>
  ));
  if (layout === "rail") {
    // the desktop rail's header keeps bare glyphs (hover only) so the
    // outline stays the loudest thing in the column
    return (
      <View style={styles.bar}>
        <TocChip open={open} onToggle={onToggle} compact bare />
        <OfficePrintButton />
        {resetNodes}
      </View>
    );
  }
  return (
    // the shared bar only exists on chrome (drawer, stacked sidebar TOC)
    <SurfaceToneProvider tone="chrome">
      <View style={styles.bar}>
        {resetNodes}
        <View style={styles.spacer} />
        <OfficePrintButton />
        {hideToggle ? null : (
          <TocChip open={open} onToggle={onToggle} compact bare />
        )}
      </View>
    </SurfaceToneProvider>
  );
}

const tocBarStyles = defineThemedStyles({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  spacer: {
    flex: 1,
  },
});
