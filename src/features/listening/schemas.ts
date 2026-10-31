import { z } from "zod";
import { MAX_TYPED_ANSWER_LENGTH, normalizeTypedAnswer } from "./grading";
import { hasBrokenBlankMarker, splitNoteLine } from "./notes";

export const LISTENING_MC_TYPE = "multiple_choice";
export const LISTENING_FORM_TYPE = "listening_form_completion";
// Multiple choice with several correct letters ("Choose TWO letters").
export const LISTENING_MS_TYPE = "multiple_select";
// Notes with blanks written as {{id}} inside bullet lines.
export const LISTENING_NOTE_TYPE = "listening_note_completion";

// Groups whose questions are answered by typing and graded against a stored
// list of accepted answers.
export function isTypedGroupType(type: string) {
  return type === LISTENING_FORM_TYPE || type === LISTENING_NOTE_TYPE;
}

export const MIN_MC_OPTIONS = 2;
export const MAX_MC_OPTIONS = 5;

// Audio is a hosted file URL or a site-relative path such as /audio/test1.mp3.
const audioUrl = z
  .string()
  .trim()
  .min(1, "Audio URL is required.")
  .max(2000, "Audio URL is too long.")
  .refine(
    (value) =>
      /^https?:\/\//i.test(value) || (value.startsWith("/") && !value.startsWith("//")),
    "Audio URL must start with http://, https:// or /.",
  );

export const ListeningSectionInputSchema = z.object({
  title: z.string().trim().min(1, "Section title is required.").max(200),
  audioUrl,
  audioDurationSeconds: z
    .number()
    .int("Duration must be a whole number of seconds.")
    .positive("Duration must be greater than 0.")
    .max(6 * 60 * 60, "Duration is too long.")
    .nullable(),
  sortOrder: z
    .number()
    .int("Section order must be a whole number.")
    .min(1, "Section order must be at least 1."),
});

export type ListeningSectionInput = z.infer<typeof ListeningSectionInputSchema>;

const OptionSchema = z.object({
  label: z.string().trim().min(1, "Option label is required."),
  text: z.string().trim().min(1, "Option text cannot be empty."),
});

export const ListeningMcQuestionSchema = z
  .object({
    questionText: z.string().trim().min(1, "Question text is required."),
    explanation: z.string().trim().optional(),
    options: z
      .array(OptionSchema)
      .min(MIN_MC_OPTIONS, `needs at least ${MIN_MC_OPTIONS} options`)
      .max(MAX_MC_OPTIONS, `can have at most ${MAX_MC_OPTIONS} options`),
    correctAnswer: z.string().trim().min(1, "needs a correct answer"),
  })
  .superRefine((question, ctx) => {
    const labels = question.options.map((option) => option.label);

    if (new Set(labels).size !== labels.length) {
      ctx.addIssue({ code: "custom", message: "has duplicate option labels" });
    }

    if (!labels.includes(question.correctAnswer)) {
      ctx.addIssue({
        code: "custom",
        message: "has a correct answer that is not in its options",
      });
    }
  });

export const ListeningMcGroupInputSchema = z.object({
  instructions: z.string().trim().min(1, "Instructions are required."),
  sortOrder: z
    .number()
    .int("Group order must be a whole number.")
    .min(1, "Group order must be at least 1."),
  questions: z
    .array(ListeningMcQuestionSchema)
    .min(1, "At least one question is required."),
});

export type ListeningMcQuestionInput = z.infer<typeof ListeningMcQuestionSchema>;
export type ListeningMcGroupInput = z.infer<typeof ListeningMcGroupInputSchema>;

// First problem as a readable message. Problems inside a list item are
// prefixed with the item, for example "Question 2 needs a correct answer."
function describeIssue(error: z.ZodError, listKey: string, noun: string) {
  const issue = error.issues[0];
  const index =
    issue.path[0] === listKey && typeof issue.path[1] === "number"
      ? issue.path[1]
      : null;

  return index === null
    ? issue.message
    : `${noun} ${index + 1} ${issue.message.replace(/\.$/, "")}.`;
}

