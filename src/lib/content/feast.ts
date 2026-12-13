/**
 * the resolved liturgy for a feast in one church. each edition adapts its own
 * tables to this shape, so shared UI and dispatch never branch on an edition.
 */
import type { FeastIdentity, FeastRank } from "../calendar/feastsByTradition";
import type { CollectPassage } from "./types";

export type FeastSlot = {
  morning: string[];
  evening: string[];
};

export type FeastLiturgy = {
  psalms: FeastSlot;
  /** "course" when the psalter's ordinary course fills in for missing propers. */
  psalmSource?: "proper" | "course";
  readings: FeastSlot;
  collect?: CollectPassage;
};

export type FeastDay = {
  slug: string;
  month: number;
  day: number;
  name: string;
  rank: FeastRank;
} & FeastLiturgy;

export type FeastResolver = (feast: FeastIdentity) => FeastLiturgy;

export function emptyLiturgy(): FeastLiturgy {
  return {
    psalms: { morning: [], evening: [] },
    readings: { morning: [], evening: [] },
  };
}

export function flattenPsalms(day: FeastDay): string[] {
  return [...day.psalms.morning, ...day.psalms.evening];
}

export function flattenReadings(day: FeastDay): string[] {
  return [...day.readings.morning, ...day.readings.evening];
}
