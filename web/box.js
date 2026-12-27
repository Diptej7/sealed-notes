// The student's box of notes: what opens on which day.
// No screen or storage code here, so the Android app can follow the same rules and tests.
// Every function returns a new box and leaves the old one alone. Dates are "YYYY-MM-DD".

const DAY = 864e5;
const ms = (date) => Date.parse(`${date}T00:00:00Z`);
export const addDays = (date, n) => new Date(ms(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((ms(to) - ms(from)) / DAY);

export const SELF = "self";      // too short to be a valid writer ID, so no link can claim it
export const MAX_REPLIES = 60;

export function newBox({ name, date }) {
  return { v: 2, name, date, notes: [], seen: [], blocked: [], morningKey: null };
}

// Saved data can be damaged or from an older version. Returns a usable box or null.
export function loadBox(raw) {
  const text = (x) => typeof x === "string";
  if (!raw || !text(raw.name) || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date) || !Array.isArray(raw.notes)) return null;
  const notes = raw.notes.filter((n) => n && text(n.key) && text(n.text) && text(n.from) && ["ordinary", "bad", "morning"].includes(n.kind));
  return {
    ...newBox(raw),
    notes: notes.map((n) => ({ ...n, writer: n.writer === "self0000" ? SELF : n.writer })),
    seen: Array.isArray(raw.seen) ? raw.seen.filter(text) : [],
    blocked: (Array.isArray(raw.blocked) ? raw.blocked : []).map((b) => (text(b) ? { writer: b, name: "Someone" } : b)).filter((b) => b && text(b.writer)),
    morningKey: text(raw.morningKey) ? raw.morningKey : null,
  };
}

// Places ordinary notes that have not opened yet. The very first opens tomorrow, never on
// the spot. After that they keep even gaps, and all of them open before exam day.
function spread(box, today) {
  const waiting = box.notes.filter((n) => n.kind === "ordinary" && !(n.day && n.day <= today));
  const started = box.notes.some((n) => n.kind === "ordinary" && n.day && n.day <= today);
  const left = daysBetween(today, box.date);
  const place = (i) => {
    if (left <= 1) return today;
    const step = started ? ((i + 1) * left) / (waiting.length + 1) : 1 + (i * (left - 1)) / waiting.length;
    return addDays(today, Math.min(left - 1, Math.max(1, Math.floor(step))));
  };
  const days = new Map(waiting.map((n, i) => [n.key, place(i)]));
  return { ...box, notes: box.notes.map((n) => (days.has(n.key) ? { ...n, day: days.get(n.key) } : n)) };
}

export function addReply(box, reply, today, { read = false } = {}) {
  if (box.blocked.some((b) => b.writer === reply.writer)) return { box, result: "blocked" };
  if (box.seen.includes(reply.id)) return { box, result: "duplicate" };
  if (box.seen.length >= MAX_REPLIES) return { box, result: "full" };
  const notes = Object.entries(reply.notes).map(([kind, text]) => ({
    key: `${reply.id}-${kind}`, writer: reply.writer, from: reply.from, kind, text,
    day: null, openedOn: null, early: read, hidden: false,
  }));
  const next = { ...box, notes: [...box.notes, ...notes], seen: [...box.seen, reply.id] };
  return { box: spread(next, today), result: "added" };
}

// True when someone else in the box already uses this name, so a copycat can be pointed out.
export function nameTaken(box, reply) {
  const plain = (s) => s.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return box.notes.some((n) => n.writer !== reply.writer && n.writer !== SELF && plain(n.from) === plain(reply.from));
}

// Morning notes that already opened stay open when the date moves to another paper.
export function changeDate(box, date, today) {
  const notes = box.notes.map((n) => (n.kind === "morning" && isOpen(n, box, today) ? { ...n, openedOn: n.openedOn || today } : n));
  return spread({ ...box, date, notes, morningKey: null }, today);
}

// Morning notes never open by themselves on exam day, except the one the student chose.
export function isOpen(note, box, today) {
  if (note.early || note.openedOn) return true;
  if (note.kind === "ordinary") return Boolean(note.day) && note.day <= today;
  if (note.kind === "bad") return false;
  return today > box.date || (today === box.date && note.key === box.morningKey);
}

// What the lock screen shows. Bad-day notes never appear here, because others can see the phone.
// On exam day with nothing chosen it shows who wrote, not what they wrote.
// android/.../NoteRules.kt repeats this function. shared/lockscreen-cases.json keeps them equal.
export const RETURN_EVERY = 3; // on quiet days, an opened note comes back every third day
export function lockScreen(box, today) {
  const left = daysBetween(today, box.date);
  const none = { left, note: null, more: 0, waiting: [], again: false, choose: false };
  if (left < 0) return none;
  const shown = box.notes.filter((n) => !n.hidden);
  if (left === 0) {
    const morning = shown.filter((n) => n.kind === "morning");
    const note = morning.find((n) => n.key === box.morningKey) || null;
    return { ...none, note, more: note ? morning.length - 1 : 0, waiting: note ? [] : [...new Set(morning.map((n) => n.from))] };
  }
  const choose = left === 1 && shown.some((n) => n.kind === "morning") && !shown.some((n) => n.key === box.morningKey);
  const ordinary = shown.filter((n) => n.kind === "ordinary" && n.day);
  const todays = ordinary.filter((n) => n.day === today);
  if (todays.length) return { ...none, choose, note: todays[0], more: todays.length - 1 };
  const opened = ordinary.filter((n) => n.day < today).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  if (!opened.length) return { ...none, choose };
  const quiet = daysBetween(opened[opened.length - 1].day, today);
  if (quiet % RETURN_EVERY) return { ...none, choose };
  return { ...none, choose, note: opened[(quiet / RETURN_EVERY - 1) % opened.length], again: true };
}

export function nextOrdinary(box, today) {
  return box.notes.filter((n) => n.kind === "ordinary" && !n.hidden && n.day > today).map((n) => n.day).sort()[0] || null;
}

// Opens the next bad-day note. note is null when none are left.
export function roughDay(box, today) {
  const note = box.notes.find((n) => n.kind === "bad" && !n.hidden && !n.early && !n.openedOn);
  if (!note) return { box, note: null };
  const next = openNote(box, note.key, today);
  return { box: next, note: next.notes.find((n) => n.key === note.key) };
}

const edit = (box, key, change) =>
  ({ ...box, notes: box.notes.map((n) => (n.key === key ? { ...n, ...change } : n)) });
export const openNote = (box, key, today) => edit(box, key, { openedOn: today });
export const chooseMorning = (box, key) => ({ ...box, morningKey: key });
export const hideNote = (box, key) =>
  ({ ...edit(box, key, { hidden: true, text: "" }), morningKey: box.morningKey === key ? null : box.morningKey });

// A writer ID belongs to a browser, so two people sharing a phone share it.
export const alsoFrom = (box, note) =>
  [...new Set(box.notes.filter((n) => n.writer === note.writer && n.from !== note.from).map((n) => n.from))];
export function blockWriter(box, writer, name) {
  const notes = box.notes.filter((n) => n.writer !== writer);
  const blocked = [...box.blocked.filter((b) => b.writer !== writer), { writer, name }];
  // Forget their replies too, so an old link works again after an unblock.
  const gone = box.notes.filter((n) => n.writer === writer).map((n) => n.key.slice(0, n.key.lastIndexOf("-")));
  return { ...box, notes, blocked, seen: box.seen.filter((id) => !gone.includes(id)), morningKey: notes.some((n) => n.key === box.morningKey) ? box.morningKey : null };
}
export const unblock = (box, writer) => ({ ...box, blocked: box.blocked.filter((b) => b.writer !== writer) });
