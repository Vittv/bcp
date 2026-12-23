import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { NavArrows, noSelect } from "../reference/shared";
import { sharedStyles } from "../reference/styles";
import { lectionaryStyles } from "./styles";

export function LectionaryBar({
  leading,
  isToday,
  onPrevDate,
  onNextDate,
  onToday,
}: {
  leading?: ReactNode;
  isToday: boolean;
  onPrevDate: () => void;
  onNextDate: () => void;
  onToday: () => void;
}) {
  const barStyles = useThemedStyles(sharedStyles);
  const styles = useThemedStyles(lectionaryStyles);
  return (
    <View style={[barStyles.bar, noSelect]}>
      <View style={barStyles.barLeft}>{leading}</View>
      <View style={barStyles.barRight}>
        <Pressable
          style={({ hovered }) => [
            styles.dayBtn,
            hovered && barStyles.barHover,
          ]}
          onPress={onToday}
          disabled={isToday}
          accessibilityLabel="Today"
          accessibilityRole="button"
        >
          <Text style={[styles.dayBtnText, isToday && styles.dayBtnTextActive]}>
            Today
          </Text>
        </Pressable>
        {/* day arrows reusing the scripture sections' square arrow buttons */}
        <NavArrows
          onPrev={onPrevDate}
          onNext={onNextDate}
          prevLabel="Previous day"
          nextLabel="Next day"
        />
      </View>
    </View>
  );
}
