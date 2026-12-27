// The approval page. Nobody can use the app or write a note until they agree.
// Change VERSION whenever the meaning changes, so everyone is asked again.
// Draft wording: not yet reviewed by a lawyer.

export const TERMS_VERSION = "2026-12-27.2";

export const TERMS = {
  student: {
    title: "Before you start",
    points: [
      ["Your people write the notes, not us.", "We don't check them, and we only see a note if you report it to us. You can read a note before adding it, hide it, or block the sender. Someone determined could still come back from another browser."],
      ["This is for comfort, not marks.", "It isn't study advice, and it can't promise you a result."],
      ["This is not a support service.", "Nobody here is watching or replying. If you need help now, call your local emergency number or find a free helpline at", "https://findahelpline.com/"],
      ["Other people may see your lock screen.", "Ordinary and exam-morning notes show there. Bad-day notes don't."],
      ["Sealed means hidden, not locked.", "Anyone who gets hold of a note's link could read it. Your own link shows your name and exam date."],
      ["You must be 13 or older.", "If you're under 18, show this page to a parent or guardian first."],
      ["We aren't linked to any exam body.", "Check your exam date with the official source."],
    ],
  },
  writer: {
    title: "Before you write",
    points: [
      ["Be kind.", "No threats, insults, hate, sexual content, or anything that encourages someone to hurt themselves. Please don't add pressure about results. The student can hide, block or report you."],
      ["Worried about them? Don't wait for a note.", "They may not read it for weeks. Talk to them now, or find a free helpline at", "https://findahelpline.com/"],
      ["Sealed means hidden, not locked.", "Leave out secrets, passwords and phone numbers. Anyone with the link could read it."],
      ["You can't take it back.", "Once you send the link, we have no way to delete it."],
      ["You must be 13 or older.", "Your words stay yours. We only see a note if the student reports it."],
    ],
  },
};
