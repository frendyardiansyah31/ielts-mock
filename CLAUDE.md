# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev` / `build` / `start` / `lint` (eslint, no args = whole repo)
- No test runner configured. `src/lib/passageParser.test.ts` is a plain script; run with `npx tsx src/lib/passageParser.test.ts`. `passageParser.test.js` / `passageParser.js` are stray duplicates of the `.ts` files.
- Prisma (v7, config in `prisma.config.ts`, needs `DATABASE_URL` in `.env`): `npx prisma migrate dev`, `npx prisma generate`, `npx prisma db seed` (runs `tsx prisma/seed.ts`).
- Prisma client is generated into `src/generated` (committed, not `node_modules`). Import from `@/generated/client`, never `@prisma/client`. Re-run `prisma generate` after schema edits.
- Use the shared `prisma` singleton from `@/lib/prisma` (uses `@prisma/adapter-pg`). `@/*` maps to `src/*`.

## Architecture

IELTS Reading mock-test app. Next.js App Router, server components + Server Actions (no API routes), Postgres via Prisma, Zod validation, Tailwind v4, React Compiler enabled. Docs (Indonesian): `PRD.md`, `ERD.md`, `milestone.md`, `PANDUAN-PENGEMBANGAN.md`, `OVERVIEW-HASIL-M1.md`.

**Content tree:** `Book → Test → Passage → QuestionGroup → Question → Option`. `Attempt` (per test, with `expiresAt` timer) has `AttemptAnswer` rows (`@@unique[attemptId, questionId]`, `answer` is Json). No auth yet: `Attempt.userId` is nullable and `/admin` is unprotected.

**Routes (`src/app`):**
- `admin/{books,tests,passages,questions}` — CRUD, each with a co-located `actions.ts` of Server Actions. `admin/passages/[id]` is the question builder (groups + per-type editors).
- `test/[id]` → `startAttempt` → `test/[id]/attempt/[attemptId]` (`ExamClient.tsx`, split-screen exam UI) → `.../result` (review).
- `test/actions.ts`: `startAttempt`, `submitAttempt` (server-side validation, grading, band score). Answers are posted as a JSON string in `FormData` field `answers`: `[{questionId:number, answer:string}]`. Submission is rejected if already submitted or past `expiresAt`.
- `src/lib/ielts.ts`: `calculateReadingBandScore` — only returns a band when total is exactly 40, else `null`.

**Question types** are a free-form string on `QuestionGroup.type`: `tfng`, `multiple_choice`, `matching_headings`, `summary_completion_box`, `summary_completion_text`, `short_answer`, `sentence_completion`, `matching_information`. Type-specific data lives in untyped JSON columns, so shapes are defined only in Zod (`src/lib/schemas/question.ts`, `passage.ts`) and `src/types/passage.ts`, not in Prisma. Adding a type means touching: admin `actions.ts` (create + update branches, both in `admin/passages/actions.ts`), an editor component, `submitAttempt` validation/grading, `ExamClient`, and the result page.
- `QuestionGroup.questionData` holds group-level data (matching headings list, `allowReuse`).
- `Question.questionData` holds per-question data (`options`, `correctAnswer(s)`, `passageBlockId`). `Option` rows are used for multiple choice.
- Summary completion (`summary_completion_box`): group `questionData` = `{templateText, allowReuse, wordBank:[{id,label,text}]}`; `templateText` marks blanks as `{{n}}`. Each question's `questionData` = `{blankId, correctAnswer}` where `correctAnswer` is a word bank `id`. Parsing helpers live in `src/lib/summaryCompletion.ts`; admin validation in `validateSummaryCompletion` (`admin/passages/actions.ts`). Graded and choice-validated like matching headings (`wordBank` instead of `headings`).
- Typed summary (`summary_completion_text`): same `{{n}}` template and `blankId` mapping, but no word bank. Group `questionData` = `{templateText}`; question `questionData` = `{blankId, correctAnswer, alternativeAnswers[]}`. Graded by `isTypedAnswerCorrect` (trim, collapse spaces, case-insensitive; max 200 chars) in `src/lib/summaryCompletion.ts`.
- Short answer (`short_answer`): no group `questionData` (word limit lives in `instructions`). `Question.questionText` is the prompt; `questionData` = `{correctAnswer, alternativeAnswers[]}`, graded by the same `isTypedAnswerCorrect`. Editor: `ShortAnswerEditor.tsx`.
- Sentence completion (`sentence_completion`): same data and editor as short answer (`isTypedQuestionType` in `summaryCompletion.ts` covers both). `questionText` is the stem with the gap marked `SENTENCE_BLANK` (`____`); admin validation requires it. `ExamClient` renders the input inline at the gap.
- Matching information (`matching_information`): group `questionData` = `{allowReuse}`; `questionText` is the statement; question `questionData` = `{correctAnswer}` where `correctAnswer` is a `Passage.contentBlocks` id (paragraph letter). Admin validates it against the passage blocks; `submitAttempt` checks the answer is a block of that passage and enforces `allowReuse`. `ExamClient` lists the current passage's paragraphs as choices.
- Matching headings: each question references a paragraph via `passageBlockId`, which must match an `id` in `Passage.contentBlocks`. `contentBlocks` (Json) is the passage split into labelled paragraphs (A, B, …) by `parsePassageBlocks` in `src/lib/passageParser.ts` (a line that is a single capital letter starts a new block). `Passage.content` (plain string) is still kept alongside.

JSON columns are read defensively (`typeof x === "object" && !Array.isArray(x) && "key" in x`) rather than cast; follow that pattern.
