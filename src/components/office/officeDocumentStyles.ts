import {
  MINHEADING_FONT,
  SERIF_FONT,
  SERIF_ITALIC_FONT,
} from "../../lib/fonts";
import { defineThemedStyles } from "../../lib/theme/themedStyles";

// one vertical step between the office's appointed blocks, so a lesson and a
// canticle sit the same distance apart in every edition and both directions
const BLOCK_GAP = 28;

// an appointed citation (psalm or lesson) reads as a minheading: a title for
// the passage that follows, not a rubric or a control
const citationTitle = {
  fontFamily: MINHEADING_FONT,
  fontWeight: "600",
  fontSize: 20,
  lineHeight: 27,
  color: "var(--text)",
} as const;

// the shared reading voice for every office edition. edition views extend this
// base so a change to the common prose rhythm, spacing, or typography lands in
// all offices at once.
export const officeDocumentStyles = defineThemedStyles({
  section: { marginBottom: 36 },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 18,
    marginBottom: 0,
    paddingBottom: 2,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-content)",
    position: "relative",
  },
  headingText: {
    marginTop: 0,
    marginBottom: 0,
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  beforeSectionHeading: {
    marginBottom: 20,
  },
  text: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
    marginTop: 8,
  },
  textPeople: { fontWeight: "700" },
  rubric: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--accent)",
    opacity: 0.85,
    marginTop: 4,
    marginBottom: 4,
  },
  rubricInline: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
  },
  speaker: {
    fontFamily: SERIF_FONT,
    fontWeight: "600",
    fontSize: 15,
    lineHeight: 30,
    color: "var(--accent)",
  },
  halfVerse: {
    paddingLeft: 20,
  },
  block: {
    marginTop: 8,
    marginBottom: 8,
  },
  // the first heading after a rule keeps only the text lead
  headingFirst: {
    marginTop: 8,
  },
  psalmBlock: {
    marginTop: BLOCK_GAP,
    paddingLeft: 4,
  },
  // the first psalm after a rule sits under it, not a block gap
  psalmBlockFirst: {
    marginTop: 0,
  },
  // a song follows its title directly
  psalmSong: {
    marginTop: 0,
  },
  // the psalm citation is a title, not a rubric: it takes the minheading rank.
  // the psalm block supplies the title-to-text lead, so spacing stays on the
  // block instead of the title
  psalmTitle: {
    ...citationTitle,
  },
  lessonBlock: {
    marginTop: BLOCK_GAP,
    paddingLeft: 4,
  },
  // the first lesson after a rule keeps only the text lead
  lessonBlockFirst: {
    marginTop: 8,
  },
  // the lesson citation matches the psalm title, with the position ("First
  // Lesson", "Gospel") leading the reference. the scripture block supplies the
  // title-to-text lead, so spacing stays on the block instead of the title
  lessonRef: {
    ...citationTitle,
  },
  canticleBlock: {
    marginTop: BLOCK_GAP,
    paddingLeft: 4,
  },
  // the first canticle after a rule sits under it, not a block gap
  canticleBlockFirst: {
    marginTop: 8,
  },
  canticleTitle: {
    marginTop: 0,
    marginBottom: 0,
    textAlign: "left",
  },
  collectText: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
    marginTop: 4,
    paddingLeft: 4,
  },
  controlRow: {
    position: "relative",
    marginTop: 8,
    marginBottom: 12,
  },
  canticleControl: {
    position: "relative",
    alignSelf: "flex-end",
    marginTop: 8,
    marginBottom: 4,
  },
  resetRow: {
    marginTop: 4,
    marginBottom: 24,
    alignItems: "flex-start",
  },
  notes: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "var(--border-content)",
  },
  noteText: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 13,
    lineHeight: 20,
    color: "var(--text-secondary)",
    marginTop: 2,
  },
});
