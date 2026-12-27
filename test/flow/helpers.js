// Opens the real page in Chrome, with a fresh browser profile for every test.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { makeInvite, makeNotes } from "../../web/notelink.js";

const WEB = fileURLToPath(new URL("../../web/", import.meta.url));
const TYPES = { html: "text/html", js: "text/javascript" };

export async function openApp() {
  const server = http.createServer(async (req, res) => {
    const name = req.url.split("?")[0].slice(1) || "index.html";
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (name === "framed") { res.setHeader("Content-Type", "text/html"); return res.end('<iframe sandbox="allow-scripts allow-forms" src="/index.html" width="390" height="800"></iframe>'); }
    if (!/^[\w.-]+$/.test(name)) { res.statusCode = 404; return res.end(); }
    try { const body = await readFile(WEB + name); res.setHeader("Content-Type", TYPES[name.split(".").pop()] || "text/plain"); res.end(body); }
    catch { res.statusCode = 404; res.end(); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });

  return {
    url,
    invite: (name, date) => makeInvite(url, { name, date }),
    notes: ({ writer = "writer001", id = "reply0001", from = "Papa", to = "Aarav", ...notes }) =>
      makeNotes(url, { id, writer, to, from, notes: Object.keys(notes).length ? notes : { ordinary: "ordinary words", bad: "bad-day words", morning: "morning words" } }),
    async page(width = 390, height = 844) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      page.crashes = [];
      page.on("pageerror", (e) => page.crashes.push(e.message));
      return page;
    },
    close: async () => { await browser.close(); server.close(); server.closeAllConnections(); },
  };
}

const pad = (n) => String(n).padStart(2, "0");
export function fromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const view = (page) => page.locator("section:visible").getAttribute("id");
export const go = async (page, link) => { await page.goto("about:blank"); await page.goto(link); };
export const agree = async (page) => { await page.check("#agreeBox"); await page.click("#agree"); };
export const twice = async (page, target) => { const b = page.locator(target); await b.click(); await b.click(); };
export const moveTo = (page, day) => page.locator("#when").evaluate((el, d) => { el.value = d; el.dispatchEvent(new Event("input")); }, day);

export async function makeBox(page, app, days = 14) {
  await page.goto(app.url);
  await page.click("[data-go=student]");
  await agree(page);
  await page.fill("#name", "Aarav");
  await page.fill("#date", fromToday(days));
  await page.click("#setupForm button");
}
export async function receive(page, link) { await go(page, link); await page.click("#accept"); }
export async function seal(page, { from = "Mum", to, ...notes }) {
  if (to) await page.fill("#to", to);
  for (const [kind, text] of Object.entries(notes)) await page.fill(`#${kind}`, text);
  await page.fill("#from", from);
  await page.click("#writeForm button[type=submit]");
}
