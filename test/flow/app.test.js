// Every problem found in testing has a test here, so it can't quietly come back.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { openApp, fromToday, view, go, agree, twice, moveTo, makeBox, receive, seal } from "./helpers.js";

let app;
before(async () => { app = await openApp(); });
after(async () => { await app?.close(); });

// Each check gets its own browser profile, and any script crash fails it.
const check = (name, run, size = []) => test(name, async () => {
  const page = await app.page(...size);
  try { await run(page); assert.deepEqual(page.crashes, []); } finally { await page.context().close(); }
});
// Text the person can actually see. Hidden text must never satisfy a test.
const text = async (page, target) => {
  assert.ok(await page.isVisible(target), `${target} should be visible`);
  return page.locator(target).innerText();
};
const SMALL = [360, 640];
// What the drawn lock screen says about notes, or null when it shows none.
const lock = async (page) => {
  await page.click("#tabLock");
  const words = (await page.isVisible("#phoneNote")) ? await page.locator("#phoneNote").innerText() : null;
  await page.click("#tabApp");
  return words;
};

// ---- Approval ----
check("approval: nobody gets past without ticking the box", async (page) => {
  for (const start of [app.url, app.invite("Rohan", fromToday(30)), app.notes({})]) {
    await go(page, start);
    if (start === app.url) await page.click("[data-go=student]");
    assert.equal(await view(page), "terms");
    await page.click("#agree");
    assert.equal(await view(page), "terms");
    assert.ok(await page.isVisible("#termsError"));
    assert.ok(!(await text(page, "main")).includes("morning words"));
  }
});
check("approval: saying no saves nothing", async (page) => {
  await go(page, app.invite("Rohan", fromToday(30)));
  await page.click("#decline");
  assert.equal(await view(page), "bye");
  assert.equal(await page.evaluate(() => localStorage.length), 0);
});
check("approval: new wording must be agreed to again, even with a box", async (page) => {
  await makeBox(page, app);
  await page.evaluate(() => localStorage.setItem("sn.agreed.student", '{"version":"old"}'));
  await page.reload();
  assert.equal(await view(page), "terms");
  await page.click("#decline");
  assert.equal(await view(page), "home");
  await page.click("[data-go=student]");
  assert.equal(await view(page), "terms");
  await agree(page);
  assert.equal(await view(page), "box");
});
check("approval: an invited writer is told who asked and why", async (page) => {
  await go(page, app.invite("Rohan", fromToday(30)));
  assert.match(await text(page, "#termsWhy"), /Rohan has an exam in 30 days/);
});

// ---- Exam morning ----
check("exam morning: an unchosen note shows who wrote, never the words", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ from: "Someone", morning: "unkind words" }));
  await receive(page, app.notes({ from: "Mum", writer: "writer002", id: "reply0002", morning: "dinner at eight" }));
  await moveTo(page, 14);
  assert.match(await lock(page), /Waiting for you: a note from Someone and Mum/);
  assert.ok(!(await text(page, "main")).includes("unkind"));
});
check("exam morning: the student chooses from the evening before", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ from: "Someone", morning: "unkind words" }));
  await receive(page, app.notes({ from: "Mum", writer: "writer002", id: "reply0002", morning: "dinner at eight" }));
  await moveTo(page, 12);
  assert.ok(!(await page.isVisible("#morningPanel")));
  await moveTo(page, 13);
  await page.click('[aria-label="Use this one, morning note from Mum"]');
  await moveTo(page, 14);
  assert.match(await lock(page), /dinner at eight/);
  assert.ok(!(await text(page, "main")).includes("unkind"));
});

