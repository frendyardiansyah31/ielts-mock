import { z } from "zod";

export const LISTENING_MC_TYPE = "multiple_choice";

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

// Returns a readable message for the first problem, or null when the input is valid.
export function validateListeningMcGroup(
  value: unknown,
): { data: ListeningMcGroupInput; error: null } | { data: null; error: string } {
  const result = ListeningMcGroupInputSchema.safeParse(value);

  if (result.success) {
    return { data: result.data, error: null };
  }

  const issue = result.error.issues[0];
  const questionIndex =
    issue.path[0] === "questions" && typeof issue.path[1] === "number"
      ? issue.path[1]
      : null;

  return {
    data: null,
    error:
      questionIndex === null
        ? issue.message
        : `Question ${questionIndex + 1} ${issue.message.replace(/\.$/, "")}.`,
  };
}
