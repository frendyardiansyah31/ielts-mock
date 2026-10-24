import { z } from "zod";

export const SubmittedAnswerSchema = z.object({
  questionId: z.number().int().positive(),
  answer: z.string().max(1000, "Answer is too long."),
});

export const SubmittedAnswersSchema = z
  .array(SubmittedAnswerSchema)
  .max(200, "Too many answers.")
  .refine(
    (answers) =>
      new Set(answers.map((answer) => answer.questionId)).size ===
      answers.length,
    { message: "Duplicate question answer." },
  );

export type SubmittedAnswer = z.infer<typeof SubmittedAnswerSchema>;
