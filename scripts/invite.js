// Makes an invitation link by hand, for testing before the Android app exists.
// Usage: npm run invite -- "Aarav" 2027-04-02 [page address]
import { makeInvite } from "../web/notelink.js";

const [name, date, base = "http://localhost:8080/"] = process.argv.slice(2);
try {
  console.log(makeInvite(base, { name, date }));
} catch (err) {
  console.error(`${err.message}\nUsage: npm run invite -- "Aarav" 2027-04-02 [page address]`);
  process.exit(1);
}
