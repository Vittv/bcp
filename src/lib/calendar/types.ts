export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

// which prayer book's naming convention the calendar speaks in. 1979 counts
// Sundays from Pentecost; the 1662 family and 1962 count from Trinity and call
// Whitsunday by its English name. the IE is a 1662 revision for calendar purposes.
export type CalendarEdition = "1979" | "1662" | "1962" | "1662ie";

export type Season =
  | "advent"
  | "christmas"
  | "epiphany"
  | "lent"
  | "holy-week"
  | "easter"
  | "pentecost"
  | "after-pentecost";

export type Color =
  | "blue"
  | "purple"
  | "white"
  | "gold"
  | "green"
  | "red"
  | "black";

export type DolWeek =
  | { kind: "advent"; week: 1 | 2 | 3 | 4 }
  | { kind: "christmas-following" }
  | { kind: "epiphany-following" }
  | { kind: "epiphany"; week: number }
  | { kind: "last-epiphany" }
  | { kind: "lent"; week: number }
  | { kind: "holy-week" }
  | { kind: "easter-week" }
  | { kind: "easter"; week: number }
  | { kind: "pentecost" }
  | { kind: "after-pentecost"; proper: number };

export type DolDay =
  | { kind: "weekday"; weekday: number }
  | { kind: "special"; name: string };

// the 1979 Daily Office Lectionary's two-year cycle. "standard" follows the
// book's own alignment; "shifted" reads the other year for parishes a year out.
export type LectionaryCycle = "standard" | "shifted";

export interface DolSlot {
  year: 1 | 2;
  week: DolWeek;
  day: DolDay;
  evening?: DolDay;
  holyDay?: string;
}