// Returns a readable message for the first problem, or null when the input is valid.
export function validateListeningMcGroup(
  value: unknown,
): { data: ListeningMcGroupInput; error: null } | { data: null; error: string } {
  const result = ListeningMcGroupInputSchema.safeParse(value);

  return result.success
    ? { data: result.data, error: null }
    : { data: null, error: describeIssue(result.error, "questions", "Question") };
}

export const MAX_FORM_FIELDS = 40;
export const MAX_FORM_ALTERNATIVES = 10;
export const DEFAULT_FORM_WORD_LIMIT = "NO MORE THAN TWO WORDS AND/OR A NUMBER";

const typedAnswer = z
  .string()
  .trim()
  .max(MAX_TYPED_ANSWER_LENGTH, `answers can be at most ${MAX_TYPED_ANSWER_LENGTH} characters`);

// Drops blanks and repeats, including repeats of the main answer, so the
// stored list holds only answers that can change the outcome.
function cleanAlternatives(correctAnswer: string, alternatives: string[]) {
  const seen = new Set([normalizeTypedAnswer(correctAnswer)]);
  const cleaned: string[] = [];

  for (const alternative of alternatives) {
    const key = normalizeTypedAnswer(alternative);

    if (key !== "" && !seen.has(key)) {
      seen.add(key);
      cleaned.push(alternative);
    }
  }

  return cleaned;
}

// One row of the form: a label and one blank. The key lives only in
// Question.questionData; the label is Question.questionText.
export const ListeningFormFieldSchema = z
  .object({
    fieldLabel: z.string().trim().min(1, "needs a field label").max(200),
    correctAnswer: typedAnswer.min(1, "needs a correct answer"),
    alternativeAnswers: z
      .array(typedAnswer)
      .max(MAX_FORM_ALTERNATIVES, `can have at most ${MAX_FORM_ALTERNATIVES} alternative answers`),
    explanation: z.string().trim().optional(),
  })
  .transform((field) => ({
    ...field,
    alternativeAnswers: cleanAlternatives(
      field.correctAnswer,
      field.alternativeAnswers,
    ),
  }));

export const ListeningFormGroupInputSchema = z.object({
  instructions: z.string().trim().min(1, "Instructions are required."),
  formTitle: z.string().trim().min(1, "Form title is required.").max(200),
  wordLimit: z.string().trim().min(1, "Word limit is required.").max(200),
  sortOrder: z
    .number()
    .int("Group order must be a whole number.")
    .min(1, "Group order must be at least 1."),
  fields: z
    .array(ListeningFormFieldSchema)
    .min(1, "At least one form field is required.")
    .max(MAX_FORM_FIELDS, `A form can have at most ${MAX_FORM_FIELDS} fields.`),
});

export type ListeningFormField = z.infer<typeof ListeningFormFieldSchema>;
export type ListeningFormGroupInput = z.infer<typeof ListeningFormGroupInputSchema>;

export function validateListeningFormGroup(
  value: unknown,
): { data: ListeningFormGroupInput; error: null } | { data: null; error: string } {
  const result = ListeningFormGroupInputSchema.safeParse(value);

  return result.success
    ? { data: result.data, error: null }
    : { data: null, error: describeIssue(result.error, "fields", "Field") };
}

// Reads QuestionGroup.questionData of a form group defensively.
export function readFormGroupData(questionData: unknown): {
  formTitle: string;
  wordLimit: string;
} {
  const data =
    typeof questionData === "object" &&
    questionData !== null &&
    !Array.isArray(questionData)
      ? (questionData as Record<string, unknown>)
      : {};

  return {
    formTitle: typeof data.formTitle === "string" ? data.formTitle : "",
    wordLimit:
      typeof data.wordLimit === "string" && data.wordLimit !== ""
        ? data.wordLimit
        : DEFAULT_FORM_WORD_LIMIT,
  };
}

