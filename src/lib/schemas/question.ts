import { z } from "zod";
import {
  MATCHING_INFORMATION_TYPE,
  SENTENCE_COMPLETION_TYPE,
  SHORT_ANSWER_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SUMMARY_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

// Single source of truth for the types an admin can create or edit.
export const QuestionTypeSchema = z.enum([
  "multiple_choice",
  "tfng",
  "matching_headings",
  SUMMARY_COMPLETION_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SHORT_ANSWER_TYPE,
  SENTENCE_COMPLETION_TYPE,
  MATCHING_INFORMATION_TYPE,
]);

export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export function isQuestionType(value: unknown): value is QuestionType {
  return QuestionTypeSchema.safeParse(value).success;
}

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
