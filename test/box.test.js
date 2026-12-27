import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../web/box.js";
import { TERMS } from "../web/terms.js";

const EXAM = "2027-04-02";
const reply = (n, notes = { ordinary: `o${n}`, bad: `b${n}`, morning: `m${n}` }) =>
  ({ id: `reply000${n}`, writer: `writer00${n}`, from: `P${n}`, to: "A", notes });
const boxWith = (count, today) => {
  let box = B.newBox({ name: "A", date: EXAM });
  for (let i = 1; i <= count; i++) box = B.addReply(box, reply(i), today).box;
  return box;
};
const days = (box) => box.notes.filter((n) => n.kind === "ordinary").map((n) => n.day);

test("ordinary notes spread evenly, one opens on the first day and none on exam day", () => {
  assert.deepEqual(days(boxWith(4, "2027-03-25")), ["2027-03-25", "2027-03-27", "2027-03-29", "2027-03-31"]);
});

test("a late reply changes future days only", () => {
  const box = boxWith(2, "2027-03-23");
  assert.deepEqual(days(box), ["2027-03-23", "2027-03-28"]);
  const later = B.addReply(box, reply(3), "2027-03-24").box;
  assert.equal(days(later)[0], "2027-03-23");
  assert.ok(days(later).slice(1).every((d) => d >= "2027-03-24" && d < EXAM));
});

test("more notes than days still all open before the exam", () => {
  assert.ok(days(boxWith(9, "2027-03-30")).every((d) => d >= "2027-03-30" && d < EXAM));
});

test("a reply that arrives on exam day opens straight away", () => {
  const box = boxWith(1, EXAM);
  assert.ok(box.notes.filter((n) => n.kind !== "bad").every((n) => B.isOpen(n, box, EXAM)));
});

test("the same reply is added once", () => {
  const { box, result } = B.addReply(boxWith(1, "2027-03-01"), reply(1), "2027-03-02");
  assert.equal(result, "duplicate");
  assert.equal(box.notes.length, 3);
});

test("morning notes stay sealed until exam day, then one shows and the rest wait in the app", () => {
  const box = boxWith(3, "2027-03-01");
  const morning = box.notes.filter((n) => n.kind === "morning");
  assert.ok(morning.every((n) => !B.isOpen(n, box, "2027-04-01") && B.isOpen(n, box, EXAM)));
  const screen = B.lockScreen(box, EXAM);
  assert.equal(screen.note.text, "m1");
  assert.equal(screen.more, 2);
});

test("a day with no note shows only the days left, and nothing after the exam", () => {
  const box = boxWith(1, "2027-03-01");
  assert.deepEqual(B.lockScreen(box, "2027-03-02"), { left: 31, note: null, more: 0 });
  assert.equal(B.lockScreen(box, "2027-04-03").note, null);
});

test("rough day opens one note at a time and then runs out", () => {
  let { box, note } = B.roughDay(boxWith(2, "2027-03-01"), "2027-03-05");
  assert.equal(note.text, "b1");
  assert.equal(B.lockScreen(box, "2027-03-05").note.text, "b1");
  ({ box, note } = B.roughDay(box, "2027-03-05"));
  assert.equal(note.text, "b2");
  assert.equal(B.lockScreen(box, "2027-03-05").note.text, "b2");
  assert.equal(B.roughDay(box, "2027-03-05").note, null);
});

test("hiding wipes the words, and blocking removes a writer and refuses their next reply", () => {
  const box = boxWith(2, "2027-03-01");
  const hidden = B.hideNote(box, "reply0001-ordinary");
  assert.equal(hidden.notes[0].text, "");
  assert.equal(B.lockScreen(hidden, "2027-03-01").note, null);
  const blocked = B.blockWriter(box, "writer001");
  assert.ok(blocked.notes.every((n) => n.writer !== "writer001"));
  assert.equal(B.addReply(blocked, { ...reply(1), id: "another01" }, "2027-03-02").result, "blocked");
});

test("reading early opens that note only", () => {
  const box = B.readEarly(boxWith(2, "2027-03-01"), "reply0002-morning");
  assert.deepEqual(box.notes.filter((n) => B.isOpen(n, box, "2027-03-01")).map((n) => n.text), ["o1", "m2"]);
});

test("moving the exam keeps every note and respreads the unopened ones", () => {
  const box = B.changeDate(boxWith(4, "2027-03-01"), "2027-03-10", "2027-03-05");
  assert.equal(box.notes.length, 12);
  assert.ok(days(box).every((d) => d < "2027-03-10"));
});

test("both approval pages cover age, privacy and where to find help", () => {
  for (const role of ["student", "writer"]) {
    const text = JSON.stringify(TERMS[role]);
    for (const must of ["13 or older", "not locked", "findahelpline.com"]) assert.ok(text.includes(must), `${role}: ${must}`);
  }
});