// ---- Who sent it ----
check("sender: the warning always shows, whatever name the link uses", async (page) => {
  await makeBox(page, app);
  for (const to of ["Aarav", "aarav", "Meera"]) {
    await go(page, app.notes({ to }));
    assert.match(await text(page, "#receiveText"), /anyone can type any name/);
  }
});
check("sender: a second person using the same name is pointed out", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ from: "Papa" }));
  await go(page, app.notes({ from: "papa ", writer: "stranger1", id: "reply0002" }));
  assert.match(await text(page, "#receiveWarn"), /different phone or browser/);
});
check("sender: a hand-made link can't remove the Block button", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ writer: "self0000" }));
  assert.equal(await page.locator("#notes button", { hasText: "Block" }).count(), 3);
});
check("sender: notes can be read before they are added", async (page) => {
  await makeBox(page, app);
  await go(page, app.notes({}));
  assert.ok(!(await text(page, "main")).includes("morning words"));
  await page.click("#readFirst");
  assert.match(await text(page, "#receiveWords"), /morning words/);
  await page.click("#refuse");
  assert.match(await text(page, "#notes"), /Nothing here yet/);
});

// ---- Blocking and deleting ----
check("block: another open tab can't undo it", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  const other = await page.context().newPage();
  await other.goto(app.url);
  await twice(page, "#notes .note >> nth=0 >> .danger");
  await other.click("#rough");
  await page.reload();
  assert.match(await text(page, "#notes"), /Nothing here yet/);
  await receive(page, app.notes({ id: "reply0009" }));
  assert.match(await text(page, "#status"), /You blocked this sender/);
});
check("block: holds even if the other tab never hears about the change", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  const other = await page.context().newPage();
  await other.addInitScript(() => window.addEventListener("storage", (e) => e.stopImmediatePropagation(), true));
  await other.goto(app.url);
  await twice(page, "#notes .note >> nth=0 >> .danger");
  await other.click("#rough");
  await page.reload();
  assert.match(await text(page, "#notes"), /Nothing here yet/);
});
check("block: says who else on the same phone it removes, and can be undone", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ from: "Papa" }));
  await receive(page, app.notes({ from: "Mum", id: "reply0002" }));
  const button = page.locator("#notes .danger").first();
  await button.click();
  assert.match(await button.innerText(), /also removes Mum/);
  await button.click();
  await page.click("summary");
  await page.click("text=Unblock");
  await receive(page, app.notes({}));
  assert.match(await text(page, "#status"), /safely in/);
});
check("delete: clears everything, in other tabs too, and the link isn't offered again", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  const other = await page.context().newPage();
  await other.goto(app.url);
  await page.click("summary");
  await twice(page, "#wipe");
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await other.locator("#home").waitFor({ state: "visible" });
  await page.reload();
  assert.equal(await view(page), "home");
});

// ---- The promise that notes stay sealed ----
check("sealed: nothing opens at the moment it is added", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  assert.equal(await lock(page), null);
  assert.match(await text(page, "#status"), /next one opens tomorrow/);
  await moveTo(page, 1);
  assert.match(await lock(page), /ordinary words/);
});
check("sealed: reading early and hiding each need a second tap", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  await page.locator("#notes button", { hasText: "Read early" }).first().click();
  assert.match(await text(page, "#notesTitle"), /0 open, 3 sealed/);
  await page.locator("#notes button", { hasText: "Hide" }).first().click();
  assert.match(await text(page, "#notesTitle"), /3 sealed/);
});

// ---- Rough day ----
check("rough day: the note and a helpline are on screen on a small phone, and off the lock screen", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  for (const words of [/bad-day words/, /no more bad-day notes/]) {
    await page.click("#rough");
    assert.match(await text(page, "#roughWords"), words);
    const box = await page.locator("#roughPanel a").boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 640, `helpline at ${box.y}`);
    assert.equal(await lock(page), null);
  }
}, SMALL);

