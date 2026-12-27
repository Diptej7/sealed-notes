import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../../web/box.js";
import { readFileSync } from "node:fs";
import { TERMS } from "../../web/terms.js";

const EXAM = "2027-04-02";
const reply = (n, notes = { ordinary: `o${n}`, bad: `b${n}`, morning: `m${n}` }) =>
  ({ id: `reply000${n}`, writer: `writer00${n}`, from: `P${n}`, to: "A", notes });
const boxWith = (count, today) => {
  let box = B.newBox({ name: "A", date: EXAM });
  for (let i = 1; i <= count; i++) box = B.addReply(box, reply(i), today).box;
  return box;
};
const days = (box) => box.notes.filter((n) => n.kind === "ordinary").map((n) => n.day);
const key = (n, kind) => `reply000${n}-${kind}`;

test("no note opens the moment it is added; the first opens tomorrow and all open before the exam", () => {
  const box = boxWith(4, "2027-03-25");
  assert.deepEqual(days(box), ["2027-03-26", "2027-03-27", "2027-03-29", "2027-03-31"]);
  assert.ok(box.notes.every((n) => !B.isOpen(n, box, "2027-03-25")));
  assert.equal(B.nextOrdinary(box, "2027-03-25"), "2027-03-26");
});

test("a late reply changes future days only", () => {
  const box = boxWith(2, "2027-03-20");
  const later = B.addReply(box, reply(3), "2027-03-22").box;
  assert.equal(days(later)[0], "2027-03-21");
  assert.ok(days(later).slice(1).every((d) => d > "2027-03-22" && d < EXAM));
});

test("more notes than days still all open before the exam, and a day-before reply opens today", () => {
  assert.ok(days(boxWith(9, "2027-03-29")).every((d) => d > "2027-03-29" && d < EXAM));
  assert.deepEqual(days(boxWith(1, "2027-04-01")), ["2027-04-01"]);
});

test("the same reply is added once, and the box has a limit", () => {
  assert.equal(B.addReply(boxWith(1, "2027-03-01"), reply(1), "2027-03-02").result, "duplicate");
  let box = B.newBox({ name: "A", date: EXAM });
  for (let i = 0; i < B.MAX_REPLIES; i++) box = B.addReply(box, { ...reply(1), id: `flood${1000 + i}` }, "2027-03-01").box;
  assert.equal(B.addReply(box, reply(2), "2027-03-01").result, "full");
});

test("on exam day an unchosen note never shows its words, only who wrote", () => {
  const box = boxWith(3, "2027-03-01");
  const screen = B.lockScreen(box, EXAM);
  assert.equal(screen.note, null);
  assert.deepEqual(screen.waiting, ["P1", "P2", "P3"]);
  assert.ok(box.notes.filter((n) => n.kind === "morning").every((n) => !B.isOpen(n, box, EXAM)));
});

test("the chosen morning note is the one that shows, and hiding it clears the choice", () => {
  const box = B.chooseMorning(boxWith(3, "2027-03-01"), key(2, "morning"));
  assert.equal(B.lockScreen(box, "2027-04-01").note, null);
  const screen = B.lockScreen(box, EXAM);
  assert.equal(screen.note.text, "m2");
  assert.equal(screen.more, 2);
  assert.equal(B.lockScreen(B.hideNote(box, key(2, "morning")), EXAM).note, null);
});

test("bad-day notes open one at a time, run out, and never reach the lock screen", () => {
  let { box, note } = B.roughDay(boxWith(2, "2027-03-01"), "2027-03-09");
  assert.equal(note.text, "b1");
  assert.equal(B.lockScreen(box, "2027-03-09").note, null);
  ({ box, note } = B.roughDay(box, "2027-03-09"));
  assert.equal(note.text, "b2");
  assert.equal(B.roughDay(box, "2027-03-09").note, null);
});

test("hiding wipes the words", () => {
  const box = B.hideNote(boxWith(1, "2027-03-01"), key(1, "ordinary"));
  assert.equal(box.notes[0].text, "");
  assert.equal(B.lockScreen(box, "2027-03-02").note, null);
});

test("blocking refuses the next reply, names others on the same phone, and can be undone", () => {
  let box = B.addReply(boxWith(1, "2027-03-01"), { ...reply(2), writer: "writer001", from: "Mum" }, "2027-03-01").box;
  assert.deepEqual(B.alsoFrom(box, box.notes[0]), ["Mum"]);
  box = B.blockWriter(box, "writer001", "P1");
  assert.equal(box.notes.length, 0);
  const again = { ...reply(1), id: "another01" };
  assert.equal(B.addReply(box, again, "2027-03-02").result, "blocked");
  assert.equal(B.addReply(B.unblock(box, "writer001"), again, "2027-03-02").result, "added");
});

test("a second person using a name already in the box is noticed", () => {
  const box = boxWith(1, "2027-03-01");
  assert.ok(B.nameTaken(box, { writer: "stranger1", from: "p 1" }));
  assert.ok(!B.nameTaken(box, { writer: "writer001", from: "P1" }));
});

test("moving the exam keeps every note, respreads sealed ones and leaves opened morning notes open", () => {
  const moved = B.changeDate(boxWith(4, "2027-03-01"), "2027-03-10", "2027-03-05");
  assert.equal(moved.notes.length, 12);
  assert.ok(days(moved).every((d) => d < "2027-03-10"));
  const chosen = B.chooseMorning(boxWith(1, "2027-03-01"), key(1, "morning"));
  const next = B.changeDate(chosen, "2027-04-06", EXAM);
  assert.ok(B.isOpen(next.notes[2], next, "2027-04-03"));
});

test("damaged saved data is refused and older boxes are upgraded", () => {
  for (const bad of [null, 5, {}, { name: "A", date: "soon", notes: [] }, { name: "A", date: EXAM }]) assert.equal(B.loadBox(bad), null);
  const old = B.loadBox({ v: 1, name: "A", date: EXAM, notes: [null, { key: "k", text: "t", from: "You", kind: "bad", writer: "self0000" }], blocked: ["writer001"] });
  assert.equal(old.notes[0].writer, B.SELF);
  assert.deepEqual(old.blocked, [{ writer: "writer001", name: "Someone" }]);
});

test("both approval pages cover age, privacy and where to find help", () => {
  for (const role of ["student", "writer"]) {
    const text = JSON.stringify(TERMS[role]);
    for (const must of ["13 or older", "not locked", "findahelpline.com"]) assert.ok(text.includes(must), `${role}: ${must}`);
  }
});

// The Android wallpaper has its own copy of lockScreen. NoteRulesTest.kt runs these same cases.
for (const { name, today, box, expect } of JSON.parse(readFileSync(new URL("../../shared/lockscreen-cases.json", import.meta.url)))) {
  test(`lock screen: ${name}`, () => {
    const s = B.lockScreen(box, today);
    assert.deepEqual({ ...s, note: s.note && s.note.key }, expect);
  });
}
