"use server";

import { revalidatePath } from "next/cache";
import { prisma, Prisma } from "@/lib/prisma";
import { PassageBlocksSchema, type PassageBlock } from "@/lib/schemas/passage";
import {
  QuestionInputSchema,
  HeadingOptionSchema,
  type QuestionInput,
  HeadingOption,
} from "@/lib/schemas/question";
import z from "zod";
import {
  getSummaryBlankIds,
  isTypedQuestionType,
  MATCHING_INFORMATION_TYPE,
  SENTENCE_BLANK,
  SENTENCE_COMPLETION_TYPE,
  SHORT_ANSWER_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SUMMARY_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

function parseQuestions(value: unknown): QuestionInput[] {
  const result = z
    .array(QuestionInputSchema)
    .min(1, "At least one question is required.")
    .safeParse(value);

  if (!result.success) {
    console.error("Question validation failed:", result.error.issues);
    throw new Error("INVALID_QUESTIONS");
  }

  return result.data;
}

function parsePassageBlocks(value: string): PassageBlock[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("INVALID_PASSAGE_BLOCKS");
  }

  const result = PassageBlocksSchema.safeParse(parsed);

  if (!result.success) {
    console.error("Passage blocks validation failed:", result.error.issues);

    throw new Error("INVALID_PASSAGE_BLOCKS");
  }

  return result.data;
}

type SummaryInput = {
  templateText: string;
  wordBank: HeadingOption[];
  allowReuse: boolean;
};

