import { Text, View } from "react-native";
import { CHROME_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";

export const SHORTCUTS: {
  group: string;
  rows: { keys: string[]; label: string }[];
}[] = [
  {
    group: "Reading",
    rows: [
      { keys: ["j", "↓"], label: "Scroll down" },
      { keys: ["k", "↑"], label: "Scroll up" },
      { keys: ["h", "←"], label: "Previous page" },
      { keys: ["l", "→"], label: "Next page" },
      { keys: ["d"], label: "Scroll half page down" },
      { keys: ["u"], label: "Scroll half page up" },
      { keys: ["g"], label: "Top of page" },
      { keys: ["G"], label: "Bottom of page" },
      { keys: ["f"], label: "Open link hints" },
      { keys: ["b"], label: "Toggle sidebar" },
      { keys: ["t"], label: "Toggle sections" },
      { keys: ["z"], label: "Zen mode" },
      { keys: ["Ctrl -"], label: "Smaller text" },
      { keys: ["Ctrl +"], label: "Larger text" },
      { keys: ["Ctrl+K"], label: "Search the whole prayer book" },
    ],
  },
  {
    group: "Picker",
    rows: [
      { keys: ["/"], label: "Open this page's picker" },
      { keys: ["C-j", "↓"], label: "Move down a list picker" },
      { keys: ["C-k", "↑"], label: "Move up a list picker" },
      { keys: ["Enter"], label: "Open selected item" },
    ],
  },
  {
    group: "Shortcuts & windows",
    rows: [
      { keys: ["?"], label: "Help & shortcuts" },
      { keys: ["Esc"], label: "Close modal" },
    ],
  },
];

function Key({ label }: { label: string }) {
  const styles = useThemedStyles(helpStyles);
  return <Text style={styles.key}>{label}</Text>;
}

export function HelpScreen() {
  const styles = useThemedStyles(helpStyles);
  return (
    <View>
      <Text style={styles.lead}>
        Global keyboard shortcuts, active whenever the app window is focused.
        Press the marked keys to move through the Daily Office without the
        mouse.
      </Text>
      {SHORTCUTS.map((group) => (
        <View key={group.group} style={styles.section}>
          <Text style={styles.group}>{group.group}</Text>
          {group.rows.map((row) => (
            <View key={row.keys.join("+")} style={styles.row}>
              <View style={styles.keys}>
                {row.keys.map((k) => (
                  <Key key={k} label={k} />
                ))}
              </View>
              <Text style={styles.label}>{row.label}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const helpStyles = defineThemedStyles({
  lead: {
    fontFamily: CHROME_FONT,
    fontWeight: "400",
    fontSize: 14,
    lineHeight: 21,
    color: "var(--text-secondary)",
    marginBottom: 20,
  },
  section: {
    marginBottom: 22,
  },
  group: {
    fontFamily: CHROME_FONT,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
    color: "var(--accent)",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  keys: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 96,
  },
  key: {
    fontFamily: '"JetBrains Mono", monospace',
    fontWeight: "500",
    fontSize: 13,
    color: "var(--text)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "var(--border-content)",
    backgroundColor: "var(--bg-raised)",
    fontVariant: ["tabular-nums"],
  },
  label: {
    fontFamily: CHROME_FONT,
    fontWeight: "400",
    fontSize: 14,
    color: "var(--text-secondary)",
  },
});
