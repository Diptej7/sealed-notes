import test from "node:test";
import assert from "node:assert/strict";
import { makeInvite, makeNotes, readLink, newId, daysUntil, isDate, clean } from "../../web/notelink.js";
import { addsPressure } from "../../web/gentle.js";

const BASE = "https://example.test/";
const id = "0123456789abcdef";
const writer = "fedcba9876543210";
const raw = (key, obj) => `${BASE}#${key}=${Buffer.from(JSON.stringify(obj)).toString("base64url")}`;

test("an invitation survives the round trip", () => {
  const link = makeInvite(BASE, { name: "Aarav", date: "2027-04-02" });
  assert.deepEqual(readLink(link), { type: "invite", to: "Aarav", date: "2027-04-02" });
});

test("notes in Hindi, Arabic and emoji survive the round trip", () => {
  const notes = { ordinary: "तुम कर लोगे", bad: "أنا فخور بك", morning: "Dinner at 8 👨‍👩‍👧❤️" };
  const link = makeNotes(BASE, { id, writer, to: "Aarav", from: "पापा", notes });
  assert.deepEqual(readLink(link), { type: "notes", id, writer, to: "Aarav", from: "पापा", notes });
});

test("the largest link we can make still opens, and stays under 3,000 characters", () => {
  // Emoji take 4 bytes each, the most any character can need.
  const [name, long] = ["😀".repeat(30), "😀".repeat(140)];
  const link = makeNotes(BASE, { id, writer, to: name, from: name, notes: { ordinary: long, bad: long, morning: long } });
  assert.ok(link.length < 3000, `was ${link.length}`);
  assert.equal(readLink(link).notes.morning, long);
});

test("the note text cannot be read at a glance in the link", () => {
  const link = makeNotes(BASE, { id, writer, to: "A", from: "Papa", notes: { morning: "dinner is at eight" } });
  assert.ok(!link.includes("dinner"));
});

test("damaged, cut-off or unknown links return null", () => {
  const link = makeNotes(BASE, { id, writer, to: "A", from: "B", notes: { bad: "hello there" } });
  for (const bad of ["", BASE, `${BASE}#n=`, `${BASE}#n=%%%`, link.slice(0, -9), link.replace("#n=", "#z="),
    raw("n", { v: 99, id, w: writer, to: "A", from: "B", bad: "x" }), raw("n", { v: 1, id, w: writer, to: "A", from: "B" }), raw("n", { v: 1, w: writer, to: "A", from: "B", bad: "x" }), raw("n", { v: 1, id, to: "A", from: "B", bad: "x" }), raw("n", { v: 1, id, w: writer, from: "B", bad: "x" }),
    raw("a", { v: 1, to: "A", d: "2027-02-30" }), raw("n", null)]) assert.equal(readLink(bad), null, bad);
});

test("a hand-made link cannot smuggle in long text, control characters or other fields", () => {
  const got = readLink(raw("n", { v: 1, id, w: writer, to: "A", from: "B", bad: "x\u202e\u0000y".padEnd(900, "z"), extra: "no" }));
  assert.equal(Array.from(got.notes.bad).length, 140);
  assert.ok(!/[\u0000\u202e]/.test(got.notes.bad));
  assert.equal(got.extra, undefined);
});

test("notes are refused when empty, too long or unsigned", () => {
  assert.throws(() => makeNotes(BASE, { id, writer, to: "A", from: "B", notes: {} }));
  assert.throws(() => makeNotes(BASE, { id, writer, to: "A", from: "B", notes: { bad: "x".repeat(141) } }));
  assert.throws(() => makeNotes(BASE, { id, writer, to: "A", from: " ", notes: { bad: "x" } }));
});

test("dates, ids and cleaning", () => {
  assert.equal(daysUntil("2027-04-02", new Date(2027, 2, 1, 23, 59)), 32);
  assert.equal(daysUntil("2027-04-02", new Date(2027, 3, 2, 0, 1)), 0);
  assert.ok(isDate("2028-02-29") && !isDate("2027-02-29"));
  assert.notEqual(newId(), newId());
  assert.equal(clean("  a \n b  ", 30), "a b");
});

test("pressure wording is spotted, kind wording is not", () => {
  for (const t of ["Don't let us down", "Get a good rank", "Make us proud", "You must crack it"]) assert.ok(addsPressure(t), t);
  for (const t of ["Don’t let us down", "Papa ka naam roshan karna", "नाम रोशन करना", "अच्छी रैंक लाना", "आमचं नाव मोठं कर", "papa ka sapna poora karna", "لا تخذلنا"]) assert.ok(addsPressure(t), t);
  for (const t of ["तुमने हार नहीं मानी", "घरी आलास की पुरणपोळी करते", "I'm proud of you", "Dinner is at eight", "You never let a hard thing stop you"]) assert.ok(!addsPressure(t), t);
});

test("invisible names are refused, stacked accents trimmed, and joined scripts kept", () => {
  assert.equal(clean("\u200b\u3164\u2800 \u200d", 30), "");
  assert.equal(clean("Pa\u200bpa", 30), "Papa");
  assert.ok(Array.from(clean("a" + "\u0301".repeat(50), 140)).length <= 6);
  for (const t of ["क्‍या", "می‌خواهم", "👩‍🎓", "🙂"]) assert.equal(clean(t, 30), t.normalize("NFC"));
});

test("no link can claim to be the student's own notes", () => {
  assert.equal(readLink(raw("n", { v: 1, id, w: "self", to: "A", from: "Papa", bad: "x" })), null);
});
