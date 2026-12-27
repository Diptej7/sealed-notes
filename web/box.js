// The student's box of notes: what opens on which day.
// No screen or storage code here, so the Android app can follow the same rules and tests.
// Every function returns a new box and leaves the old one alone. Dates are "YYYY-MM-DD".

const DAY = 864e5;
const ms = (date) => Date.parse(`${date}T00:00:00Z`);
export const addDays = (date, n) => new Date(ms(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((ms(to) - ms(from)) / DAY);

export function newBox({ name, date, exam = "" }) {
  return { v: 1, name, date, exam, notes: [], seen: [], blocked: [] };
}

// Spreads ordinary notes that have not opened yet over the days left before the exam.
function spread(box, today) {
  const fixed = (n) => n.kind !== "ordinary" || (n.day && n.day <= today);
  const waiting = box.notes.filter((n) => !fixed(n));
  const left = daysBetween(today, box.date);
  // If a note already opened today, leave a gap before the next one. Otherwise start today.
  const usedToday = box.notes.some((n) => n.kind === "ordinary" && n.day === today);
  const place = (i) => {
    if (left <= 1) return today;
    if (!usedToday) return addDays(today, Math.floor((i * left) / waiting.length));
    return addDays(today, Math.max(1, Math.floor(((i + 1) * left) / (waiting.length + 1))));
  };
  const days = new Map(waiting.map((n, i) => [n.key, place(i)]));
  return { ...box, notes: box.notes.map((n) => (days.has(n.key) ? { ...n, day: days.get(n.key) } : n)) };
}

export function addReply(box, reply, today) {
  if (box.blocked.includes(reply.writer)) return { box, result: "blocked" };
  if (box.seen.includes(reply.id)) return { box, result: "duplicate" };
  const notes = Object.entries(reply.notes).map(([kind, text]) => ({
    key: `${reply.id}-${kind}`, writer: reply.writer, from: reply.from, kind, text,
    day: null, openedOn: null, early: false, hidden: false,
  }));
  const next = { ...box, notes: [...box.notes, ...notes], seen: [...box.seen, reply.id] };
  return { box: spread(next, today), result: "added" };
}

export const changeDate = (box, date, today) => spread({ ...box, date }, today);

export function isOpen(note, box, today) {
  if (note.early) return true;
  if (note.kind === "ordinary") return Boolean(note.day) && note.day <= today;
  if (note.kind === "bad") return Boolean(note.openedOn);
  return today >= box.date;
}

// What the lock screen shows: days left, at most one note, and how many more are in the app.
export function lockScreen(box, today) {
  const left = daysBetween(today, box.date);
  if (left < 0) return { left, note: null, more: 0 };
  const shown = box.notes.filter((n) => !n.hidden);
  const rough = shown.filter((n) => n.kind === "bad" && n.openedOn === today).slice(-1);
  const planned = shown.filter((n) => (left === 0 ? n.kind === "morning" : n.kind === "ordinary" && n.day === today));
  const all = [...rough, ...planned];
  return { left, note: all[0] || null, more: Math.max(0, all.length - 1) };
}

// Opens the next bad-day note. note is null when none are left.
export function roughDay(box, today) {
  const note = box.notes.find((n) => n.kind === "bad" && !n.hidden && !n.early && !n.openedOn);
  if (!note) return { box, note: null };
  const opened = { ...note, openedOn: today };
  const others = box.notes.filter((n) => n.key !== note.key);
  return { box: { ...box, notes: [...others, opened] }, note: opened };
}

const edit = (box, key, change) =>
  ({ ...box, notes: box.notes.map((n) => (n.key === key ? { ...n, ...change } : n)) });
export const readEarly = (box, key) => edit(box, key, { early: true });
export const hideNote = (box, key) => edit(box, key, { hidden: true, text: "" });

export function blockWriter(box, writer) {
  return { ...box, notes: box.notes.filter((n) => n.writer !== writer), blocked: [...new Set([...box.blocked, writer])] };
}