// ---- Writing ----
check("writing: a reload doesn't lose the draft", async (page) => {
  await go(page, app.invite("Rohan", fromToday(30)));
  await agree(page);
  await page.fill("#ordinary", "घरी ये लवकर");
  await page.reload();
  assert.equal(await page.inputValue("#ordinary"), "घरी ये लवकर");
});
check("writing: the sealed message is still there when the writer comes back", async (page) => {
  const link = app.invite("Rohan", fromToday(30));
  await go(page, link);
  await agree(page);
  await seal(page, { ordinary: "hello" });
  await go(page, link);
  assert.equal(await view(page), "done");
  assert.match(await page.inputValue("#reply"), /#n=/);
  assert.match(await page.getAttribute("#waReply", "href"), /^whatsapp:\/\/send\?text=.+%23n%3D/);
  await twice(page, "#forget");
  assert.ok(await page.evaluate(() => !Object.keys(localStorage).some((k) => /sealed|draft/.test(k))));
});
check("writing: a private note to yourself never appears in someone else's form", async (page) => {
  await makeBox(page, app);
  await page.click("#self");
  await page.fill("#ordinary", "private");
  await page.click("#writeBack");
  await page.click("#playWriter");
  await agree(page);
  assert.equal(await page.inputValue("#ordinary"), "");
});
check("writing: an old invitation says the date has passed", async (page) => {
  await go(page, app.invite("Leila", fromToday(-5)));
  assert.match(await text(page, "#byeText"), /Ask Leila for a new link/);
});
check("writing: pressure in Hinglish gets a gentle hint but can still be sent", async (page) => {
  await go(page, app.invite("Rohan", fromToday(30)));
  await agree(page);
  await page.fill("#ordinary", "papa ka naam roshan karna");
  assert.match(await text(page, "#ordinary ~ .nudge"), /might feel like pressure/);
  await seal(page, {});
  assert.equal(await view(page), "done");
});

// ---- Whole journeys ----
check("journey: a parent sends first and a new student ends up with the notes", async (page) => {
  await page.goto(app.url);
  await page.click("[data-go=writer]");
  await agree(page);
  await seal(page, { to: "Meera", from: "Riya", ordinary: "hi", morning: "go" });
  const link = (await page.inputValue("#reply")).split(": ").pop();
  const student = await app.page();
  await student.goto(link);
  assert.match(await text(student, "#termsWhy"), /Riya sealed 2 notes for you/);
  await agree(student);
  await student.click("#accept");
  assert.equal(await student.inputValue("#name"), "Meera");
  await student.fill("#date", fromToday(40));
  await student.click("#setupForm button");
  assert.match(await text(student, "#notesTitle"), /0 open, 2 sealed/);
  await student.context().close();
});
check("journey: moving to another paper keeps an opened morning note open", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({}));
  await moveTo(page, 14);
  await page.click("text=Use this one");
  await page.click("summary");
  await page.fill("#moveDate", fromToday(18));
  await page.locator("#moveDate").dispatchEvent("change");
  assert.match(await text(page, "#notes"), /morning words/);
});

// ---- Bad data ----
check("bad data: a cut-off link and damaged storage never give a blank page", async (page) => {
  await go(page, app.notes({}).slice(0, -9));
  assert.equal(await view(page), "home");
  assert.ok(await page.isVisible("#homeError"));
  for (const damaged of ['{"name":5', '{"name":"A","date":"soon"}', "7"]) {
    await page.evaluate((v) => localStorage.setItem("sn.box", v), damaged);
    await go(page, app.url);
    assert.equal(await view(page), "home");
  }
});
check("bad data: code inside a note is shown as plain text", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ from: "<b>P</b>", ordinary: "<img src=x onerror=alert(1)>" }));
  await moveTo(page, 1);
  assert.match(await lock(page), /<img src=x/);
  assert.equal(await page.locator("#phoneNote img, #notes img").count(), 0);
});
check("bad data: it still works where browser storage is blocked", async (page) => {
  await page.goto(app.url.replace("index.html", "framed"));
  const frame = page.frameLocator("iframe");
  await frame.locator("[data-go=student]").click();
  await frame.locator("#agreeBox").check();
  await frame.locator("#agree").click();
  await frame.locator("#name").fill("Aarav");
  await frame.locator("#date").fill(fromToday(9));
  await frame.locator("#setupForm button").click();
  await frame.locator("#box").waitFor({ state: "visible" });
});