export const MIN_MS_OPTIONS = 3;
export const MAX_MS_OPTIONS = 7;
export const MIN_MS_CORRECT = 2;

// The number of letters a candidate must choose is the number of correct
// options, so there is no separate "max selections" value to get out of sync.
export const ListeningMsQuestionSchema = z
  .object({
    questionText: z.string().trim().min(1, "Question text is required."),
    explanation: z.string().trim().optional(),
    options: z
      .array(OptionSchema)
      .min(MIN_MS_OPTIONS, `needs at least ${MIN_MS_OPTIONS} options`)
      .max(MAX_MS_OPTIONS, `can have at most ${MAX_MS_OPTIONS} options`),
    correctAnswers: z.array(z.string().trim()),
  })
  .superRefine((question, ctx) => {
    const labels = question.options.map((option) => option.label);

    if (new Set(labels).size !== labels.length) {
      ctx.addIssue({ code: "custom", message: "has duplicate option labels" });
    }

    if (new Set(question.correctAnswers).size !== question.correctAnswers.length) {
      ctx.addIssue({ code: "custom", message: "has a repeated correct answer" });
    }

    if (question.correctAnswers.some((answer) => !labels.includes(answer))) {
      ctx.addIssue({
        code: "custom",
        message: "has a correct answer that is not in its options",
      });
    }

    if (question.correctAnswers.length < MIN_MS_CORRECT) {
      ctx.addIssue({
        code: "custom",
        message: `needs at least ${MIN_MS_CORRECT} correct answers`,
      });
    }

    if (question.correctAnswers.length >= question.options.length) {
      ctx.addIssue({
        code: "custom",
        message: "needs at least one incorrect option",
      });
    }
  });

export const ListeningMsGroupInputSchema = z.object({
  instructions: z.string().trim().min(1, "Instructions are required."),
  sortOrder: z
    .number()
    .int("Group order must be a whole number.")
    .min(1, "Group order must be at least 1."),
  questions: z
    .array(ListeningMsQuestionSchema)
    .min(1, "At least one question is required."),
});

export type ListeningMsQuestionInput = z.infer<typeof ListeningMsQuestionSchema>;
export type ListeningMsGroupInput = z.infer<typeof ListeningMsGroupInputSchema>;

export function validateListeningMsGroup(
  value: unknown,
): { data: ListeningMsGroupInput; error: null } | { data: null; error: string } {
  const result = ListeningMsGroupInputSchema.safeParse(value);

  return result.success
    ? { data: result.data, error: null }
    : { data: null, error: describeIssue(result.error, "questions", "Question") };
}

const LETTER_COUNT_WORDS = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN"];

// "TWO" for 2, used in "Choose TWO letters". Falls back to the digit.
export function letterCountWord(count: number) {
  return LETTER_COUNT_WORDS[count] || String(count);
}

export const MAX_NOTE_SECTIONS = 20;
export const MAX_NOTE_BLANKS = 40;
export const MAX_NOTE_BULLET_LENGTH = 500;

const NoteAnswerSchema = z
  .object({
    blankId: z.string().trim().min(1),
    correctAnswer: typedAnswer.min(1, "needs a correct answer"),
    alternativeAnswers: z
      .array(typedAnswer)
      .max(MAX_FORM_ALTERNATIVES, `can have at most ${MAX_FORM_ALTERNATIVES} alternative answers`),
    explanation: z.string().trim().optional(),
  })
  .transform((answer) => ({
    ...answer,
    alternativeAnswers: cleanAlternatives(
      answer.correctAnswer,
      answer.alternativeAnswers,
    ),
  }));

