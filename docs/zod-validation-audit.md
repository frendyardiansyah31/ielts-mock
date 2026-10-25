# Zod validation audit

Date: 2026-10-25. Scope: every Server Action and every route that reads user input. The trace itself was read-only. Fixes made since then are marked **Done** below and in the work list at the end.

Status: items 1 to 3 of the work list are done (`submitAttempt` payload schema, shared question type enum, per-type `questionData` schemas). Items 4 to 7 are open. The text below describes the code as it was when audited, with a note where an item has since changed.

## Summary

Zod is **not** applied to all of the code. It covers only the question-builder inputs in `src/app/admin/passages/actions.ts`. Even there, Zod checks the shape of the JSON payloads, while the form fields around them (type, instructions, sort order, ids) are checked by hand. The other four action files and all route params do not use Zod.

This matches the open item in `milestone.md` (M4 "Validation: Zod only in `admin/passages/actions.ts`; other actions hand-checked").

Zod was imported in exactly three files at audit time. A fourth, `src/lib/schemas/attempt.ts`, was added for item 1.

| File | Role |
|---|---|
| `src/lib/schemas/question.ts` | `QuestionInputSchema`, `QuestionGroupDataSchema`, `HeadingOptionSchema`, `MultipleChoiceOptionSchema`, `TFNGAnswerEnum` |
| `src/lib/schemas/passage.ts` | `PassageBlockSchema`, `PassageBlocksSchema` |
| `src/app/admin/passages/actions.ts` | `import z from "zod"`, builds `z.array(...)` wrappers |
| `src/lib/schemas/attempt.ts` (new) | `SubmittedAnswersSchema` for `submitAttempt` |

## Coverage by entry point

| Entry point | File | Zod? | What validates the input today |
|---|---|---|---|
| `createBook`, `updateBook` | `admin/books/actions.ts` | No | `name` trimmed and checked for empty |
| `deleteBook` | `admin/books/actions.ts` | No | Numeric `id` argument, no check |
| `createTest`, `updateTest` | `admin/tests/actions.ts` | No | `Number(bookId)` truthy check, `name` non-empty |
| `deleteTest` | `admin/tests/actions.ts` | No | Numeric `id` argument, no check |
| `createPassage`, `updatePassage` | `admin/passages/actions.ts` | Partly | `contentBlocks` parsed with `PassageBlocksSchema` (`parsePassageBlocks`). `testId`, `title`, `content`, `sortOrder` are hand-checked |
| `deletePassage` | `admin/passages/actions.ts` | No | Numeric `id` argument |
| `createQuestionGroup`, `updateQuestionGroup` | `admin/passages/actions.ts` | Partly | See the next section |
| `deleteQuestionGroup` | `admin/passages/actions.ts` | No | Numeric `groupId`, plus a check that no attempt used the group |
| `createQuestion` (legacy) | `admin/questions/actions.ts` | No | Hand-checked fields, fixed four options A-D |
| `startAttempt` | `test/actions.ts` | No | `testId` looked up with `findUnique`, not-found throws |
| `submitAttempt` | `test/actions.ts` | **Done**: payload only | `JSON.parse` and `Array.isArray` by hand, then `SubmittedAnswersSchema`. Domain checks stay hand-written (see below) |

## The question group actions in detail

`createQuestionGroup` and `updateQuestionGroup` are the only actions that use Zod, and they repeat the same pattern.

Validated with Zod:

- `questions` form field: `parseQuestions` runs `z.array(QuestionInputSchema).min(1)`. Unknown keys inside `questionData` are silently stripped (Zod's default for `z.object`).
- `headings` form field: `z.array(HeadingOptionSchema)`.
- `wordBank` form field: `z.array(HeadingOptionSchema)` in `parseWordBank`.
- `contentBlocks` read from the database when checking paragraph references: `PassageBlocksSchema.safeParse`.

Not validated with Zod (hand-checked or unchecked):

- `type`: was compared against a hand-written allowlist of `!==` conditions, repeated in create and update. **Done:** both now call `isQuestionType`, backed by `QuestionTypeSchema` (`z.enum`) in `src/lib/schemas/question.ts`. A new type is added in one place.
- `instructions`, `sortOrder`: truthiness and `< 1` checks.
- `allowReuse`: `allowReuseRaw !== "false"`, so any other string means true.
- `templateText`: read as a raw string with no length or format check.
- `groupId`, `passageId`: numbers passed as arguments, trusted.
- `QuestionGroupDataSchema` is defined in `schemas/question.ts` but nothing imports it, so it is dead code.
- `TFNGAnswerEnum` was unused at audit time. **Done (item 3):** it now backs the TFNG `questionData` schema, and the hand-written `includes` check is removed.

Weak points in the Zod schema itself:

- `QuestionInputSchema.questionData` is one flat object with every field optional, for every question type, so the base parse cannot enforce per-type fields. **Done (item 3):** `validateQuestionShape` in `schemas/question.ts` now checks the required fields of each type (`QUESTION_DATA_SCHEMAS`) and runs first in `validateQuestionContent`. Rules that need the group or passage (heading ids, word bank, reuse, paragraph existence, the sentence `____`) are still hand-written.
- `correctAnswer` and `alternativeAnswers` have no maximum length on the admin side. The 200-character cap (`MAX_TYPED_ANSWER_LENGTH`) is only enforced when a student submits.
- `console.log("Received questions:", questions)` is left in both actions.

## Student submission (`submitAttempt`)

This is the most security-relevant input path. **Done:** the item shape is now validated by `SubmittedAnswersSchema` (`src/lib/schemas/attempt.ts`). At audit time the checks were all hand-written:

1. `answers` must be present, valid JSON, and an array.
2. Each item must have a numeric `questionId` and a string `answer`. *(Now the Zod schema: integer `questionId` > 0, string `answer` up to 1000 characters, at most 200 items, no duplicate `questionId`.)*
3. The question must belong to the attempt's test.
4. Domain rules: matching headings and summary box answers must be ids from the group's list, reuse rules are enforced, matching information answers must be a block id of that passage, typed answers are limited to 200 characters.
5. The attempt must exist, must not be submitted, and must not be past `expiresAt` plus the 15 second grace period.

The domain checks (steps 3 to 5) are correct and complete for the current types and are still hand-written, which is fine because they depend on database state.

Other gaps:

- `attemptId` is never checked beyond the database lookup.
- ~~There is no limit on the number of answers.~~ **Done:** capped at 200 items and 1000 characters per answer. The raw JSON string itself still has no size cap.
- Duplicate `questionId` entries are already rejected by hand (`submittedQuestionIds` set, "Duplicate question answer."), so there is no scoring risk there.

## Route params

All dynamic routes convert params with `Number(id)` and no validation. This affects `admin/books/[id]`, `admin/tests/[id]`, `admin/passages/[id]` (and its `edit` and `groups/[groupId]/edit` pages), `test/[id]`, `test/[id]/attempt/[attemptId]` and `.../result`. A non-numeric value gives `NaN`. `test/[id]/page.tsx` and `test/[id]/attempt/[attemptId]/page.tsx` check `Number.isNaN` and call `notFound()`. The other pages in this list were not checked for it. For those, a `NaN` id reaches Prisma and fails with an error instead of a clean 404.

## JSON read from the database

Columns `Question.questionData`, `QuestionGroup.questionData`, `Passage.contentBlocks` and `AttemptAnswer.answer` are `JSONB` with no schema in Prisma. They are read with hand-written type guards (`typeof x === "object" && "key" in x`), as the project convention in `CLAUDE.md` requires. Zod is used on this read path only for `contentBlocks`. The seed script `prisma/seed-dummy.ts` writes these columns directly and bypasses all validation.

## Not covered by Zod

- Client-side forms (`QuestionGroupForm` and the editors) have no Zod use. The server is the only validation layer.
- Environment variables (`DATABASE_URL`) are read with a non-null assertion.
- There is no auth, so no session or role input exists yet.

## Suggested order of work (for M4.2)

1. **Done.** Add a Zod schema for the `submitAttempt` payload (the duplicate check moved into a `.refine`).
2. **Done.** Replace the hand-written type allowlist with a `z.enum` of question types, shared by create and update, so a new type is added in one place.
3. **Done.** Enforce each type's required `questionData` fields with a schema. Implemented as one schema per type chosen by the group type (`validateQuestionShape`), not a discriminated union, because the type lives on the group and not inside each question.
4. Wire up or delete `QuestionGroupDataSchema`. (`TFNGAnswerEnum` is now used.)
5. Add small schemas for the book, test, passage and legacy question actions (`name`, ids, `sortOrder`).
6. Parse route params with one shared helper that returns a 404 on `NaN`.
7. Remove the `console.log("Received questions:", ...)` calls.
