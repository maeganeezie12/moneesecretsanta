// Reveal-day missions. One per person, assigned randomly (see server.js). Shared by server (Node) and browser (test mode).
(function (root) {
  const MISSIONS = [
    { id: 'desk-elf', title: 'Desk Elf', when: 'morning',
      text: "Leave a small item (a sweet, sticky note or pen) on your santee's desk while they're away, e.g. at the pantry or in a meeting." },
    { id: 'spelling-drop', title: 'Spelling Drop', when: 'morning',
      text: 'Work the word "Christmas" into your chats with your santee 3 times, but spelled differently each time (Xmas, Chrismas, Krismas, etc.). It must look natural.' },
    { id: 'table-stop', title: 'Table Stop', when: 'morning',
      text: 'Walk past your santee\'s desk once only, and stop at their table with a believable excuse ("just checking something", "love your plant").' },
    { id: 'first-reaction', title: 'First Reaction', when: 'exchange',
      text: 'During the gift exchange, be the first to react (clap, cheer or comment) whenever your santee speaks or opens something.' },
    { id: 'mirror', title: 'Mirror', when: 'exchange',
      text: "During the gift exchange, copy your santee's posture or gestures at least 3 times." },
    { id: 'compliment-ninja', title: 'Compliment Ninja', when: 'morning',
      text: 'Give your santee one casual, genuine compliment, in chat or in person, as if it\'s nothing special.' },
    { id: 'desk-tidy', title: 'Desk Tidy + Marker', when: 'morning',
      text: "Quietly tidy something small on your santee's desk while they're away. Afterwards, leave a small item on their table to mark completion (a sweet or a sticky note works)." },
    { id: 'borrow-return', title: 'Borrow & Return', when: 'morning',
      text: 'Ask to borrow a small item from your santee (pen, stapler, charger). Return it within the morning, tidy and with a quick thanks.' },
    { id: 'drink-sync', title: 'Drink Sync', when: 'exchange',
      text: 'During the gift exchange, take a sip of your drink every time your santee sips theirs.' }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = MISSIONS; else root.MISSIONS = MISSIONS;
})(typeof window !== 'undefined' ? window : globalThis);
