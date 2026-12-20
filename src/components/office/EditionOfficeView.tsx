import type { ComponentProps, ReactNode } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
} from "../../lib/content/officeDocument";
import { scrollOfficeToTop } from "../../lib/office/scroll";
import { OFFICE_RESET_TOKEN, OfficePicker } from "./OfficeControlHost";
import { ControlChip } from "./OfficeControls";
import { OfficeSectionList } from "./OfficeSectionList";

/**
 * one edition's view adapter: the header row, the section list props, and the
 * reset action. The edition owns its state and node renderer; the scaffold
 * only lays them out.
 */
export type EditionViewAdapter<
  T extends EditionOfficeSection = EditionOfficeSection,
> = {
  header?: ReactNode;
  list: Omit<ComponentProps<typeof OfficeSectionList<T>>, "sections">;
  reset?: () => void;
  resetRowStyle?: StyleProp<ViewStyle>;
};

/** the shared office scaffold: one header, one section list, one reset row. */
export function EditionOfficeView<T extends EditionOfficeSection>({
  doc,
  adapter,
}: {
  doc: EditionOfficeDocument<T>;
  adapter: EditionViewAdapter<T>;
}) {
  return (
    <View>
      {adapter.header}
      <OfficeSectionList sections={doc.sections} {...adapter.list} />
      {adapter.reset ? (
        // the anchor style wraps the prose control only: hosted, the bare chip
        // is free to sit in a rail footer or a bar
        <OfficePicker
          anchor={OFFICE_RESET_TOKEN}
          anchorStyle={adapter.resetRowStyle}
        >
          <ControlChip
            label="Reset this office"
            tooltip="Resets all pickers to default"
            accessibilityLabel="Reset this office"
            onPress={() => {
              adapter.reset?.();
              scrollOfficeToTop();
            }}
          />
        </OfficePicker>
      ) : null}
    </View>
  );
}
