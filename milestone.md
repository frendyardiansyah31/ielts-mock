# Milestones

## M1 — Content

- [x] Next.js
- [x] PostgreSQL
- [x] Prisma
- [x] Admin
- [x] Book
- [x] Test
- [x] Passage
- [x] Question

## M2 — Exam

- [x] Test interface (split-screen exam UI from the Stitch mockup, data from DB)
- [ ] Question types (done: TFNG, multiple choice, matching headings, summary completion with word bank, typed summary completion, short answer, sentence completion, matching information; missing: others)
- [ ] Answers (held in client state only; no autosave, lost on refresh)
- [x] Timer (server `expiresAt`, auto-submit at zero)
- [x] Submit (server-side validation and grading in a transaction)
  - Known issue: auto-submit fires ~1s before `expiresAt`; the server rejects any submit after `expiresAt`, so a slow request loses all answers. Needs a server-side grace period.

## M3 — Result

- [x] Scoring (`isCorrect` per answer, `score` per attempt)
- [ ] Band score (only computed when the test has exactly 40 questions; otherwise `null`)
- [x] Review (result page shows your answer, correct answer, explanation)
- [ ] History (no page listing past attempts)
- [ ] Auth (`User` model exists; no login, session or middleware; `Attempt.userId` always null)

## M4 — Production

- [ ] Validation (Zod only in `admin/passages/actions.ts`; other actions hand-checked)
- [ ] Authorization (`/admin` is open)
- [ ] Testing (no runner; only a loose `passageParser.test.ts` script)
- [ ] UX (`src/app/page.tsx` is still the create-next-app default)
- [ ] Vercel
