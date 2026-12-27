// Test version of the whole MVP1 flow in one page: student, writer and lock screen.
// The writer screens are meant to ship. The student screens stand in for the Android app.

import { readLink, makeInvite, makeNotes, newId, clean, isDate, MAX_NOTE, KINDS } from "./notelink.js";
import * as Box from "./box.js";
import { TERMS, TERMS_VERSION } from "./terms.js";
import { addsPressure } from "./gentle.js";

const $ = (id) => document.getElementById(id);
const VIEWS = ["home", "terms", "setup", "receive", "box", "write", "done"];
const base = location.href.split("#")[0];

// Browser storage can be missing or refuse, so everything also works from memory.
const memory = {};
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(`sn.${key}`)) ?? memory[key] ?? null; } catch { return memory[key] ?? null; } },
  set(key, value) { memory[key] = value; try { localStorage.setItem(`sn.${key}`, JSON.stringify(value)); } catch { /* memory only */ } },
  clear() {
    for (const key of Object.keys(memory)) delete memory[key];
    try { Object.keys(localStorage).filter((k) => k.startsWith("sn.")).forEach((k) => localStorage.removeItem(k)); } catch { /* memory only */ }
  },
};

const pad = (n) => String(n).padStart(2, "0");
const realToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nice = (date, options) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

let today = store.get("today") || realToday();
if (today < realToday()) today = realToday();
let box = store.get("box");
let invite = null;    // the invitation a writer is answering
let incoming = null;  // sealed notes waiting for the student to accept
let toSelf = false;
let afterTerms = null;

function show(view) {
  VIEWS.forEach((v) => { $(v).hidden = v !== view; });
  window.scrollTo(0, 0);
}
function fail(id, text, field) {
  $(id).textContent = text;
  $(id).hidden = !text;
  if (text && field) $(field).focus();
}
function save(next) { box = next; store.set("box", box); }
async function copy(field, button) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText($(field).value); button.textContent = "Copied"; }
  catch { $(field).focus(); $(field).select(); button.textContent = "Press and hold the text to copy"; }
  setTimeout(() => { button.textContent = old; }, 2000);
}

// ---- Approval: nobody goes further without agreeing to the current wording ----
function withApproval(role, next) {
  if (store.get(`agreed.${role}`)?.version === TERMS_VERSION) return next();
  showTerms(role, () => { store.set(`agreed.${role}`, { version: TERMS_VERSION, at: new Date().toISOString() }); next(); }, true);
}
function showTerms(role, next, mustAgree) {
  $("termsTitle").textContent = TERMS[role].title;
  $("points").replaceChildren(...TERMS[role].points.map(([head, text, link]) => {
    const li = document.createElement("li");
    const b = document.createElement("b"); b.textContent = head;
    const span = document.createElement("span"); span.textContent = link ? `${text} ` : text;
    li.append(b, span);
    if (link) {
      const a = document.createElement("a");
      Object.assign(a, { href: link, target: "_blank", rel: "noopener", textContent: new URL(link).host });
      li.append(a, ".");
    }
    return li;
  }));
  $("agreeBox").checked = !mustAgree;
  $("decline").hidden = !mustAgree;
  $("termsError").hidden = true;
  afterTerms = next;
  show("terms");
}
$("agree").onclick = () => {
  $("termsError").hidden = $("agreeBox").checked;
  if ($("agreeBox").checked) afterTerms();
};
$("decline").onclick = () => { invite = incoming = null; home(); };

// ---- Student ----
function home() { if (box) return showBox(); $("homeError").hidden = true; show("home"); }
function startStudent() {
  withApproval("student", () => {
    if (!box) {
      if (incoming && !$("name").value) $("name").value = incoming.to;
      $("date").min = Box.addDays(today, 1);
      fail("setupError", "");
      return show("setup");
    }
    if (incoming) addIncoming();
    showBox();
  });
}
$("setupForm").onsubmit = (e) => {
  e.preventDefault();
  const name = clean($("name").value, 30), date = $("date").value;
  if (!name) return fail("setupError", "Add a name your people will recognise.", "name");
  if (!isDate(date) || date <= today) return fail("setupError", "Choose a date after today.", "date");
  save(Box.newBox({ name, date }));
  $("setupForm").reset();
  if (incoming) addIncoming(); else say("Your box is ready. Now ask your people.");
  showBox();
};
function showReceive(link) {
  incoming = link;
  const count = Object.keys(link.notes).length;
  $("receiveTitle").textContent = `${link.from} sealed ${plural(count, "note")} for you`;
  $("receiveText").textContent = box?.name && box.name !== link.to
    ? `They're addressed to ${link.to}. You won't see the words until the right day.`
    : "You won't see the words until the right day. Only add notes from someone you know.";
  show("receive");
}
$("accept").onclick = startStudent;
$("refuse").onclick = () => { incoming = null; home(); };
function addIncoming() {
  const { box: next, result } = Box.addReply(box, incoming, today);
  save(next);
  say({ added: `Sealed. ${incoming.from}'s notes are in your box.`, duplicate: "You already added these notes.", blocked: "You blocked this person, so nothing was added." }[result]);
  incoming = null;
}
const say = (text) => { $("status").textContent = text; };

