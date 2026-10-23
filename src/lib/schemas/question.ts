import { z } from "zod";

export const MultipleChoiceOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  text: z.string().trim().min(1, "Option text cannot be empty"),
});

export const HeadingOptionSchema = z.object({
  id: z.string().trim().min(1, "Heading ID is required"),
  label: z.string().trim().min(1, "Heading label is required"),
  text: z.string().trim().min(1, "Heading text is required"),
});

export const TFNGAnswerEnum = z.enum(["TRUE", "FALSE", "NOT GIVEN"]);

export const QuestionInputSchema = z.object({
  id: z.string(),
  questionText: z.string().trim().min(1, "Question text is required"),
  explanation: z.string().trim().optional(),
  questionData: z.object({
    options: z.array(MultipleChoiceOptionSchema).optional(),
    correctAnswer: z.string().trim().optional(),
    correctAnswers: z.array(z.string().trim().min(1)).optional(),
    passageBlockId: z.string().trim().optional(),
    blankId: z.string().trim().optional(),
    alternativeAnswers: z.array(z.string().trim()).optional(),
  }),
});

export const QuestionGroupDataSchema = z.object({
  headings: z.array(HeadingOptionSchema).optional(),
  templateText: z.string().optional(),
  wordBank: z.array(HeadingOptionSchema).optional(),
  allowReuse: z.boolean().optional(),
});

export type MultipleChoiceOption = z.infer<typeof MultipleChoiceOptionSchema>;
export type HeadingOption = z.infer<typeof HeadingOptionSchema>;
export type QuestionInput = z.infer<typeof QuestionInputSchema>;
export type QuestionGroupData = z.infer<typeof QuestionGroupDataSchema>;
