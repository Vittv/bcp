import { Text, View } from "react-native";
import type { CalendarDate } from "../../lib/calendar/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { lectionaryStyles } from "./styles";

export function Lectionary1928Screen({ date: _date }: { date: CalendarDate }) {
  const styles = useThemedStyles(lectionaryStyles);
  return (
    <View style={{ padding: 24, gap: 8 }}>
      <Text style={styles.title}>
        The 1928 daily office lectionary is not vendored yet.
      </Text>
      <Text style={styles.dateLabel}>
        Morning and Evening Prayer fixed texts are available from the Today
        view.
      </Text>
    </View>
  );
}