// ---- Accessibility ----
check("access: every new screen moves focus to its heading and names the page", async (page) => {
  await go(page, app.invite("Rohan", fromToday(30)));
  const here = () => page.evaluate(() => [document.activeElement.tagName, document.title]);
  for (const [step, title] of [[() => {}, /Before you write/], [() => agree(page), /Rohan's exam/], [() => seal(page, { ordinary: "hi" }), /Sealed/]]) {
    await step();
    const [tag, name] = await here();
    assert.equal(tag, "H1");
    assert.match(name, title);
  }
});
check("access: long names and doubled text size never scroll sideways", async (page) => {
  await go(page, app.invite("W".repeat(30), fromToday(30)));
  await agree(page);
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok((await width()) <= 320);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  assert.equal(await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize)), 34);
  assert.ok((await width()) <= 320);
}, [320, 640]);
check("access: Arabic notes read right to left", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ from: "خالتي", ordinary: "بالتوفيق (GCSE Maths)." }));
  await moveTo(page, 1);
  assert.equal(await page.locator("#phoneNote").evaluate((e) => getComputedStyle(e).direction), "rtl");
});
check("access: outlines are strong enough to see (3:1 on white)", async (page) => {
  await page.goto(app.url);
  const ratios = await page.evaluate(() => {
    const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const css = document.querySelector("style").textContent;
    return [/--line:(#\w{6})/, /outline:3px solid (#\w{6})/].map((r) => 1.05 / (lum(css.match(r)[1]) + 0.05));
  });
  assert.ok(ratios.every((r) => r >= 3), ratios.join());
});

// ---- Quiet days and the evening before ----
check("quiet days: an opened note comes back every third day, a hidden one never does", async (page) => {
  await makeBox(page, app, 40);
  await receive(page, app.notes({ ordinary: "you hum" }));
  await moveTo(page, 2);
  assert.equal(await lock(page), null);
  await moveTo(page, 4);
  assert.match(await lock(page), /you hum\s+Papa, again/);
  await twice(page, "#notes .note >> nth=0 >> button >> nth=0");
  assert.equal(await lock(page), null);
});
check("evening before: the lock screen asks the student to choose, until they have", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ morning: "go" }));
  await moveTo(page, 13);
  await page.click("#tabLock");
  assert.match(await text(page, "#phoneMore"), /choose tomorrow's note/);
  await page.click("#tabApp");
  await page.click("text=Use this one");
  await page.click("#tabLock");
  assert.equal(await page.locator("#phoneMore").textContent(), "");
});

// ---- Pasting ----
check("paste: a whole message works, anything else gets a clear reason", async (page) => {
  await makeBox(page, app);
  for (const wrong of ["", "hello", app.notes({}).slice(0, -9), app.invite("A", fromToday(9))]) {
    await page.fill("#paste", wrong);
    await page.click("#pasteForm button");
    assert.match(await text(page, "#pasteError"), /no complete note link/);
  }
  await page.fill("#paste", `I've sealed some notes for you: ${app.notes({})} \nsee you`);
  await page.click("#pasteForm button");
  assert.equal(await view(page), "receive");
});

