// Packs an invitation or a set of sealed notes into a link, and unpacks it again.
// The data sits after the # in the link, which browsers do not send to the web host.
// "Sealed" means hidden until its day. It is NOT encryption: see docs/link-format.md.

export const VERSION = 1;
export const MAX_NOTE = 140;
export const MAX_NAME = 30;
export const KINDS = ["ordinary", "bad", "morning"];

const isId = (value) => typeof value === "string" && /^[a-z0-9]{8,32}$/.test(value);
const count = (s) => Array.from(s).length;

// Plain text only: no control characters, direction overrides, invisible fillers or towers of
// accents. Joiners (U+200C, U+200D) stay, because Hindi, Persian and emoji need them.
export function clean(value, max) {
  if (typeof value !== "string") return "";
  const text = value
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/[\u00ad\u115f\u1160\u200b\u200e\u200f\u2060-\u2064\u2800\u3164\ufeff\uffa0]/g, "")
    .replace(/(\p{M}{4})\p{M}+/gu, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text) ? Array.from(text).slice(0, max).join("") : "";
}

export function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unpack(text) {
  try {
    if (!/^[A-Za-z0-9_-]{1,8000}$/.test(text)) return null;
    const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return obj && typeof obj === "object" && obj.v === VERSION ? obj : null;
  } catch {
    return null;
  }
}

// Student -> writer
export function makeInvite(base, { name, date }) {
  const to = clean(name, MAX_NAME);
  if (!to) throw new Error("name is required");
  if (!isDate(date)) throw new Error("date must be YYYY-MM-DD");
  return `${base}#a=${pack({ v: VERSION, to, d: date })}`;
}

// Writer -> student
// `writer` is a random ID kept in the writer's browser, so a student can block them.
export function makeNotes(base, { id, writer, to, from, notes }) {
  const payload = { v: VERSION, id, w: writer, to: clean(to, MAX_NAME), from: clean(from, MAX_NAME) };
  if (!isId(id)) throw new Error("id is required");
  if (!isId(writer)) throw new Error("writer id is required");
  if (!payload.to) throw new Error("student name is required");
  if (!payload.from) throw new Error("writer name is required");
  let any = false;
  for (const kind of KINDS) {
    const raw = notes[kind] || "";
    if (count(raw.trim()) > MAX_NOTE) throw new Error(`${kind} note is too long`);
    const text = clean(raw, MAX_NOTE);
    if (text) {
      payload[kind] = text;
      any = true;
    }
  }
  if (!any) throw new Error("write at least one note");
  return `${base}#n=${pack(payload)}`;
}

// Returns {type:"invite"|"notes", ...} or null for anything damaged or unknown.
export function readLink(link) {
  const hash = String(link).split("#")[1] || "";
  const [, key, body] = /^([an])=(.+)$/.exec(hash) || [];
  const obj = key ? unpack(body) : null;
  if (!obj) return null;

  const to = clean(obj.to, MAX_NAME);
  if (key === "a") return to && isDate(obj.d) ? { type: "invite", to, date: obj.d } : null;

  const from = clean(obj.from, MAX_NAME);
  if (!to || !from || !isId(obj.id) || !isId(obj.w)) return null;
  const notes = {};
  for (const kind of KINDS) {
    const text = clean(obj[kind], MAX_NOTE);
    if (text) notes[kind] = text;
  }
  return Object.keys(notes).length ? { type: "notes", id: obj.id, writer: obj.w, to, from, notes } : null;
}

export function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function daysUntil(date, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - today) / 864e5);
}
