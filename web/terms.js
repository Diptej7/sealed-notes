// The approval page. Nobody can use the app or write a note until they agree.
// Change VERSION whenever the meaning changes, so everyone is asked again.
// Draft wording: not yet reviewed by a lawyer.

export const TERMS_VERSION = "2026-12-27";

export const TERMS = {
  student: {
    title: "Before you start",
    points: [
      ["Your people write the notes, not us.", "We don't read, check or keep them. You can hide any note or block anyone who writes to you."],
      ["This is for comfort, not marks.", "It isn't study advice, and it can't promise you a result."],
      ["This is not a support service.", "Nobody here is watching or replying. If you need help now, call your local emergency number or find a free helpline at", "https://findahelpline.com/"],
      ["Sealed means hidden, not locked.", "Anyone who gets hold of a note's link could read it."],
      ["You must be 13 or older.", "If you're under 18, show this page to a parent or guardian first."],
      ["We aren't linked to any exam body.", "Check your exam date with the official source."],
    ],
  },
  writer: {
    title: "Before you write",
    points: [
      ["Be kind.", "No threats, insults, sexual content or pressure about results. The student can hide your notes or block you."],
      ["Worried about them? Don't wait for a note.", "They may not read it for weeks. Talk to them now, or find a free helpline at", "https://findahelpline.com/"],
      ["Sealed means hidden, not locked.", "Leave out secrets, passwords and phone numbers. Anyone with the link could read it."],
      ["You can't take it back.", "Once you send the link, we have no way to delete it."],
      ["You must be 13 or older.", "Your words stay yours. We don't read, check or keep them."],
    ],
  },
};