// Answers arrive keyed by the blank id written in the notes. The server finds
// the blanks itself, so question order and numbers cannot be typed wrongly.
export const ListeningNoteGroupInputSchema = z
  .object({
    instructions: z.string().trim().min(1, "Instructions are required."),
    title: z.string().trim().min(1, "Note title is required.").max(200),
    wordLimit: z.string().trim().min(1, "Word limit is required.").max(200),
    sortOrder: z
      .number()
      .int("Group order must be a whole number.")
      .min(1, "Group order must be at least 1."),
    sections: z
      .array(
        z.object({
          heading: z.string().trim().max(200),
          bullets: z.array(z.string().trim().max(MAX_NOTE_BULLET_LENGTH, `Bullets can be at most ${MAX_NOTE_BULLET_LENGTH} characters.`)),
        }),
      )
      .min(1, "At least one section is required.")
      .max(MAX_NOTE_SECTIONS, `A note can have at most ${MAX_NOTE_SECTIONS} sections.`),
    answers: z.array(NoteAnswerSchema),
  })
  .superRefine((note, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });

    note.sections.forEach((section, index) => {
      const bullets = section.bullets.filter((bullet) => bullet !== "");

      if (bullets.length === 0) {
        fail(`Section ${index + 1} needs at least one bullet.`);
      }

      if (bullets.some(hasBrokenBlankMarker)) {
        fail(
          `Section ${index + 1} has a broken blank marker. Write blanks as {{1}}, {{2}} with no spaces.`,
        );
      }
    });

    const ids = note.sections.flatMap((section) =>
      section.bullets.flatMap((bullet) =>
        splitNoteLine(bullet).flatMap((segment) =>
          segment.type === "blank" ? [segment.blankId] : [],
        ),
      ),
    );

    if (ids.length === 0) {
      fail("Add at least one blank to the notes, for example {{1}}.");
    }

    if (ids.length > MAX_NOTE_BLANKS) {
      fail(`A note can have at most ${MAX_NOTE_BLANKS} blanks.`);
    }

    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) {
      fail(`Blank {{${id}}} is used more than once.`);
    }

    const answerIds = note.answers.map((answer) => answer.blankId);

    for (const id of answerIds.filter((id) => !ids.includes(id))) {
      fail(`The answer for {{${id}}} has no matching blank in the notes.`);
    }

    for (const id of ids.filter((id) => !answerIds.includes(id))) {
      fail(`Blank {{${id}}} has no answer.`);
    }
  })
  .transform((note) => {
    const sections = note.sections.map((section) => ({
      heading: section.heading,
      bullets: section.bullets.filter((bullet) => bullet !== ""),
    }));
    const answerById = new Map(note.answers.map((answer) => [answer.blankId, answer]));
    const blanks: {
      blankId: string;
      // The bullet the blank sits in, kept as Question.questionText.
      line: string;
      correctAnswer: string;
      alternativeAnswers: string[];
      explanation?: string;
    }[] = [];

    for (const section of sections) {
      for (const bullet of section.bullets) {
        for (const segment of splitNoteLine(bullet)) {
          const answer =
            segment.type === "blank" ? answerById.get(segment.blankId) : undefined;

          if (answer) {
            blanks.push({
              blankId: answer.blankId,
              line: bullet,
              correctAnswer: answer.correctAnswer,
              alternativeAnswers: answer.alternativeAnswers,
              explanation: answer.explanation,
            });
          }
        }
      }
    }

    return { ...note, sections, blanks };
  });

export type ListeningNoteGroupInput = z.infer<typeof ListeningNoteGroupInputSchema>;

export function validateListeningNoteGroup(
  value: unknown,
): { data: ListeningNoteGroupInput; error: null } | { data: null; error: string } {
  const result = ListeningNoteGroupInputSchema.safeParse(value);

  return result.success
    ? { data: result.data, error: null }
    : { data: null, error: describeIssue(result.error, "answers", "Blank") };
}