// ---- The public web page ----
check("web: offers only writing, and hands sealed notes to the app", async (page) => {
  await page.goto(`${app.url}?web`);
  assert.ok(!(await page.isVisible("#goStudent")));
  await page.click("[data-go=writer]");
  await agree(page);
  await seal(page, { to: "Meera", ordinary: "hi" });
  assert.equal(await page.locator(".testOnly:visible, .appOnly:visible").count(), 0);
  assert.ok(!(await page.inputValue("#reply")).includes("?web"));
  await go(page, app.notes({}).replace("#", "?web#"));
  assert.match(await text(page, "#inAppTitle"), /Papa sealed 3 notes for Aarav/);
  assert.match(await page.getAttribute("#openApp", "href"), /^intent:\/\/n\/[\w-]+#Intent;scheme=sealednotes;package=/);
  assert.ok(!(await text(page, "main")).includes("words"));
});

// ---- Inside the Android app, with a stand-in for Android ----
const inApp = async (page, link = "") => {
  await page.addInitScript((first) => {
    const kept = (window.kept = JSON.parse(sessionStorage.getItem("kept") || "{}"));
    const keep = () => sessionStorage.setItem("kept", JSON.stringify(kept));
    let pending = sessionStorage.getItem("started") ? "" : first;
    sessionStorage.setItem("started", "1");
    window.calls = [];
    window.SealedNotesAndroid = {
      get: (k) => kept[k] ?? "null", set: (k, v) => { kept[k] = v; keep(); return true; },
      remove: (k) => { delete kept[k]; keep(); }, clear: () => { Object.keys(kept).forEach((k) => delete kept[k]); keep(); },
      takeLink: () => { const l = pending; pending = ""; return l; }, share: (t) => calls.push(["share", t]), copy: (t) => calls.push(["copy", t]),
      wallpaper: () => "off", setLive: () => calls.push(["live"]), setStill: () => true,
    };
    window.arrive = (l) => { pending = l; window.sealedNotes.resume(); };
  }, link);
};
check("app: keeps data with Android, shows no test controls, and sets the wallpaper", async (page) => {
  await inApp(page);
  await makeBox(page, app);
  assert.equal(await page.locator(".testOnly:visible").count(), 0);
  assert.equal(JSON.parse(await page.evaluate(() => kept.box)).name, "Aarav");
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await page.click("#setLive");
  await page.click("#shareAsk");
  assert.deepEqual(await page.evaluate(() => calls.map((c) => c[0])), ["live", "share"]);
  await page.reload();
  assert.equal(await view(page), "box");
});
check("app: opens a shared message at start and while running, and Back works", async (page) => {
  await inApp(page, `Notes for you: ${app.notes({})}`);
  await page.goto(app.url);
  await agree(page);
  assert.equal(await view(page), "receive");
  assert.equal(await page.evaluate(() => window.sealedNotes.back()), true);
  assert.equal(await view(page), "home");
  assert.equal(await page.evaluate(() => window.sealedNotes.back()), false);
  await page.evaluate((l) => window.arrive(l), app.notes({}).replace(/^.*#n=/, "sealednotes://n/"));
  assert.equal(await view(page), "receive");
});
check("app: the Rough day button on the home screen opens a note", async (page) => {
  await inApp(page);
  await makeBox(page, app);
  await page.evaluate((l) => window.arrive(l), app.notes({}));
  await page.click("#accept");
  await page.evaluate(() => window.sealedNotes.rough());
  assert.match(await text(page, "#roughWords"), /bad-day words/);
});

// ---- Reporting ----
check("report and block: both work before a note is ever added", async (page) => {
  await makeBox(page, app);
  await receive(page, app.notes({ writer: "writer002", id: "reply0002", from: "Mum" }));
  await go(page, app.notes({ from: "Someone" }));
  await page.click("#reportFirst");
  assert.match(await text(page, "#receiveStatus"), /write to \S+@\S+/);
  await twice(page, "#blockFirst");
  assert.match(await text(page, "#status"), /Someone is blocked/);
  assert.ok(!(await text(page, "#notes")).includes("Someone"));
  assert.match(await text(page, "#notes"), /Mum/);
  await receive(page, app.notes({ id: "reply0003" }));
  assert.match(await text(page, "#status"), /You blocked this sender/);
});
