// Spots wording that tends to add pressure, so the page can suggest a softer angle.
// It only suggests: the writer can always send the note as it is, and it will miss things.
// Hindi, Hinglish, Marathi and Arabic phrases still need checking by native speakers.

const PATTERNS = [
  /\blet (us|me|everyone|your \w+) down\b/,
  /\b(top|good|high|best|full) (marks|rank|score|grades?)\b/,
  /\b(rank|topper|percentile)\b/,
  /\b(must|have to|need to|better) (pass|win|crack|clear|score|top)\b/,
  /\bmak(e|ing) (us|me|your \w+|the family) proud\b/,
  /\bdon't (fail|waste)\b/,
  /\beverything depends\b/,
  /\bn(aa|a)m ros?h?an\b/, /\bsapn[ae] (pura|poora|pure|poore)\b/, /\b(acch?[aei]|achh?[aei]) (rank|marks|number)\b/, /\bpais[ae] kharch\b/,
  /नाम रोशन/, /सपन[ाे] (पूरा|पूरे)/, /रैंक|रँक/, /अच्छे (नंबर|अंक|मार्क्स)/, /(पैसा|पैसे|पैसा खर्च|पैसे खर्च) .*?(किया|किए|केले)/, /निराश मत/,
  /नाव (मोठं|मोठे|उज्ज्वल|काढ)/, /चांगले (मार्क|गुण)/, /स्वप्न पूर्ण/,
  /لا تخذل/, /يجب أن تنجح/, /ارفع رأس/,
];

export function addsPressure(text) {
  const plain = text.normalize("NFC").toLowerCase().replace(/[\u2018\u2019]/g, "'");
  return PATTERNS.some((p) => p.test(plain));
}