// Matching: a shared list of lettered options and several items to match to
// them. The options live in group questionData; each item is one Question whose
// questionData holds the correct option label.
export const LISTENING_MATCHING_TYPE = "listening_matching";

export const MIN_MATCHING_OPTIONS = 2;
export const MAX_MATCHING_OPTIONS = 10;
export const MAX_MATCHING_ITEMS = 20;

export const ListeningMatchingItemSchema = z.object({
  text: z.string().trim().min(1, "needs an item text").max(300),
  correctAnswer: z.string().trim().min(1, "needs a correct option"),
  explanation: z.string().trim().optional(),
});

export const ListeningMatchingGroupInputSchema = z
  .object({
    instructions: z.string().trim().min(1, "Instructions are required."),
    optionsTitle: z.string().trim().max(200),
    allowReuse: z.boolean(),
    sortOrder: z
      .number()
      .int("Group order must be a whole number.")
      .min(1, "Group order must be at least 1."),
    options: z
      .array(OptionSchema)
      .min(MIN_MATCHING_OPTIONS, `Add at least ${MIN_MATCHING_OPTIONS} options.`)
      .max(MAX_MATCHING_OPTIONS, `Use at most ${MAX_MATCHING_OPTIONS} options.`),
    items: z
      .array(ListeningMatchingItemSchema)
      .min(1, "At least one item is required.")
      .max(MAX_MATCHING_ITEMS, `Use at most ${MAX_MATCHING_ITEMS} items.`),
  })
  .superRefine((group, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const labels = group.options.map((option) => option.label);

    if (new Set(labels).size !== labels.length) {
      fail("Option labels must be unique.");
    }

    const unknown = group.items.findIndex(
      (item) => !labels.includes(item.correctAnswer),
    );

    if (unknown !== -1) {
      fail(`Item ${unknown + 1} has a correct option that is not in the list.`);
    }

    if (!group.allowReuse) {
      const answers = group.items.map((item) => item.correctAnswer);

      if (new Set(answers).size !== answers.length) {
        fail(
          "Two items have the same correct option. Allow options to be used more than once, or change the key.",
        );
      }
    }
  });

export type ListeningMatchingGroupInput = z.infer<
  typeof ListeningMatchingGroupInputSchema
>;

export function validateListeningMatchingGroup(
  value: unknown,
): { data: ListeningMatchingGroupInput; error: null } | { data: null; error: string } {
  const result = ListeningMatchingGroupInputSchema.safeParse(value);

  return result.success
    ? { data: result.data, error: null }
    : { data: null, error: describeIssue(result.error, "items", "Item") };
}

// Reads QuestionGroup.questionData of a matching group defensively.
export function readMatchingGroupData(questionData: unknown): {
  optionsTitle: string;
  allowReuse: boolean;
  options: { label: string; text: string }[];
} {
  const data =
    typeof questionData === "object" &&
    questionData !== null &&
    !Array.isArray(questionData)
      ? (questionData as Record<string, unknown>)
      : {};

  const options = Array.isArray(data.options)
    ? data.options.flatMap((option): { label: string; text: string }[] => {
        if (typeof option !== "object" || option === null) return [];

        const { label, text } = option as Record<string, unknown>;

        return typeof label === "string" && typeof text === "string"
          ? [{ label, text }]
          : [];
      })
    : [];

  return {
    optionsTitle: typeof data.optionsTitle === "string" ? data.optionsTitle : "",
    allowReuse: data.allowReuse === true,
    options,
  };
}

// The correct option label of a matching item, or "" when missing.
export function readMatchingCorrectAnswer(questionData: unknown): string {
  return typeof questionData === "object" &&
    questionData !== null &&
    !Array.isArray(questionData) &&
    typeof (questionData as Record<string, unknown>).correctAnswer === "string"
    ? ((questionData as Record<string, unknown>).correctAnswer as string)
    : "";
}
