// All the screens, for three places:
//   app   inside the Android app, which passes itself in as window.SealedNotesAndroid
//   web   the public page where people write notes
//   test  on your own computer or in a claude.ai preview: both sides, with a date slider
// Add ?web to a local address to see the public page.

import { readLink, makeInvite, makeNotes, newId, clean, isDate, MAX_NOTE, KINDS } from "./notelink.js";
import * as Box from "./box.js";
import { TERMS, TERMS_VERSION } from "./terms.js";
import { addsPressure } from "./gentle.js";
import { REPORT_EMAIL, WEB_ADDRESS, APP_ID } from "./config.js";

const $ = (id) => document.getElementById(id);
const VIEWS = ["home", "terms", "setup", "receive", "bye", "inApp", "box", "write", "done"];
const native = window.SealedNotesAndroid || null;
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !location.search.includes("web");
const MODE = native ? "app" : local || window !== window.top ? "test" : "web";
const base = native ? WEB_ADDRESS || "https://sealed-notes.invalid/" : location.href.split(/[?#]/)[0];
document.querySelectorAll(".testOnly").forEach((e) => { e.hidden = MODE !== "test"; });
document.querySelectorAll(".appOnly").forEach((e) => { e.hidden = MODE !== "app"; });
$("goStudent").hidden = MODE === "web";

// In the app, Android keeps the data so the wallpaper can read it. In a browser, storage can be
// missing or full, so everything also works from memory.
const memory = {};
let storageWorks = true;
const store = native ? {
  get(key) { try { return JSON.parse(native.get(key)); } catch { return null; } },
  set(key, value) { return native.set(key, JSON.stringify(value)); },
  remove(key) { native.remove(key); },
  clear() { native.clear(); },
} : {
  get(key) {
    if (storageWorks) try { const v = localStorage.getItem(`sn.${key}`); return v === null ? null : JSON.parse(v); } catch { /* fall through */ }
    return memory[key] ?? null;
  },
  set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(`sn.${key}`, JSON.stringify(value)); return true; } catch { storageWorks = false; return false; }
  },
  remove(key) { delete memory[key]; try { localStorage.removeItem(`sn.${key}`); } catch { /* memory only */ } },
  clear() {
    for (const key of Object.keys(memory)) delete memory[key];
    try { Object.keys(localStorage).filter((k) => k.startsWith("sn.")).forEach((k) => localStorage.removeItem(k)); } catch { /* memory only */ }
  },
};

const pad = (n) => String(n).padStart(2, "0");
const realToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nice = (date, options) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const list = (names) => new Intl.ListFormat("en").format(names);
const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

let offset = MODE === "test" ? Number(store.get("offset")) || 0 : 0; // the test slider, in days
const today = () => Box.addDays(realToday(), offset);
let box = Box.loadBox(store.get("box"));
let invite = null;    // the invitation a writer is answering
let incoming = null;  // sealed notes waiting for the student to accept
let readIncoming = false;
let toSelf = false;
let afterTerms = null;
let drawnFor = "";

