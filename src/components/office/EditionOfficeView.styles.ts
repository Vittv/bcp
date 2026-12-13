import { SERIF_FONT, SERIF_ITALIC_FONT } from "../../lib/fonts";
import { defineThemedStyles } from "../../lib/theme/themedStyles";
import { officeViewStyles } from "./OfficeView.styles";
import { officeDocumentStyles } from "./officeDocumentStyles";

export const bcp1662Styles = defineThemedStyles({
  ...officeDocumentStyles,
  dropCap: officeViewStyles.dropCap,
  dropCapRow: officeViewStyles.dropCapRow,
  dropCapRest: officeViewStyles.dropCapRest,
  dropCapBottom: officeViewStyles.dropCapBottom,
  dropCapCompact: officeViewStyles.dropCapCompact,
  dropCapCompactBottom: officeViewStyles.dropCapCompactBottom,
  dropCapWebWrap: officeViewStyles.dropCapWebWrap,
  dropCapWebWrapBottom: officeViewStyles.dropCapWebWrapBottom,
  dropCapWeb: officeViewStyles.dropCapWeb,
  dropCapWebBottom: officeViewStyles.dropCapWebBottom,
  dropCapWebCompact: officeViewStyles.dropCapWebCompact,
  dropCapWebCompactBottom: officeViewStyles.dropCapWebCompactBottom,
  dropCapWebText: officeViewStyles.dropCapWebText,
  speakerRow: officeViewStyles.speakerRow,
  speakerLabelCol: { ...officeViewStyles.speakerLabelCol, paddingRight: 4 },
  speakerLabelRight: officeViewStyles.speakerLabelRight,
  speakerLabelLeft: officeViewStyles.speakerLabelLeft,
  speakerTextCol: officeViewStyles.speakerTextCol,
  speakerTextColText: officeViewStyles.speakerTextColText,
  headingText: { ...officeDocumentStyles.headingText, flexShrink: 1 },
  // 1662 keeps tighter lesson and canticle openings than the 1979 block rhythm
  lessonBlock: {
    ...officeDocumentStyles.lessonBlock,
    marginTop: 16,
    paddingLeft: 0,
  },
  lessonRef: {
    ...officeDocumentStyles.lessonRef,
    marginTop: 4,
    marginBottom: 4,
  },
  psalmBlock: {
    ...officeDocumentStyles.psalmBlock,
    marginTop: 10,
    marginBottom: 12,
    paddingLeft: 0,
  },
  canticleBlock: {
    ...officeDocumentStyles.canticleBlock,
    marginTop: 4,
    paddingLeft: 0,
  },
  canticleTitle: {
    ...officeDocumentStyles.canticleTitle,
    marginTop: 4,
  },
  // printed citations are dimmed, like 1979 inline citations
  citation: officeDocumentStyles.rubricInline,
  psalmSource: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    marginTop: 4,
  },
  occasionalBlock: {
    marginTop: 4,
    marginBottom: 12,
  },
  occasionalTitle: {
    marginTop: 2,
  },
  lordsPrayerBlock: {
    marginBottom: 16,
  },
  psalmPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
    marginBottom: 12,
  },
  psalmToggle: {
    borderWidth: 1,
    borderColor: "var(--border)",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "var(--surface)",
  },
  psalmToggleOn: {
    backgroundColor: "var(--accent)",
    borderColor: "var(--accent)",
  },
  psalmToggleText: {
    fontFamily: SERIF_FONT,
    fontSize: 15,
    color: "var(--text)",
  },
  psalmToggleTextOn: {
    color: "var(--bg)",
  },
  placeholder: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    opacity: 0.8,
    marginTop: 4,
    marginBottom: 4,
  },
  label: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
  },
  muted: {
    color: "var(--text-secondary)",
  },
});
