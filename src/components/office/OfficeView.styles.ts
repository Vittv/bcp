import {
  CHROME_FONT,
  DROP_CAP_FONT,
  SERIF_FONT,
  SERIF_ITALIC_FONT,
} from "../../lib/fonts";
import { defineThemedStyles } from "../../lib/theme/themedStyles";
import { officeDocumentStyles } from "./officeDocumentStyles";

export const officeViewStyles = defineThemedStyles({
  ...officeDocumentStyles,
  rubric: { ...officeDocumentStyles.rubric, marginTop: 8, marginBottom: 0 },
  headingRow: {
    ...officeDocumentStyles.headingRow,
    // the picker's menu has to out-rank the office text that follows it
    position: "relative",
  },
  headingText: { ...officeDocumentStyles.headingText, flexShrink: 1 },
  // below the raised dropdown layer, so an open menu is not split by a pinned heading
  stickyHeader: {
    position: "sticky",
    // clear the top bar with a little air
    top: -8,
    backgroundColor: "var(--bg)",
    zIndex: 4,
    isolation: "isolate",
  },
  stickyHeaderControl: {
    position: "sticky",
    top: -8,
    backgroundColor: "var(--bg)",
    zIndex: 4,
    isolation: "isolate",
  },
  // a heading holding a picker must out-rank the text that follows it, even
  // on the last section where the heading itself is not sticky
  controlLayer: {
    position: "relative",
    zIndex: 5,
  },
  psalmCycleRow: {
    alignSelf: "flex-start",
    marginTop: 8,
    marginBottom: 4,
  },
  // the section rule above the first psalm already spaces it
  psalmBlockFirst: {
    marginTop: 8,
  },
  controlOnlyRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 4,
    marginBottom: 2,
  },
  controlOnlyRowFull: {
    marginTop: 4,
    marginBottom: 2,
  },
  // a menu node sits under its rubric, taking the full column; stretch keeps
  // the picker inside it resolvable to the panel width under a flex-start parent
  menuControlRow: {
    alignSelf: "stretch",
    marginTop: 4,
    marginBottom: 2,
  },
  rubricRepeatAntiphon: {
    marginTop: 16,
  },
  // the printed citation a menu reading names after its passage
  textCitation: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    marginTop: 2,
    marginBottom: 4,
  },
  textCitationInline: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
  },
  dropCapRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 8,
  },
  dropCap: {
    fontFamily: DROP_CAP_FONT,
    fontSize: 72,
    lineHeight: 66,
    fontWeight: "400",
    color: "var(--text)",
    marginRight: 4,
    marginTop: -10,
  },
  dropCapCompact: {
    fontSize: 60,
    lineHeight: 56,
  },
  dropCapBottom: {
    marginTop: -34,
    marginBottom: 0,
  },
  dropCapCompactBottom: {
    marginTop: -26,
    marginBottom: 0,
  },
  dropCapRest: {
    flex: 1,
  },
  dropCapWebWrap: {
    marginTop: 8,
  },
  dropCapWebWrapBottom: {
    marginTop: 32,
  },
  dropCapWeb: {
    marginRight: 5,
    marginTop: -4,
    marginBottom: -6,
  },
  dropCapWebBottom: {
    marginTop: -34,
    marginBottom: 0,
  },
  dropCapWebCompact: {
    marginTop: -2,
    marginBottom: -4,
  },
  dropCapWebCompactBottom: {
    marginTop: -26,
    marginBottom: 0,
  },
  dropCapWebText: {
    marginTop: 0,
  },
  speakerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 8,
  },
  speakerLabelCol: {
    flexShrink: 0,
    paddingRight: 6,
  },
  speakerLabelColAuto: {
    // single speaker: text follows right after, no extra alignment padding
  },
  speakerLabelRight: {
    textAlign: "right",
  },
  speakerLabelLeft: {
    textAlign: "left",
  },
  speakerTextCol: {
    flex: 1,
  },
  speakerTextColText: {
    marginTop: 0,
  },
  lessonBlock: {
    paddingLeft: 4,
  },
  lessonRow: {
    ...officeDocumentStyles.lessonBlock,
  },
  lessonRowFirst: {
    marginTop: 8,
  },
  lessonRef: officeDocumentStyles.lessonRef,
  blockHeading: {
    marginTop: 28,
  },
  blockHeadingFirst: {
    marginTop: 8,
  },
  lessonMissing: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    marginTop: 4,
  },
  canticleBlock: officeDocumentStyles.canticleBlock,
  canticleBlockFirst: {
    marginTop: 8,
  },
  // the title takes the shared subheading voice (the same one Venite and
  // Jubilate use); the block's own top margin opens it, so the subheading's
  // default leading space is dropped
  canticleHeading: {
    marginTop: 0,
    marginBottom: 0,
    textAlign: "left",
  },
  canticleLatin: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    marginTop: 4,
    marginBottom: 0,
  },
  canticleSection: {
    fontFamily: CHROME_FONT,
    fontWeight: "600",
    fontSize: 13,
    letterSpacing: 0.4,
    color: "var(--text-secondary)",
    marginTop: 10,
    marginBottom: 2,
  },
  canticleVerse: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
    marginTop: 4,
  },
  canticleControlRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 2,
  },
  canticleNone: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
  },
  // the day collect's block follows its subheading node ("The Collect of the
  // Day"), so the block carries no top margin of its own; the proper title
  // rides under the heading as the label voice
  collectBlock: {
    marginBottom: 10,
    paddingLeft: 4,
  },
  collectLabel: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    marginBottom: 2,
  },
  collectAppointment: {
    fontFamily: CHROME_FONT,
    fontSize: 15,
    lineHeight: 22,
    color: "var(--text-secondary)",
    marginBottom: 4,
  },
  collectText: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
  },
  // the subheading on the title opens the block, so the wrapper stays margin-free
  fixedCollectBlock: {
    marginBottom: 10,
    paddingLeft: 4,
  },
  fixedCollectText: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
  },
});