function show(view) {
  VIEWS.forEach((v) => { $(v).hidden = v !== view; });
  window.scrollTo(0, 0);
  // Tell screen readers and keyboards that a new screen has opened.
  const heading = $(view).querySelector("h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  document.title = `${heading.textContent} | Sealed Notes`;
}
function fail(id, text, field) {
  $(id).textContent = text;
  $(id).hidden = !text;
  if (text && field) $(field).focus();
}
const say = (text) => { $("status").textContent = text; };

// Always starts from what is saved, so another open tab can't undo a block or a delete.
function update(change) {
  const saved = Box.loadBox(store.get("box"));
  if (!saved) { box = null; home(); return false; }
  box = change(saved);
  if (!store.set("box", box)) say("This can't be saved here, so it will be gone when you close the page.");
  return true;
}
window.addEventListener("storage", (e) => {
  if (e.key !== null && e.key !== "sn.box") return;
  box = Box.loadBox(store.get("box"));
  if (!$("box").hidden) { if (box) drawBox(); else home(); }
});

async function copy(field, button) {
  const old = button.textContent;
  let text = "Copied";
  try { if (native) native.copy($(field).value); else await navigator.clipboard.writeText($(field).value); }
  catch { $(field).focus(); $(field).select(); text = "Press and hold the text to copy"; }
  button.textContent = text;
  announce(text);
  setTimeout(() => { button.textContent = old; }, 2000);
}
const live = document.body.appendChild(make("div", { role: "status" }));
live.setAttribute("role", "status");
live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
const announce = (text) => { live.textContent = ""; setTimeout(() => { live.textContent = text; }, 50); };

// Asks for a second tap before something that can't be undone.
function sure(button, question, act) {
  const text = button.textContent, label = button.getAttribute("aria-label");
  let armed = 0;
  button.onclick = () => {
    if (armed) { clearTimeout(armed); armed = 0; button.textContent = text; return act(); }
    button.textContent = question; button.setAttribute("aria-label", question); announce(question);
    armed = setTimeout(() => { armed = 0; button.textContent = text; if (label) button.setAttribute("aria-label", label); else button.removeAttribute("aria-label"); }, 5000);
  };
}
function smallButton(text, about, act, { danger, ask } = {}) {
  const b = make("button", { className: `small plain${danger ? " danger" : ""}`, textContent: text });
  b.setAttribute("aria-label", `${text}, ${about}`);
  if (ask) sure(b, ask, act); else b.onclick = act;
  return b;
}

// ---- Approval: nobody goes further without agreeing to the current wording ----
function withApproval(role, next, why = "") {
  if (store.get(`agreed.${role}`)?.version === TERMS_VERSION) return next();
  showTerms(role, () => { store.set(`agreed.${role}`, { version: TERMS_VERSION, at: new Date().toISOString() }); next(); }, true, why);
}
function showTerms(role, next, mustAgree, why = "") {
  $("termsTitle").textContent = TERMS[role].title;
  $("termsWhy").textContent = why;
  $("termsWhy").hidden = !why;
  $("points").replaceChildren(...TERMS[role].points.map(([head, text, link]) => {
    const li = make("li", {}, make("b", { textContent: head }), make("span", { textContent: link ? `${text} ` : text }));
    if (link) li.append(make("a", { href: link, target: "_blank", rel: "noopener", textContent: new URL(link).host }), ".");
    return li;
  }));
  $("agreeBox").checked = !mustAgree;
  $("agree").textContent = mustAgree ? "Continue" : "Back to my notes";
  $("decline").hidden = !mustAgree;
  $("termsError").hidden = true;
  afterTerms = next;
  show("terms");
}
$("agree").onclick = () => {
  $("termsError").hidden = $("agreeBox").checked;
  if ($("agreeBox").checked) afterTerms(); else $("agreeBox").focus();
};
$("agreeBox").onchange = () => { $("termsError").hidden = true; };
$("decline").onclick = () => {
  const from = invite?.to;
  if (from) return bye("That's fine", `Nothing was saved. If you change your mind, open ${from}'s link again.`, startWriter);
  incoming = null;
  show("home");
};
function bye(title, text, back) {
  $("byeTitle").textContent = title;
  $("byeText").textContent = text;
  $("byeBack").hidden = !back;
  $("byeBack").onclick = back;
  show("bye");
}

// ---- Student ----
function home() {
  $("homeError").hidden = true;
  if (box && MODE !== "web") withApproval("student", showBox, "The agreement has changed since you last read it."); else show("home");
}
function startStudent() {
  withApproval("student", () => {
    if (box) { if (incoming) addIncoming(); return showBox(); }
    if (incoming && !$("name").value) $("name").value = incoming.to;
    $("date").min = Box.addDays(today(), 1);
    fail("setupError", "");
    show("setup");
  });
}
$("setupForm").onsubmit = (e) => {
  e.preventDefault();
  const name = clean($("name").value, 30), date = $("date").value;
  if (!name) return fail("setupError", "Add a name your people will recognise.", "name");
  if (!isDate(date) || date <= today()) return fail("setupError", "Choose a date after today.", "date");
  box = Box.newBox({ name, date });
  $("setupForm").reset();
  say(store.set("box", box) ? "You're set. Now ask your people." : "This can't be saved here, so it will be gone when you close the page.");
  if (incoming) addIncoming();
  showBox();
};
$("setupForm").oninput = () => fail("setupError", "");
// Nobody sees a note, or can read it early, before agreeing.
function received(link) {
  withApproval("student", () => showReceive(link), `${link.from} sealed ${plural(Object.keys(link.notes).length, "note")} for you.`);
}
function showReceive(link) {
  incoming = link;
  readIncoming = false;
  $("receiveTitle").textContent = `${link.from} sealed ${plural(Object.keys(link.notes).length, "note")} for you`;
  $("receiveText").textContent = `${box && box.name !== link.to ? `They're addressed to ${link.to}. ` : ""}Each one opens on its own day. Only add notes from someone you know, because anyone can type any name.`;
  const copycat = box && Box.nameTaken(box, link);
  $("receiveWarn").hidden = !copycat;
  $("receiveWarn").textContent = copycat ? `You already have notes from another "${link.from}". This came from a different phone or browser, so check with them first.` : "";
  $("receiveWords").hidden = true;
  $("readFirst").hidden = false;
  $("blockFirst").hidden = !box;
  $("receiveStatus").textContent = "";
  show("receive");
}
const LABEL = { ordinary: "an ordinary day", bad: "a bad day", morning: "exam morning" };
$("readFirst").onclick = () => {
  readIncoming = true;
  $("receiveWords").replaceChildren(...KINDS.filter((k) => incoming.notes[k]).map((k) =>
    make("p", {}, make("b", { textContent: `For ${LABEL[k]}: ` }), make("span", { dir: "auto", textContent: incoming.notes[k] }))));
  $("receiveWords").hidden = false;
  $("readFirst").hidden = true;
  $("receiveWords").tabIndex = -1;
  $("receiveWords").focus();
};
$("accept").onclick = startStudent;
sure($("blockFirst"), "Their other notes will go too. Tap again to block", () => {
  const { writer, from } = incoming;
  incoming = null;
  update((b) => Box.blockWriter(b, writer, from));
  dropHash();
  say(`${from} is blocked. Nothing was added.`);
  if (box) showBox();
});
$("reportFirst").onclick = () => {
  $("receiveStatus").textContent = report(incoming.from, KINDS.filter((k) => incoming.notes[k]).map((k) => incoming.notes[k]).join("\n"));
};
$("refuse").onclick = () => { incoming = null; dropHash(); home(); };
// Once a link is dealt with, forget it, so a reload doesn't offer it again.
function dropHash() { try { history.replaceState(null, "", base); } catch { /* not allowed in some frames */ } }
function addIncoming() {
  const reply = incoming;
  let result;
  incoming = null;
  if (!update((b) => { const r = Box.addReply(b, reply, today(), { read: readIncoming }); result = r.result; return r.box; })) return;
  dropHash();
  const next = Box.nextOrdinary(box, today());
  const when = next ? ` Your next one opens ${next === Box.addDays(today(), 1) ? "tomorrow" : `on ${nice(next, { weekday: "long", day: "numeric", month: "long" })}`}.` : "";
  say({
    added: `Sealed. ${reply.from === "You" ? "Your notes are" : `${reply.from}'s notes are`} safely in.${when}`,
    duplicate: "You already added these notes.",
    blocked: "You blocked this sender, so nothing was added.",
    full: "You have as many notes as the app can hold, so nothing was added.",
  }[result]);
}

function showBox() { $("roughPanel").hidden = true; drawBox(); tab("app"); show("box"); }
function tab(name) {
  $("lockTab").hidden = name !== "lock";
  $("appTab").hidden = name !== "app";
  $("tabLock").setAttribute("aria-pressed", name === "lock");
  $("tabApp").setAttribute("aria-pressed", name === "app");
}
$("tabLock").onclick = () => tab("lock");
$("tabApp").onclick = () => tab("app");
function drawBox() {
  const now = today(), screen = Box.lockScreen(box, now);
  drawnFor = now;
  $("phoneDate").textContent = nice(now, { weekday: "long", day: "numeric", month: "long" });
  $("phoneTime").textContent = `${new Date().getHours()}:${pad(new Date().getMinutes())}`;
  $("phoneNote").hidden = !screen.note && !screen.waiting.length;
  if (screen.note) $("phoneNote").replaceChildren(screen.note.text, make("b", { textContent: screen.again ? `${screen.note.from}, again` : screen.note.from }));
  else $("phoneNote").replaceChildren(`Waiting for you: a note from ${list(screen.waiting)}`);
  $("phoneLeft").textContent = screen.left > 0 ? `${plural(screen.left, "day")} left` : screen.left === 0 ? "Today" : "That day is behind you";
  $("phoneMore").textContent = screen.more ? `${screen.more} more in the app` : screen.choose ? "Open Sealed Notes to choose tomorrow's note" : "";
  const next = Box.nextOrdinary(box, now);
  $("summary").textContent = [
    screen.left > 0 ? `${plural(screen.left, "day")} left.` : screen.left === 0 ? "Today's the day." : "That day is behind you. Another paper? Change the date in Settings.",
    screen.left > 0 && next ? `Your next note opens ${next === Box.addDays(now, 1) ? "tomorrow" : `on ${nice(next, { weekday: "long", day: "numeric", month: "long" })}`}.` : "",
  ].join(" ").trim();
  drawWallpaper();

  $("when").max = Math.max(1, Box.daysBetween(realToday(), box.date) + 1);
  $("when").value = offset;
  $("whenText").textContent = offset ? nice(now, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "Today";
  $("ask").value = `My exam is coming up and I'm collecting sealed notes to open along the way. Could you write me a few? No advice needed, just something from you: ${makeInvite(base, box)}`;
  $("waAsk").href = whatsapp($("ask").value);
  $("moveDate").value = box.date;
  $("blockedList").replaceChildren(...box.blocked.map((b) => make("p", {}, `Blocked: ${b.name} `,
    smallButton("Unblock", b.name, () => { update((x) => Box.unblock(x, b.writer)); say(`${b.name} can send you notes again. The old ones are gone.`); drawBox(); }))));
  drawMorning(screen.left);
  drawNotes();
}
// The Android wallpaper: "live" redraws itself, "still" is a picture for phones that refuse live ones.
function drawWallpaper() {
  if (!native) return;
  const state = native.wallpaper();
  $("wallpaperText").textContent = {
    live: "Your wallpaper is on. If you only see it on the home screen, use the second button.",
    still: "Your lock screen picture is on. It updates by itself each day.",
    off: "Choose \"Lock screen\" or \"Home and lock screens\" when your phone asks.",
  }[state];
  $("setLive").textContent = state === "live" ? "Set it again" : "Set the wallpaper";
}
$("setLive").onclick = () => native.setLive();
sure($("setStill"), "This replaces your lock screen picture, and some phones reset the clock style. Tap again to go on", () => {
  say(native.setStill() ? "Done. Lock your phone to see it." : "This phone didn't allow it.");
  drawWallpaper();
});
$("shareAsk").onclick = () => native.share($("ask").value);
$("shareReply").onclick = () => native.share($("reply").value);
$("pasteForm").onsubmit = (e) => {
  e.preventDefault();
  const link = findLink($("paste").value);
  if (link?.type !== "notes") return fail("pasteError", "There's no complete note link in that. Copy the whole message and try again.", "paste");
  $("pasteForm").reset();
  received(link);
};
$("pasteForm").oninput = () => fail("pasteError", "");
// Opens the WhatsApp app directly. A https://wa.me link would send the notes to a web server first.
const whatsapp = (text) => `whatsapp://send?text=${encodeURIComponent(text)}`;

// From the evening before, the student chooses which note greets them.
function drawMorning(left) {
  const notes = box.notes.filter((n) => n.kind === "morning" && !n.hidden);
  $("morningPanel").hidden = !notes.length || (left !== 0 && left !== 1);
  $("morningTitle").textContent = left === 1 ? "Choose tomorrow's note" : "Choose this morning's note";
  $("morningList").replaceChildren(...notes.map((n) => {
    const chosen = n.key === box.morningKey, open = Box.isOpen(n, box, today()), about = `morning note from ${n.from}`;
    const row = make("div", { className: "row" }, make("b", { textContent: chosen ? `${n.from}, chosen` : n.from }));
    if (open) row.append(make("div", { className: "words", dir: "auto", textContent: n.text }));
    row.append(make("br"));
    if (!chosen) row.append(smallButton("Use this one", about, () => { update((b) => Box.chooseMorning(b, n.key)); announce(`${n.from}'s note chosen`); drawBox(); }));
    if (!open) row.append(smallButton("Read it now", about, () => { update((b) => Box.openNote(b, n.key, today())); drawBox(); }));
    row.append(smallButton("Hide", about, () => hide(n), { ask: "Tap again to hide for good" }));
    return row;
  }));
}
function hide(n) { update((b) => Box.hideNote(b, n.key)); say("Hidden for good."); drawBox(); $("status").scrollIntoView({ block: "center" }); }

function drawNotes() {
  const kept = box.notes.filter((n) => !n.hidden);
  const sealed = kept.filter((n) => !Box.isOpen(n, box, today())).length;
  $("notesTitle").textContent = kept.length ? `Your notes: ${kept.length - sealed} open, ${sealed} sealed` : "Your notes";
  if (!kept.length) return $("notes").replaceChildren(make("p", { textContent: "Nothing here yet. Notes appear after you add someone's reply. You can start with one to yourself." }));
  $("notes").replaceChildren(...kept.map((n) => {
    const open = Box.isOpen(n, box, today()), about = `${n.from}, for ${LABEL[n.kind]}`;
    const row = make("div", { className: "note" },
      make("div", { className: "words", dir: "auto", textContent: open ? n.text : "Sealed" }),
      make("div", { className: "meta", textContent: about }));
    if (!open) row.append(smallButton("Read early", about, () => { update((b) => Box.openNote(b, n.key, today())); drawBox(); }, { ask: "Tap again to open it now" }));
    row.append(smallButton("Hide", about, () => hide(n), { ask: "This erases the words, so report it first if you need to. Tap again to hide" }));
    if (n.writer !== Box.SELF) {
      const others = Box.alsoFrom(box, n);
      row.append(
        smallButton("Block", about, () => { update((b) => Box.blockWriter(b, n.writer, n.from)); say(`${n.from}'s notes are gone, and new ones won't be added.`); drawBox(); $("status").scrollIntoView({ block: "center" }); },
          { danger: true, ask: others.length ? `This also removes ${list(others)}, sent from the same phone. Tap again to block` : "Tap again to block" }),
        smallButton("Report", about, () => { say(report(n.from, n.text)); $("status").scrollIntoView({ block: "center" }); }));
    }
    return row;
  }));
}
// Opens an email the student can read and change before sending. Returns what to tell them.
function report(from, words) {
  location.href = `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent("Report a note")}&body=${encodeURIComponent(`From: ${from}\nNote: ${words}\n\nWhat's wrong with it?\n`)}`;
  return `If no email opened, write to ${REPORT_EMAIL}. We only see what you send. If the note scared or threatened you, please show it to an adult you trust now.`;
}
$("when").oninput = () => { offset = Number($("when").value); store.set("offset", offset); say(""); $("roughPanel").hidden = true; drawBox(); };
$("rough").onclick = () => {
  let note;
  if (!update((b) => { const r = Box.roughDay(b, today()); note = r.note; return r.box; })) return;
  drawBox();
  $("roughWords").textContent = note ? note.text : "There are no more bad-day notes to open.";
  $("roughFrom").textContent = note ? note.from : "You could message one of your people now.";
  $("roughPanel").hidden = false;
  $("roughPanel").focus();
  $("roughPanel").scrollIntoView({ block: "center" });
};
$("moveDate").onchange = () => {
  const date = $("moveDate").value;
  if (!isDate(date) || date <= today()) { say("Choose a date after today."); $("moveDate").value = box.date; }
  else { update((b) => Box.changeDate(b, date, today())); say("Date changed. Sealed notes moved with it."); drawBox(); }
  $("status").scrollIntoView({ block: "center" });
};
$("copyAsk").onclick = () => copy("ask", $("copyAsk"));
$("playWriter").onclick = () => { invite = readLink(makeInvite(base, box)); startWriter(); };
$("self").onclick = () => { toSelf = true; invite = { to: box.name, date: box.date }; showWrite(); };
$("seeTerms").onclick = () => showTerms("student", showBox, false);
sure($("wipe"), "Notes can't be brought back. Tap again to delete everything", () => {
  store.clear(); box = null; offset = 0; dropHash();
  say(""); home();
});
// Redraw when the day changes while the page is open.
setInterval(() => { if (box && !$("box").hidden && today() !== drawnFor) drawBox(); }, 30000);

// ---- Writer ----
const draftKey = () => (toSelf ? "draft.self" : invite ? `draft.${invite.to}.${invite.date}` : "draft.new");
const sealedKey = () => (invite ? `sealed.${invite.to}.${invite.date}` : "sealed.new");
const FIELDS = [...KINDS, "to", "from"];
function startWriter() {
  toSelf = false;
  if (invite && Box.daysBetween(realToday(), invite.date) < 0) return bye("That date has passed", `This invitation was for an exam on ${nice(invite.date, { day: "numeric", month: "long", year: "numeric" })}. Ask ${invite.to} for a new link, or just message them.`);
  const why = invite ? `${invite.to} has an exam ${whenText(invite.date)} and would love a few short notes from you. No app, account or payment needed.` : "";
  withApproval("writer", () => { const sent = store.get(sealedKey()); if (invite && sent) showDone(sent); else showWrite(); }, why);
}
function whenText(date) {
  const left = Box.daysBetween(realToday(), date);
  return left > 1 ? `in ${left} days` : left === 1 ? "tomorrow" : "today";
}
function showWrite() {
  $("toField").hidden = Boolean(invite);
  $("fromField").hidden = toSelf;
  $("writeBack").hidden = !toSelf;
  $("writeTitle").textContent = toSelf ? "Notes to yourself" : invite ? `${invite.to}'s exam is ${whenText(invite.date)}` : "Write notes for someone";
  const draft = store.get(draftKey()) || {};
  FIELDS.forEach((f) => { $(f).value = draft[f] || ""; });
  fail("writeError", "");
  KINDS.forEach(measure);
  show("write");
}
function measure(kind) {
  const [counter, nudge] = $(kind).parentElement.querySelectorAll(".count, .nudge");
  const left = MAX_NOTE - Array.from($(kind).value.trim()).length;
  counter.textContent = left >= 0 ? `${left} characters left` : `${-left} too many`;
  const text = addsPressure($(kind).value) ? "This might feel like pressure on the day. Could it be about them, not the result?" : "";
  if (nudge.textContent !== text) nudge.textContent = text;
}
$("writeForm").oninput = (e) => {
  if (KINDS.includes(e.target.id)) measure(e.target.id);
  fail("writeError", "");
  store.set(draftKey(), Object.fromEntries(FIELDS.map((f) => [f, $(f).value])));
};
$("writeBack").onclick = () => { toSelf = false; invite = null; showBox(); };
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

  store.remove(draftKey());
  $("writeForm").reset();
  if (toSelf) {
    const own = Object.fromEntries(KINDS.map((k) => [k, clean(notes[k], MAX_NOTE)]).filter(([, t]) => t));
    toSelf = false; invite = null; readIncoming = false;
    incoming = { id: newId(), writer: Box.SELF, from, to, notes: own };
    addIncoming();
    return box && showBox();
  }
  let writer = store.get("writer");
  if (!writer) { writer = newId(); store.set("writer", writer); }
  const link = makeNotes(base, { id: newId(), writer, to, from, notes });
  const message = invite ? `I've sealed some notes for you. Tap to add them, no peeking: ${link}`
    : `I've sealed some notes for you to open before your exam. They stay hidden until the right day: ${link}`;
  const sent = { to, link, message };
  store.set(sealedKey(), sent);
  showDone(sent);
};
function showDone(sent) {
  $("reply").value = sent.message;
  $("reply").dataset.link = sent.link;
  $("waReply").href = whatsapp(sent.message);
  $("doneText").textContent = `Last step: send this to ${sent.to}. They get your notes only after you do.`;
  $("more").hidden = !invite;
  show("done");
}
$("copyReply").onclick = () => copy("reply", $("copyReply"));
$("playStudent").onclick = () => { invite = null; received(readLink($("reply").dataset.link)); };
$("more").onclick = () => showWrite();
$("again").onclick = () => { invite = null; dropHash(); startWriter(); };
sure($("forget"), "Sent it already? Tap again to remove", () => {
  store.remove(sealedKey());
  $("reply").value = ""; delete $("reply").dataset.link;
  invite = null; dropHash();
  bye("Removed", "Your notes are no longer saved on this phone. The message you sent still works.", home);
});
document.querySelectorAll("[data-go]").forEach((b) => {
  b.onclick = () => { invite = null; if (b.dataset.go === "writer") startWriter(); else startStudent(); };
});

// Inside a claude.ai preview the page has no public address, so copied links go nowhere.
$("preview").hidden = MODE !== "test" || window === window.top;

// ---- Opening a link ----
// Finds a link in whatever was shared or pasted: the whole message, or just the link.
function findLink(text) {
  const [, key, body] = /(?:#|sealednotes:\/\/)([an])[=/]([A-Za-z0-9_-]+)/.exec(text) || [];
  return key ? readLink(`#${key}=${body}`) : null;
}
function open(text) {
  invite = null; toSelf = false;
  const link = findLink(text);
  if (link?.type === "invite") { invite = link; return startWriter(); }
  if (link?.type === "notes") return MODE === "web" ? showInApp(link, text) : received(link);
  home();
  if (/#[an]=|sealednotes:/.test(text)) { $("homeError").hidden = false; say("That link looks cut off. Ask for it to be sent again."); }
}
function showInApp(link, text) {
  $("inAppTitle").textContent = `${link.from} sealed ${plural(Object.keys(link.notes).length, "note")} for ${link.to}`;
  const store = `https://play.google.com/store/apps/details?id=${APP_ID}`;
  $("openApp").href = `intent://n/${text.split("#n=")[1]}#Intent;scheme=sealednotes;package=${APP_ID};S.browser_fallback_url=${encodeURIComponent(store)};end`;
  show("inApp");
}

if (native) {
  // Called by MainActivity.kt.
  window.sealedNotes = {
    resume() { const text = native.takeLink(); if (text) open(text); else if (box && !$("box").hidden) drawBox(); },
    rough() { if (box) { home(); if (!$("box").hidden) $("rough").click(); } },
    back() { if (!$("box").hidden || !$("home").hidden) return false; invite = incoming = null; toSelf = false; home(); return true; },
  };
  open(native.takeLink());
} else {
  window.addEventListener("hashchange", () => open(location.href));
  open(location.href);
}
