// the 1979 office prints the Lord's Prayer in petitions; the same breaks give
// the other books' offices the same reading shape without changing any words
export function lordsPrayerLines(text: string): string[] {
  return text
    .split(
      /\s+(?=Give us this day)|\s+(?=And lead us not)|\s+(?=For thine is the kingdom)/,
    )
    .map((line) => line.trim())
    .filter(Boolean);
}
