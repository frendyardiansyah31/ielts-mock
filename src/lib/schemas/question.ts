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

const requiredText = (message: string) =>
  z.string(message).trim().min(1, message);

// Required `questionData` shape per question type. Cross-field rules that
// need the group or the passage (word bank, paragraph ids) stay in the actions.
const typedAnswerData = z.object({
  correctAnswer: requiredText("a correct answer is required"),
  alternativeAnswers: z.array(z.string().trim()).optional(),
});

const QUESTION_DATA_SCHEMAS: Record<QuestionType, z.ZodType> = {
  multiple_choice: z.object({
    options: z
      .array(MultipleChoiceOptionSchema)
      .min(2, "needs at least 2 options")
      .max(5, "can have at most 5 options"),
    correctAnswers: z
      .array(requiredText("a correct answer is empty"))
      .min(1, "needs at least one correct answer"),
  }),
  tfng: z.object({
    correctAnswer: z.enum(
      TFNGAnswerEnum.options,
      "needs TRUE, FALSE or NOT GIVEN as the correct answer",
    ),
  }),
  matching_headings: z.object({
    passageBlockId: requiredText("needs a paragraph selected"),
    correctAnswer: requiredText("needs a correct heading"),
  }),
  matching_information: z.object({
    correctAnswer: requiredText("needs a correct paragraph"),
  }),
  summary_completion_box: z.object({
    blankId: requiredText("must be linked to a blank"),
    correctAnswer: requiredText("needs a correct word"),
  }),
  summary_completion_text: z.object({
    blankId: requiredText("must be linked to a blank"),
    correctAnswer: requiredText("a correct answer is required"),
    alternativeAnswers: z.array(z.string().trim()).optional(),
  }),
  short_answer: typedAnswerData,
  sentence_completion: typedAnswerData,
};

// Returns the first shape error as a readable message, or null when valid.
export function validateQuestionShape(
  questions: QuestionInput[],
  type: QuestionType,
): string | null {
  const schema = QUESTION_DATA_SCHEMAS[type];

  for (const [index, question] of questions.entries()) {
    const result = schema.safeParse(question.questionData);

    if (!result.success) {
      return `Question ${index + 1} ${result.error.issues[0].message}.`;
    }
  }

  return null;
}
