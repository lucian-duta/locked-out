// The night at Halcyon Logistics: where each lock is, what Tom (SOC) and dmercer say, and what each lock hands to the next.
export const STORY = {
  wheel: {
    steps: ["Drag the gold inner ring round (or press <b>Turn left</b> / <b>Turn right</b>).", "Watch the <b>Decoded</b> line. Stop when it reads as normal English words.", "Type the <b>last word</b> of the message (the door code) in the box and press <b>Unlock</b>."],
    answer: 'Key 11 decodes the note: THE IT OFFICE DOOR CODE IS FALCON.',
    place: 'Reception', item: { icon: 'key-round', name: 'IT office door code' },
    lines: [['tom', 'Tom here, on the radio from the SOC. You\'re in the lobby. Daniel always kept a sticky note under the reception keyboard. Start there.'],
      ['dmercer', 'Evening, incident team. You won\'t even get past reception.']],
    brief: 'A coded sticky note and an old cipher wheel are taped under the reception keyboard. Turn the inner ring until the note reads as English. It gives you the code for the IT office door.',
    reward: 'The note gives the IT office door code: FALCON. The door clicks open.',
  },
  intercept: {
    steps: ["Watch the live feed. Click any message from the user <b>dmercer</b> (not dmercer-bot) to catch it. You need <b>3</b>; missed ones come round again.", "For each caught message, try the decoder buttons (Base64, Hex, Binary, ROT13) until it turns into readable text.", "Each one says <b>PART x OF 3: …</b>. Type the three parts in order with hyphens (like <b>WORD-0-WORD</b>) and press <b>Unlock</b>."],
    answer: 'Base64, hex and ROT13 decode to LYNX, 7 and DELTA: LYNX-7-DELTA.',
    place: 'IT office', item: { icon: 'file-text', name: 'Keypad panel code' },
    lines: [['tom', 'His chat session is still live on the screen in there. He\'s sending something to someone. Watch the feed.'],
      ['dmercer', 'Reading my chats? They\'re encrypted. Good luck with that.']],
    brief: 'dmercer is still sending messages from a hidden session. Catch his three messages as they scroll past, decode each one, and put together the code for the server-room keypad panel. The session closes in 2½ minutes.',
    reward: 'LYNX-7-DELTA opens the maintenance panel on the server-room keypad. And trips an alarm.',
  },
  keypad: {
    steps: ["Press <b>Start brute force</b> and wait a few seconds: it tries all 10,000 PINs and shows the one that matches.", "Type that PIN on the <b>keypad</b> and press <b>Enter</b>, before the alarm runs out.", "Choose how long each stronger password would take to crack, then press <b>Check predictions</b>."],
    answer: 'The brute force finds PIN 7316. Predictions: seconds, hours, millions of years.',
    place: 'Server-room door', item: { icon: 'door-open', name: 'Server-room access' },
    lines: [['tom', 'The panel\'s open, but it tripped the tamper alarm. The keypad stores the PIN only as a SHA-256 hash. Be quick.'],
      ['dmercer', '10,000 combinations. Tick tock.']],
    brief: 'The door PIN is 4 digits, stored only as a SHA-256 hash. Search all 10,000 possible PINs, key in the right one before the alarm, then tell IT how long a stronger password would hold out.',
    reward: 'You\'re in. Taped to rack 3: a printed page of scrambled letters.',
  },
  breaker: {
    steps: ["Click a scrambled letter on the printout (one with no green letter above it).", "Type the letter you think it really is. <b>Right turns green</b>, wrong flashes red (no penalty).", "Keep going until the whole message reads. The lock opens by itself. Tip: start with the short words."],
    answer: 'THE SHREDDER BIN NEXT TO THE PRINTER HAS WHAT YOU NEED. THE SAFE WORD IS MERIDIAN.',
    place: 'Server room', item: { icon: 'file-key', name: 'Where he hid the printouts' },
    lines: [['tom', 'That page is a substitution cipher: every letter swapped for another, the same way every time. We\'ve already cracked three letters for you.'],
      ['dmercer', 'That one\'s unbreakable. I checked.']],
    brief: 'Every letter on the page has been swapped for another. T, H and E are already filled in. Click a scrambled letter and type the letter you think it really is: right guesses turn green. Read the message.',
    reward: 'The page points to the shredder bin by the printer, and gives the safe word MERIDIAN.',
  },
  overlay: {
    steps: ["Drag the <b>top sheet</b> (the bluish one) with the mouse, or use the arrow buttons.", "Move it until it sits <b>exactly</b> on the bottom sheet: the border turns green and text appears.", "Type both codes you see, joined with a hyphen (like <b>ABC-WORD</b>), and press <b>Unlock</b>."],
    answer: 'Lined up exactly, the two sheets show 4X9 and TALON: 4X9-TALON.',
    place: 'Print room', item: { icon: 'layers', name: 'Emergency line code' },
    lines: [['tom', 'Two sheets in the shredder bin, both covered in random dots. If he used the same one-time pad twice, laying one over the other will cancel it out.'],
      ['dmercer', 'Random noise. Literally nothing to see.']],
    brief: 'Two transparent sheets of random dots from the shredder bin. Each one alone is unreadable. Slide one over the other until they line up exactly.',
    reward: '4X9-TALON: the code for the emergency line to the SOC.',
  },
  mix: {
    steps: ["<b>Part 1:</b> pick a secret colour, then press the buttons in order. Notice: you and the SOC end with the <b>same</b> colour; dmercer's guess is different.", "<b>Part 2:</b> in the calculator, enter <b>base = B</b>, <b>exponent = your secret a</b>, <b>mod = p</b> (all shown in the table) and press <b>=</b>.", "Type the result in the box and press <b>Unlock</b>."],
    answer: 'The shared key is B^a mod p = 118^37 mod 227 = 168.',
    place: 'Comms room', item: { icon: 'lock', name: 'Encrypted channel' },
    lines: [['tom', 'He\'s tapping every line in the building. We need a shared key he can\'t work out, even though he hears everything we send.'],
      ['dmercer', 'I hear everything you say, you know.']],
    brief: 'Agree a secret key with the SOC over a line dmercer is watching. First with paint, so you can see how it works, then for real with numbers.',
    reward: 'Secure channel up. The SOC sends over the list of who holds the master key shares.',
  },
  triage: {
    steps: ["A new order arrives every few seconds. Press <b>Verify</b> on it.", "<b>Accept</b> only if you see <b>both</b> green ticks: \"digests match\" and \"key certified by Halcyon Root CA\". Anything else: <b>Reject</b>.", "Decide each order before its <b>yellow bar</b> runs out. The lock ends when all 10 are decided."],
    answer: 'Accept only orders whose digest matches AND whose key is certified by Halcyon Root CA (4 of the 10).',
    place: 'Incident desk', item: { icon: 'shield-check', name: 'Trusted managers confirmed' },
    lines: [['tom', 'Orders are flooding in "from the CEO and CFO". Most of them are his fakes. Verify every one before you act on it.'],
      ['dmercer', 'The CEO says stop the investigation. Didn\'t you get the memo?']],
    brief: 'Signed orders keep arriving. Verify each one and accept only the genuine ones: unchanged since signing, and signed with a key the company trusts. Each order has its own fuse.',
    reward: 'The genuine orders confirm which managers hold real key shares. Time for the vault.',
  },
  split: {
    steps: ["Press <b>Verify</b> on each of the three shares. One fails: don't use it.", "On the graph, click the <b>two genuine points</b>. A line is drawn through them.", "Read the number where the line meets the <b>yellow vertical axis</b> (x = 0). Type it in <b>Master recovery key</b> and press <b>Disarm</b>."],
    answer: 'Shares A and B are genuine (C fails its signature). Their line crosses x = 0 at 4271.',
    place: 'Backup vault', item: { icon: 'hard-drive', name: 'The backups' },
    lines: [['tom', 'This is it. The master recovery key is split between three managers. He altered one of the shares.'],
      ['dmercer', 'Even if you rebuild the key, you\'re too late.']],
    brief: 'Any two of the three shares rebuild the master key. Verify the shares, draw the line through the two genuine ones, and read the key where the line crosses the vertical axis. Then disarm the wipe.',
    reward: '',
  },
};

export const OPENING = [
  ['ciso', 'Daniel Mercer, our senior sysadmin, left today. On his way out he scheduled a job that wipes every backup we have.'],
  ['ciso', 'He locked the way to the backup vault behind his own puzzles. Get through the building, room by room, and stop it.'],
];
export const TWIST = [
  ['tom', 'Wipe disarmed! And look at the vault logs: the wipe was a cover. He was copying the backups to an outside server, and wiping them hid the theft.'],
  ['tom', 'The master key also revoked his upload credentials. The copy never finished. The police have his address. Great work, team.'],
];
