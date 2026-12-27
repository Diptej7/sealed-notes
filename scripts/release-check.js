// Fails until everything needed for a public launch is filled in. Run: npm run check:release
import { readFileSync } from "node:fs";
import { WEB_ADDRESS, REPORT_EMAIL, APP_ID } from "../web/config.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const problems = [];
if (!/^https:\/\/[^/]+\/(.*\/)?$/.test(WEB_ADDRESS)) problems.push('WEB_ADDRESS in web/config.js must be the public https address, ending in "/".');
if (!/^\S+@\S+\.\S+$/.test(REPORT_EMAIL)) problems.push("REPORT_EMAIL in web/config.js is empty, so bad notes can't be reported.");
if (!read("web/privacy.html").includes(REPORT_EMAIL || "\0")) problems.push("web/privacy.html doesn't give the contact address.");
if (/Draft|not connected yet/i.test(read("web/privacy.html"))) problems.push("web/privacy.html is still marked as a draft.");
if (/Draft wording/.test(read("web/terms.js"))) problems.push("The approval page in web/terms.js is still marked as draft wording.");

console.log(problems.length ? `Not ready to launch:\n- ${problems.join("\n- ")}` : `Ready: ${APP_ID}`);
process.exit(problems.length ? 1 : 0);