function showBox() { drawBox(); show("box"); }
function drawBox() {
  const screen = Box.lockScreen(box, today);
  $("phoneDate").textContent = nice(today, { weekday: "long", day: "numeric", month: "long" });
  $("phoneTime").textContent = `${new Date().getHours()}:${pad(new Date().getMinutes())}`;
  $("phoneNote").hidden = !screen.note;
  if (screen.note) {
    const b = document.createElement("b"); b.textContent = screen.note.from;
    $("phoneNote").replaceChildren(screen.note.text, b);
  }
  $("phoneLeft").textContent = screen.left > 0 ? `${plural(screen.left, "day")} left` : screen.left === 0 ? "Today" : "It's done. Be kind to yourself.";
  $("phoneMore").textContent = screen.more ? `${screen.more} more in the app` : "";

  $("when").max = Math.max(1, Box.daysBetween(realToday(), box.date) + 1);
  $("when").value = Box.daysBetween(realToday(), today);
  $("whenText").textContent = today === realToday() ? "Today" : nice(today, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  $("ask").value = `My exam is coming up and I'm collecting sealed notes to open along the way. Could you write me a few? No advice needed, just something from you: ${makeInvite(base, box)}`;
  $("moveDate").value = box.date;
  drawNotes();
}
const LABEL = { ordinary: "ordinary day", bad: "bad day", morning: "exam morning" };
function drawNotes() {
  const kept = box.notes.filter((n) => !n.hidden);
  const sealed = kept.filter((n) => !Box.isOpen(n, box, today)).length;
  $("notesTitle").textContent = kept.length ? `Your notes: ${kept.length - sealed} open, ${sealed} sealed` : "Your notes";
  if (!kept.length) {
    const p = document.createElement("p"); p.textContent = "Nothing here yet. Notes appear after you add someone's reply.";
    return $("notes").replaceChildren(p);
  }
  $("notes").replaceChildren(...kept.map((n) => {
    const open = Box.isOpen(n, box, today);
    const row = document.createElement("div"); row.className = "note";
    const words = document.createElement("div"); words.className = "words"; words.textContent = open ? n.text : "Sealed";
    const meta = document.createElement("div"); meta.className = "meta"; meta.textContent = `${n.from}, for ${n.kind === "morning" ? "exam morning" : `${n.kind === "bad" ? "a" : "an"} ${LABEL[n.kind]}`}`;
    row.append(words, meta);
    const button = (text, act, danger) => {
      const b = document.createElement("button"); b.className = `small plain${danger ? " danger" : ""}`; b.textContent = text;
      b.setAttribute("aria-label", `${text}, ${meta.textContent}`);
      b.onclick = act; row.append(b);
    };
    if (!open) button("Read early", () => { save(Box.readEarly(box, n.key)); drawBox(); });
    button("Hide", () => { save(Box.hideNote(box, n.key)); say("Hidden for good."); drawBox(); });
    if (n.writer !== "self0000") twoTap(button, `Block ${n.from}`, () => { save(Box.blockWriter(box, n.writer)); say(`${n.from}'s notes are gone, and new ones won't be added.`); drawBox(); });
    return row;
  }));
}
// Asks for a second tap before something that cannot be undone.
function twoTap(make, text, act) {
  make(text, (e) => { if (e.target.dataset.sure) return act(); e.target.dataset.sure = "1"; e.target.textContent = "Tap again to block"; }, true);
}
$("when").oninput = () => { today = Box.addDays(realToday(), Number($("when").value)); store.set("today", today); say(""); drawBox(); };
$("rough").onclick = () => {
  const { box: next, note } = Box.roughDay(box, today);
  save(next); drawBox();
  say(note ? `${note.from} wrote this for a day like today.` : "No bad-day notes left. You could message one of your people now.");
  $("phone").scrollIntoView({ block: "start" });
};
$("moveDate").onchange = () => {
  const date = $("moveDate").value;
  if (!isDate(date) || date <= today) { say("Choose a date after today."); $("moveDate").value = box.date; }
  else { save(Box.changeDate(box, date, today)); say("Date changed. Your notes moved with it."); drawBox(); }
  $("status").scrollIntoView({ block: "center" });
};
$("copyAsk").onclick = () => copy("ask", $("copyAsk"));
$("playWriter").onclick = () => { invite = readLink(makeInvite(base, box)); startWriter(); };
$("self").onclick = () => { toSelf = true; invite = { to: box.name, date: box.date }; showWrite(); };
$("seeTerms").onclick = () => showTerms("student", showBox, false);
$("wipe").onclick = () => {
  if (!$("wipe").dataset.sure) { $("wipe").dataset.sure = "1"; $("wipe").textContent = "Tap again to delete everything"; return; }
  store.clear(); box = null; today = realToday();
  delete $("wipe").dataset.sure; $("wipe").textContent = "Delete everything";
  say(""); home();
};

// ---- Writer ----
function startWriter() { toSelf = false; withApproval("writer", showWrite); }
function showWrite() {
  $("toField").hidden = Boolean(invite);
  $("fromField").hidden = toSelf;
  const left = invite ? Box.daysBetween(today, invite.date) : null;
  const when = left > 1 ? `in ${left} days` : left === 1 ? "tomorrow" : left === 0 ? "today" : null;
  $("writeTitle").textContent = toSelf ? "Notes to yourself" : !invite ? "Write notes for someone" : when ? `${invite.to}'s exam is ${when}` : `A few words for ${invite.to}`;
  fail("writeError", "");
  KINDS.forEach(measure);
  show("write");
}
function measure(kind) {
  const [counter, nudge] = $(kind).parentElement.querySelectorAll(".count, .nudge");
  const left = MAX_NOTE - Array.from($(kind).value.trim()).length;
  counter.textContent = left >= 0 ? `${left} characters left` : `${-left} too many`;
  nudge.hidden = !addsPressure($(kind).value);
  nudge.textContent = "This might feel like pressure on the day. Could it be about them, not the result?";
}
KINDS.forEach((kind) => { $(kind).oninput = () => measure(kind); });
$("writeForm").onsubmit = (e) => {
  e.preventDefault();
  const notes = Object.fromEntries(KINDS.map((k) => [k, $(k).value]));
  const to = invite?.to || clean($("to").value, 30);
  const from = toSelf ? "You" : clean($("from").value, 30);
  const long = KINDS.find((k) => Array.from(notes[k].trim()).length > MAX_NOTE);
  if (!to) return fail("writeError", "Add the name of the person it's for.", "to");
  if (!KINDS.some((k) => clean(notes[k], MAX_NOTE))) return fail("writeError", "Write at least one note first.", "ordinary");
  if (long) return fail("writeError", `Keep each note to ${MAX_NOTE} characters.`, long);
  if (!from) return fail("writeError", "Add your name so they know who it's from.", "from");

  let writer = toSelf ? "self0000" : store.get("writer");
  if (!writer) { writer = newId(); store.set("writer", writer); }
  const link = makeNotes(base, { id: newId(), writer, to, from, notes });
  $("writeForm").reset();
  if (toSelf) { toSelf = false; invite = null; incoming = readLink(link); addIncoming(); return showBox(); }
  const asked = Boolean(invite);
  invite = null;
  $("reply").value = asked ? `I've sealed some notes for you. Tap to add them, no peeking: ${link}`
    : `I've sealed some notes for you to open before your exam. They stay hidden until the right day: ${link}`;
  $("reply").dataset.link = link;
  $("doneText").textContent = `Now send this to ${to}. They won't see your words until the right day.`;
  show("done");
};
$("copyReply").onclick = () => copy("reply", $("copyReply"));
$("playStudent").onclick = () => showReceive(readLink($("reply").dataset.link));
$("again").onclick = () => { invite = null; startWriter(); };
document.querySelectorAll("[data-go]").forEach((b) => {
  b.onclick = () => { invite = null; if (b.dataset.go === "writer") startWriter(); else startStudent(); };
});

// Inside a claude.ai preview the page has no public address, so copied links go nowhere.
$("preview").hidden = window === window.top;

// ---- Opening a link ----
function open() {
  const link = readLink(location.href);
  if (link?.type === "invite") { invite = link; return startWriter(); }
  if (link?.type === "notes") return showReceive(link);
  home();
  if (/^#[an]=/.test(location.hash) && !box) $("homeError").hidden = false;
  if (/^#[an]=/.test(location.hash) && box) say("That link looks cut off. Ask for it to be sent again.");
}
window.addEventListener("hashchange", open);
open();
