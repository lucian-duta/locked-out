# Locked Out: a cryptography escape room

One story: the team moves room by room through an office building at night (an animated floor plan between rooms), guided by Tom from the SOC over the radio and taunted by dmercer. What each lock reveals opens the next room, and there is a twist at the end.

A browser escape room for teams, around 45 minutes. A sysadmin has left the company and scheduled a job that wipes every
backup. The team works through eight locks, each with its own interactive mechanic. Four of them have their own countdown.
The last one disarms the wipe.

No accounts, installs or server. Progress survives a refresh. One computer per team.

| # | Lock | How it plays | Concept (Security+ SY0-701) | Timed |
|---|---|---|---|---|
| 1 | The cipher wheel (training) | Turn a two-ring cipher wheel until the note reads | Substitution, key space (1.4) | No: the 45-minute clock starts after it |
| 2 | Intercept! | Catch messages from a live feed, pick the right decoder for each | Encoding vs encryption (1.4) | 2½ min |
| 3 | The keypad door | Brute-force a hashed 4-digit PIN, key it in, predict how long longer keys take | Key space, brute force (1.4, 2.4) | 90 s alarm |
| 4 | Code breaker | Break a substitution cipher with a live letter-frequency chart | Frequency analysis (1.4, 2.4) | No |
| 5 | The two transparencies | Slide two noise images together: a reused one-time pad cancels out | XOR, one-time pad reuse (1.4) | No |
| 6 | Mix the secret | Diffie-Hellman with paint, then with real numbers | Key exchange (1.4) | No |
| 7 | Signature triage | Verify signed orders and accept or reject each before its fuse runs out | Signatures, PKI trust (1.4) | Each order 22 s |
| 8 | The split key | Verify shares, draw the line through the genuine two, read the key | Secret sharing, key escrow (1.4) | 5 min |

## Running it

```bash
python3 -m http.server 8000     # then open http://localhost:8000/
```

It must be opened from a web address (it uses JavaScript modules), not by double-clicking the file. To publish it for
students, push this folder to GitHub and turn on GitHub Pages. After each team, use "Reset for the next team" on the end screen.

## Scoring

Any lock can be skipped ("Skip this lock", confirmed with a second click): it scores 0, shows the answer and the lesson, and the story carries on.


Each lock is worth up to 100: minus 5 / 15 / 30 for hints (each needs a second click to confirm), minus 5 per wrong
answer (at most 30), and minus 10 per timed-out retry, never below 10. Signature triage scores 10 per right decision.
Disarming adds 100, plus 1 point for every 10 seconds left. If the 45 minutes run out, the backups are wiped and the game ends.

## Answers

Answers are deliberately not in this README, because the repository is public. They are in `ANSWERS.md`, which stays on the instructor's computer (it is listed in `.gitignore`).

## Tests

```bash
npm test    # every lock's puzzle maths, the hash test vectors, and the scoring rules
```