// Returns null when the submitted word bank is not valid JSON of the right shape.
function parseWordBank(
  value: FormDataEntryValue | null,
): HeadingOption[] | null {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }

  try {
    const result = z
      .array(HeadingOptionSchema)
      .safeParse(JSON.parse(value) as unknown);

    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function validateSummaryCompletion(
  questions: QuestionInput[],
  summary: SummaryInput,
  typed: boolean,
): string | null {
  const tokenIds = getSummaryBlankIds(summary.templateText);

  if (tokenIds.length === 0) {
    return "The summary text must contain at least one blank, e.g. {{1}}.";
  }

  if (new Set(tokenIds).size !== tokenIds.length) {
    return "Each blank in the summary text can only appear once.";
  }

  const blankIds = questions.map((question) => question.questionData.blankId);

  if (blankIds.some((blankId) => !blankId)) {
    return "Every question must be linked to a blank.";
  }

  if (new Set(blankIds).size !== blankIds.length) {
    return "Each blank can only be used by one question.";
  }

  if (
    blankIds.length !== tokenIds.length ||
    !tokenIds.every((tokenId) => blankIds.includes(tokenId))
  ) {
    return "Blanks in the summary text and the questions must match exactly.";
  }

  // Typed answers are free text, so there is no word bank to check against.
  if (typed) {
    return questions.every((question) =>
      question.questionData.correctAnswer?.trim(),
    )
      ? null
      : "Every question must have a correct answer.";
  }

  const bankIds = summary.wordBank.map((word) => word.id);

  if (new Set(bankIds).size !== bankIds.length) {
    return "Each word bank entry must have a unique ID.";
  }

  if (bankIds.length <= questions.length) {
    return "The word bank must have more options than there are blanks.";
  }

  const answers = questions.map(
    (question) => question.questionData.correctAnswer,
  );

  if (!answers.every((answer) => answer && bankIds.includes(answer))) {
    return "Every question must have a correct word from the word bank.";
  }

  if (!summary.allowReuse && new Set(answers).size !== answers.length) {
    return "A word can only be the correct answer once when reuse is disabled.";
  }

  return null;
}

function buildGroupData(
  type: string,
  headings: HeadingOption[],
  summary: SummaryInput,
): Prisma.InputJsonObject | undefined {
  if (type === "matching_headings") {
    return { headings, allowReuse: summary.allowReuse };
  }

  if (type === MATCHING_INFORMATION_TYPE) {
    return { allowReuse: summary.allowReuse };
  }

  if (type === SUMMARY_COMPLETION_TYPE) {
    return {
      templateText: summary.templateText,
      allowReuse: summary.allowReuse,
      wordBank: summary.wordBank,
    };
  }

  if (type === SUMMARY_COMPLETION_TEXT_TYPE) {
    return { templateText: summary.templateText };
  }

  return undefined;
}

// Saves the correct answer using the format for each question type.
function buildQuestionData(
  type: string,
  question: QuestionInput,
): Prisma.InputJsonObject {
  const { questionData } = question;

  if (type === "matching_headings") {
    return {
      passageBlockId: questionData.passageBlockId ?? "",
      correctAnswer: questionData.correctAnswer ?? "",
    };
  }

  if (type === SUMMARY_COMPLETION_TYPE) {
    return {
      blankId: questionData.blankId ?? "",
      correctAnswer: questionData.correctAnswer ?? "",
    };
  }

  if (type === SUMMARY_COMPLETION_TEXT_TYPE) {
    return {
      blankId: questionData.blankId ?? "",
      correctAnswer: questionData.correctAnswer ?? "",
      alternativeAnswers: (questionData.alternativeAnswers ?? []).filter(
        (answer) => answer !== "",
      ),
    };
  }

  if (isTypedQuestionType(type)) {
    return {
      correctAnswer: questionData.correctAnswer ?? "",
      alternativeAnswers: (questionData.alternativeAnswers ?? []).filter(
        (answer) => answer !== "",
      ),
    };
  }

  if (type === "multiple_choice") {
    return { correctAnswers: questionData.correctAnswers ?? [] };
  }

  return { correctAnswer: questionData.correctAnswer ?? "" };
}

function validateQuestionContent(
  questions: QuestionInput[],
  type: string,
  headings: HeadingOption[],
  contentBlocks: unknown,
  summary: SummaryInput,
): string | null {
  if (type === SUMMARY_COMPLETION_TYPE) {
    return validateSummaryCompletion(questions, summary, false);
  }

  if (type === SUMMARY_COMPLETION_TEXT_TYPE) {
    return validateSummaryCompletion(questions, summary, true);
  }

  for (const [index, question] of questions.entries()) {
    const correctAnswer = question.questionData.correctAnswer;

    if (isTypedQuestionType(type)) {
      if (
        type === SENTENCE_COMPLETION_TYPE &&
        !question.questionText.includes(SENTENCE_BLANK)
      ) {
        return `Question ${index + 1} must contain a blank (${SENTENCE_BLANK}).`;
      }

      if (!correctAnswer?.trim()) {
        return `Question ${index + 1} must have a correct answer.`;
      }

      continue;
    }

    if (type === "tfng") {
      if (
        typeof correctAnswer !== "string" ||
        !["TRUE", "FALSE", "NOT GIVEN"].includes(correctAnswer)
      ) {
        return `Question ${index + 1} must have a valid correct answer.`;
      }

      continue;
    }

    if (type === "matching_headings") {
      const passageBlockId = question.questionData.passageBlockId;

      if (!passageBlockId?.trim()) {
        return `Question ${index + 1} must have a paragraph selected.`;
      }

      const duplicateParagraph = questions.some(
        (otherQuestion, otherIndex) =>
          otherIndex !== index &&
          otherQuestion.questionData.passageBlockId === passageBlockId,
      );

      if (duplicateParagraph) {
        return `Question ${index + 1} cannot use a paragraph that is already assigned to another question.`;
      }

      if (headings.length === 0) {
        return "Add at least one heading to this question group.";
      }

      const headingIds = headings.map((heading) => heading.id);

      if (new Set(headingIds).size !== headingIds.length) {
        return "Each heading must have a unique ID.";
      }

      if (
        typeof correctAnswer !== "string" ||
        !headingIds.includes(correctAnswer)
      ) {
        return `Question ${index + 1} must have a correct heading from the heading list.`;
      }

      const parsedBlocks = PassageBlocksSchema.safeParse(contentBlocks);

      if (!parsedBlocks.success) {
        return "The passage paragraph configuration is invalid.";
      }

      const paragraphExists = parsedBlocks.data.some(
        (block) => block.id === passageBlockId,
      );

      if (!paragraphExists) {
        return `Question ${index + 1} references a paragraph that does not exist in this passage.`;
      }

      continue;
    }

    if (type === MATCHING_INFORMATION_TYPE) {
      if (!question.questionText.trim()) {
        return `Question ${index + 1} must have a statement.`;
      }

      const parsedBlocks = PassageBlocksSchema.safeParse(contentBlocks);

      if (
        !parsedBlocks.success ||
        !parsedBlocks.data.some((block) => block.id === correctAnswer)
      ) {
        return `Question ${index + 1} must have a correct paragraph from this passage.`;
      }

      const duplicateParagraph = questions.some(
        (otherQuestion, otherIndex) =>
          otherIndex !== index &&
          otherQuestion.questionData.correctAnswer === correctAnswer,
      );

      if (!summary.allowReuse && duplicateParagraph) {
        return `Question ${index + 1} uses a paragraph that another question already uses.`;
      }

      continue;
    }

    if (type === "multiple_choice") {
      const options = question.questionData.options ?? [];
      const correctAnswers = question.questionData.correctAnswers ?? [];

      if (options.length < 2 || options.length > 5) {
        return `Question ${index + 1} must have between 2 and 5 options.`;
      }

      for (const option of options) {
        if (!option.text.trim()) {
          return `Question ${index + 1} has an empty option.`;
        }
      }

      const optionLabels = options.map((option) => option.label);

      if (new Set(optionLabels).size !== optionLabels.length) {
        return `Question ${index + 1} has duplicate option labels.`;
      }

      if (correctAnswers.length === 0) {
        return `Question ${index + 1} must have at least one correct answer.`;
      }

      if (new Set(correctAnswers).size !== correctAnswers.length) {
        return `Question ${index + 1} has duplicate correct answers.`;
      }

      if (!correctAnswers.every((answer) => optionLabels.includes(answer))) {
        return `Question ${index + 1} has a correct answer that is not in its options.`;
      }
    }
  }

  return null;
}

export type PassageActionState = {
  success: boolean;
  message: string;
};

export async function createPassage(
  _previousState: PassageActionState,
  formData: FormData,
): Promise<PassageActionState> {
  const testId = Number(formData.get("testId"));
  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const sortOrder = Number(formData.get("sortOrder"));
  const contentBlocksRaw = formData.get("contentBlocks")?.toString();

  let contentBlocks: PassageBlock[] | undefined;

  if (typeof contentBlocksRaw === "string" && contentBlocksRaw.trim()) {
    try {
      contentBlocks = parsePassageBlocks(contentBlocksRaw);
    } catch {
      return {
        success: false,
        message: "Invalid passage blocks data.",
      };
    }
  }

  if (!testId) {
    return {
      success: false,
      message: "Please select a test.",
    };
  }

  if (!title) {
    return {
      success: false,
      message: "Passage title is required.",
    };
  }

  if (!content) {
    return {
      success: false,
      message: "Passage content is required.",
    };
  }

  if (!sortOrder || sortOrder < 1) {
    return {
      success: false,
      message: "Sort order must be at least 1.",
    };
  }

  try {
    await prisma.passage.create({
      data: {
        testId,
        title,
        content,
        sortOrder,
        ...(contentBlocks !== undefined ? { contentBlocks } : {}),
      },
    });

    revalidatePath("/admin/passages");

    return {
      success: true,
      message: "Passage created successfully.",
    };
  } catch (error) {
    console.error("Failed to create passage:", error);

    return {
      success: false,
      message: "Failed to create passage. Please try again.",
    };
  }
}

export async function updatePassage(
  id: number,
  _previousState: PassageActionState,
  formData: FormData,
): Promise<PassageActionState> {
  const testId = Number(formData.get("testId"));
  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const sortOrder = Number(formData.get("sortOrder"));
  const contentBlocksRaw = formData.get("contentBlocks")?.toString();

  let contentBlocks: PassageBlock[] | undefined;

  if (typeof contentBlocksRaw === "string" && contentBlocksRaw.trim()) {
    try {
      contentBlocks = parsePassageBlocks(contentBlocksRaw);
    } catch {
      return {
        success: false,
        message: "Invalid passage blocks data.",
      };
    }
  }

  if (!testId) {
    return {
      success: false,
      message: "Please select a test.",
    };
  }

  if (!title) {
    return {
      success: false,
      message: "Passage title is required.",
    };
  }

  if (!content) {
    return {
      success: false,
      message: "Passage content is required.",
    };
  }

  if (!sortOrder || sortOrder < 1) {
    return {
      success: false,
      message: "Sort order must be at least 1.",
    };
  }

  try {
    await prisma.passage.update({
      where: {
        id,
      },
      data: {
        testId,
        title,
        content,
        sortOrder,
        ...(contentBlocks !== undefined ? { contentBlocks } : {}),
      },
    });

    revalidatePath("/admin/passages");
    revalidatePath(`/admin/passages/${id}`);

    return {
      success: true,
      message: "Changes saved successfully.",
    };
  } catch (error) {
    console.error("Failed to update passage:", error);

    return {
      success: false,
      message: "Failed to save changes. Please try again.",
    };
  }
}

export async function deletePassage(id: number): Promise<PassageActionState> {
  try {
    await prisma.passage.delete({
      where: {
        id,
      },
    });

    revalidatePath("/admin/passages");

    return {
      success: true,
      message: "Passage deleted successfully.",
    };
  } catch (error) {
    console.error("Failed to delete passage:", error);

    return {
      success: false,
      message:
        "Failed to delete passage. It may still contain question groups.",
    };
  }
}

export type QuestionGroupActionState = {
  success: boolean;
  message: string;
};

export async function createQuestionGroup(
  passageId: number,
  _previousState: QuestionGroupActionState,
  formData: FormData,
): Promise<QuestionGroupActionState> {
  const type = formData.get("type")?.toString();
  const instructions = formData.get("instructions")?.toString().trim();
  const sortOrder = Number(formData.get("sortOrder"));
  const questionsRaw = formData.get("questions")?.toString();
  const headingsRaw = formData.get("headings");
  const allowReuseRaw = formData.get("allowReuse")?.toString();
  const allowReuse = allowReuseRaw !== "false";
  const templateText = formData.get("templateText")?.toString() ?? "";
  const wordBank = parseWordBank(formData.get("wordBank"));

  let headings: HeadingOption[] = [];

  if (typeof headingsRaw === "string" && headingsRaw.trim()) {
    try {
      const parsedHeadings: unknown = JSON.parse(headingsRaw);

      const result = z.array(HeadingOptionSchema).safeParse(parsedHeadings);

      if (!result.success) {
        return {
          success: false,
          message: "Invalid headings data.",
        };
      }

      headings = result.data;
    } catch {
      return {
        success: false,
        message: "Invalid headings data.",
      };
    }
  }

  if (
    type !== "multiple_choice" &&
    type !== "tfng" &&
    type !== "matching_headings" &&
    type !== SUMMARY_COMPLETION_TYPE &&
    type !== SUMMARY_COMPLETION_TEXT_TYPE &&
    type !== SHORT_ANSWER_TYPE &&
    type !== SENTENCE_COMPLETION_TYPE &&
    type !== MATCHING_INFORMATION_TYPE
  ) {
    return {
      success: false,
      message: "Invalid question type.",
    };
  }

  if (!wordBank) {
    return {
      success: false,
      message: "Invalid word bank data.",
    };
  }

  if (!instructions) {
    return {
      success: false,
      message: "Instructions are required.",
    };
  }

  if (!sortOrder || sortOrder < 1) {
    return {
      success: false,
      message: "Group order must be at least 1.",
    };
  }

  if (!questionsRaw) {
    return {
      success: false,
      message: "At least one question is required.",
    };
  }

  let questions: QuestionInput[];

  try {
    const parsedQuestions: unknown = JSON.parse(questionsRaw);
    questions = parseQuestions(parsedQuestions);
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_QUESTIONS") {
      return {
        success: false,
        message: "Invalid question data.",
      };
    }

    return {
      success: false,
      message: "Invalid questions data.",
    };
  }

  console.log("Received questions:", questions);

  try {
    await prisma.$transaction(async (tx) => {
      const passage = await tx.passage.findUnique({
        where: { id: passageId },
        select: { contentBlocks: true },
      });

      if (!passage) {
        throw new Error("PASSAGE_NOT_FOUND");
      }

      const contentError = validateQuestionContent(
        questions,
        type,
        headings,
        passage.contentBlocks,
        { templateText, wordBank, allowReuse },
      );

      if (contentError) {
        throw new Error(`INVALID_CONTENT:${contentError}`);
      }

      const questionGroup = await tx.questionGroup.create({
        data: {
          passageId,
          type,
          instructions,
          sortOrder,
          questionData: buildGroupData(type, headings, {
            templateText,
            wordBank,
            allowReuse,
          }),
        },
      });

      for (const [index, question] of questions.entries()) {
        await tx.question.create({
          data: {
            questionGroupId: questionGroup.id,
            questionText: question.questionText,
            sortOrder: index + 1,

            // Save the correct answer using the format for each question type.
            questionData: buildQuestionData(type, question),
            explanation: question.explanation || null,

            // Create answer options for Multiple Choice questions.
            ...(type === "multiple_choice"
              ? {
                  options: {
                    create: (question.questionData.options ?? []).map(
                      (option, optionIndex) => ({
                        label: option.label,
                        optionText: option.text,
                        isCorrect: (
                          question.questionData.correctAnswers ?? []
                        ).includes(option.label),
                        sortOrder: optionIndex + 1,
                      }),
                    ),
                  },
                }
              : {}),
          },
        });
      }
    });

    revalidatePath(`/admin/passages/${passageId}`);

    return {
      success: true,
      message: "Question group created successfully.",
    };
  } catch (error) {
    console.error("Failed to create question group:", error);
    if (error instanceof Error && error.message === "PASSAGE_NOT_FOUND") {
      return {
        success: false,
        message: "Passage not found.",
      };
    }

    if (
      error instanceof Error &&
      error.message.startsWith("INVALID_CONTENT:")
    ) {
      return {
        success: false,
        message: error.message.slice("INVALID_CONTENT:".length),
      };
    }

    return {
      success: false,
      message: "Failed to create question group. Please try again.",
    };
  }
}

