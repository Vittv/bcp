/**
 * 1979 Book of Common Prayer edition surface: the base edition's canticles,
 * collects, lectionary, litany, offices, and psalter tables.
 *
 * App code keeps importing the per-concern facades in the parent folder, which
 * load one concern at a time; this barrel is for consumers that need the whole
 * edition surface at once.
 */
export * from "./canticles";
export * from "./collects";
export * from "./feast";
export * from "./lectionary";
export * from "./litany";
export * from "./officeDocument";
export * from "./offices";
export * from "./pages";
export * from "./psalter";
export * from "./psalterCycle";
export * from "./psalterDays";
export * from "./sanctorale";
export * from "./suggestedCanticles";
