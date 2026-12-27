// Spots wording that tends to add pressure, so the page can suggest a softer angle.
// It only suggests: the writer can always send the note as it is. English only for now.

const PATTERNS = [
  /\blet (us|me|everyone|your \w+) down\b/i,
  /\b(top|good|high|best|full) (marks|rank|score|grades?)\b/i,
  /\b(rank|topper|percentile)\b/i,
  /\b(must|have to|need to|better) (pass|win|crack|clear|score|top)\b/i,
  /\b(make|made) (us|me|your \w+) proud\b/i,
  /\bdon'?t (fail|waste)\b/i,
  /\beverything depends\b/i,
];

export function addsPressure(text) {
  return PATTERNS.some((p) => p.test(text));
}