export async function updateQuestionGroup(
  groupId: number,
  _previousState: QuestionGroupActionState,
  formData: FormData,
): Promise<QuestionGroupActionState> {
  const type = formData.get("type")?.toString();
  const instructions = formData.get("instructions")?.toString().trim();
  const sortOrder = Number(formData.get("sortOrder"));
  const questionsRaw = formData.get("questions")?.toString();
  const headingsRaw = formData.get("headings");
  const allowReuseRaw = formData.get("allowReuse")?.toString();
  const allowReuse = allowReuseRaw !== "false";
  const templateText = formData.get("templateText")?.toString() ?? "";
  const wordBank = parseWordBank(formData.get("wordBank"));

  let headings: HeadingOption[] = [];

  if (typeof headingsRaw === "string" && headingsRaw.trim()) {
    try {
      const parsedHeadings: unknown = JSON.parse(headingsRaw);

      const result = z.array(HeadingOptionSchema).safeParse(parsedHeadings);

      if (!result.success) {
        return {
          success: false,
          message: "Invalid headings data.",
        };
      }

      headings = result.data;
    } catch {
      return {
        success: false,
        message: "Invalid headings data.",
      };
    }
  }

  if (
    type !== "multiple_choice" &&
    type !== "tfng" &&
    type !== "matching_headings" &&
    type !== SUMMARY_COMPLETION_TYPE &&
    type !== SUMMARY_COMPLETION_TEXT_TYPE &&
    type !== SHORT_ANSWER_TYPE &&
    type !== SENTENCE_COMPLETION_TYPE &&
    type !== MATCHING_INFORMATION_TYPE
  ) {
    return {
      success: false,
      message: "Invalid question type.",
    };
  }

  if (!wordBank) {
    return {
      success: false,
      message: "Invalid word bank data.",
    };
  }

  if (!instructions) {
    return {
      success: false,
      message: "Instructions are required.",
    };
  }

  if (!sortOrder || sortOrder < 1) {
    return {
      success: false,
      message: "Group order must be at least 1.",
    };
  }

  if (!questionsRaw) {
    return {
      success: false,
      message: "At least one question is required.",
    };
  }

  let questions: QuestionInput[];

  try {
    const parsedQuestions: unknown = JSON.parse(questionsRaw);
    questions = parseQuestions(parsedQuestions);
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_QUESTIONS") {
      return {
        success: false,
        message: "Invalid question data.",
      };
    }

    return {
      success: false,
      message: "Invalid questions data.",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const questionGroup = await tx.questionGroup.findUnique({
        where: { id: groupId },
        include: {
          passage: true,
          questions: {
            include: {
              answers: true,
            },
          },
        },
      });

      if (!questionGroup) {
        throw new Error("QUESTION_GROUP_NOT_FOUND");
      }

      const contentError = validateQuestionContent(
        questions,
        type,
        headings,
        questionGroup.passage.contentBlocks,
        { templateText, wordBank, allowReuse },
      );

      if (contentError) {
        throw new Error(`INVALID_CONTENT:${contentError}`);
      }

      const hasAttempts = questionGroup.questions.some(
        (question) => question.answers.length > 0,
      );

      if (hasAttempts) {
        throw new Error("QUESTION_GROUP_HAS_ATTEMPTS");
      }

      await tx.questionGroup.update({
        where: { id: groupId },
        data: {
          type,
          instructions,
          sortOrder,
          questionData: buildGroupData(type, headings, {
            templateText,
            wordBank,
            allowReuse,
          }),
        },
      });

      await tx.question.deleteMany({
        where: {
          questionGroupId: groupId,
        },
      });

      for (const [index, question] of questions.entries()) {
        await tx.question.create({
          data: {
            questionGroupId: questionGroup.id,
            questionText: question.questionText.trim(),
            sortOrder: index + 1,

            questionData: buildQuestionData(type, question),
            explanation: question.explanation || null,

            ...(type === "multiple_choice"
              ? {
                  options: {
                    create: (question.questionData.options ?? []).map(
                      (option, optionIndex) => ({
                        label: option.label,
                        optionText: option.text.trim(),
                        isCorrect: (
                          question.questionData.correctAnswers ?? []
                        ).includes(option.label),
                        sortOrder: optionIndex + 1,
                      }),
                    ),
                  },
                }
              : {}),
          },
        });
      }
    });

    revalidatePath(`/admin/passages`);

    return {
      success: true,
      message: "Question group updated successfully.",
    };
  } catch (error) {
    console.error("Failed to update question group:", error);

    if (
      error instanceof Error &&
      error.message === "QUESTION_GROUP_NOT_FOUND"
    ) {
      return {
        success: false,
        message: "Question group not found.",
      };
    }

    if (
      error instanceof Error &&
      error.message === "QUESTION_GROUP_HAS_ATTEMPTS"
    ) {
      return {
        success: false,
        message:
          "This question group cannot be edited because it has already been used in an attempt.",
      };
    }

    if (
      error instanceof Error &&
      error.message.startsWith("INVALID_CONTENT:")
    ) {
      return {
        success: false,
        message: error.message.slice("INVALID_CONTENT:".length),
      };
    }

    return {
      success: false,
      message: "Failed to update question group. Please try again.",
    };
  }
}

export async function deleteQuestionGroup(
  groupId: number,
): Promise<QuestionGroupActionState> {
  try {
    const questionGroup = await prisma.questionGroup.findUnique({
      where: {
        id: groupId,
      },
      include: {
        questions: {
          include: {
            answers: true,
          },
        },
      },
    });

    if (!questionGroup) {
      return {
        success: false,
        message: "Question group not found.",
      };
    }

    const hasAttempts = questionGroup.questions.some(
      (question) => question.answers.length > 0,
    );

    if (hasAttempts) {
      return {
        success: false,
        message:
          "This question group cannot be deleted because it has already been used in an attempt.",
      };
    }

    await prisma.questionGroup.delete({
      where: {
        id: groupId,
      },
    });

    revalidatePath(`/admin/passages/${questionGroup.passageId}`);

    return {
      success: true,
      message: "Question group deleted successfully.",
    };
  } catch (error) {
    console.error("Failed to delete question group:", error);

    return {
      success: false,
      message: "Failed to delete question group. Please try again.",
    };
  }
}
