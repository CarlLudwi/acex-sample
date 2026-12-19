# ACEX sample

A small, public sample of [ACEX](https://getacex.com), a practice website for the TOEFL iBT®
test (2026 format), now in early public beta. The full ACEX repository is private; this one shows
how parts of it are built.

TOEFL and TOEFL iBT are registered trademarks of ETS. ACEX is not affiliated with, endorsed by,
or approved by ETS. All scores are estimates.

## What's inside

| Folder | What it is |
| --- | --- |
| `content/items/` | 12 sample question sets, one for each task in the 2026 test. Written by AI (Claude) and blind-checked by a separate AI agent; each file records how it was made and checked. No ETS material. |
| `src/lib/content/` | The question format (Zod schemas) and the checker: answer keys, word counts, reading level, near-duplicates, and the "blind check" export, where a second agent answers each question without the key. |
| `src/lib/scoring/` | How right answers in Reading, Listening and Build a Sentence become an estimated band score (1–6, in half bands), and how bands combine into an overall score. |
| `config/` | The test format, timings, blueprints and score tables, kept out of the code. Figures not confirmed by ETS are marked `unverified`. |

## Try it

Needs Node.js 22 or later.

```bash
npm install
npm run check          # type check and unit tests
npm run content:check  # checks every question file
```

## Not included

The full question bank, the hint guides, the audio, the AI scoring prompts and rubrics for
Writing and Speaking, the AI guide (Axel), the website itself and its deployment.

## Licence

Code: MIT. Sample questions in `content/`: CC BY 4.0. See [LICENSE](LICENSE).
