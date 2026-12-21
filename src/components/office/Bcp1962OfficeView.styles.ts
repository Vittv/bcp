import { SERIF_FONT, SERIF_ITALIC_FONT } from "../../lib/fonts";
import { defineThemedStyles } from "../../lib/theme/themedStyles";
import { officeViewStyles } from "./OfficeView.styles";
import { officeDocumentStyles } from "./officeDocumentStyles";

export const bcp1962Styles = defineThemedStyles({
  ...officeDocumentStyles,
  dropCap: officeViewStyles.dropCap,
  dropCapRow: officeViewStyles.dropCapRow,
  dropCapRest: officeViewStyles.dropCapRest,
  dropCapBottom: officeViewStyles.dropCapBottom,
  dropCapWebWrap: officeViewStyles.dropCapWebWrap,
  dropCapWebWrapBottom: officeViewStyles.dropCapWebWrapBottom,
  dropCapWeb: officeViewStyles.dropCapWeb,
  dropCapWebBottom: officeViewStyles.dropCapWebBottom,
  dropCapWebText: officeViewStyles.dropCapWebText,
  headingText: { ...officeDocumentStyles.headingText, flexShrink: 1 },
  segmentedRow: {
    position: "relative",
    alignSelf: "flex-start",
    marginTop: 6,
    marginBottom: 4,
  },
  lessonBlock: {
    ...officeDocumentStyles.lessonBlock,
    paddingLeft: 0,
  },
  psalmBlock: {
    ...officeDocumentStyles.psalmBlock,
    paddingLeft: 0,
  },
  canticleTitle: officeDocumentStyles.canticleTitle,
  canticleFirstLine: {
    marginTop: 4,
  },
  verse: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
    marginTop: 12,
    marginBottom: 4,
  },
  // the family prayers read as one block each, so their titles take more air
  headingSpaced: {
    marginTop: 20,
  },
  label: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
  },
  readingText: { paddingLeft: 4 },
  anthemText: { marginTop: 8, marginBottom: 8 },
  lordsPrayerStart: { marginTop: 4 },
  lordsPrayerEnd: { marginBottom: 8 },
  speakerRow: officeViewStyles.speakerRow,
  speakerLabelCol: { ...officeViewStyles.speakerLabelCol, paddingRight: 4 },
  speakerLabelLeft: officeViewStyles.speakerLabelLeft,
  speakerTextCol: officeViewStyles.speakerTextCol,
  speakerTextColText: officeViewStyles.speakerTextColText,
});
