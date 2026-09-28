"use server";

import "dotenv/config";
import { revalidatePath } from "next/cache";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";

type MultipleChoiceOptionInput = {
  id: string;
  label: string;
  text: string;
};

type QuestionInput = {
  id: string;
  questionText: string;
  questionData: {
    options?: MultipleChoiceOptionInput[];
    correctAnswer: string;
  };
};

function validateQuestions(
  value: unknown,
  type: string,
): value is QuestionInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    return false;
  }

  return value.every((question) => {
    if (typeof question !== "object" || question === null) {
      return false;
    }

    const item = question as Record<string, unknown>;

    if (typeof item.id !== "string" || typeof item.questionText !== "string") {
      return false;
    }

    const questionData = item.questionData;

    if (typeof questionData !== "object" || questionData === null) {
      return false;
    }

    const data = questionData as Record<string, unknown>;

    if (typeof data.correctAnswer !== "string") {
      return false;
    }

    if (type === "tfng") {
      return ["TRUE", "FALSE", "NOT GIVEN"].includes(data.correctAnswer);
    }

    if (type === "multiple_choice") {
      if (!Array.isArray(data.options)) {
        return false;
      }

      return data.options.every((option) => {
        if (typeof option !== "object" || option === null) {
          return false;
        }

        const item = option as Record<string, unknown>;

        return (
          typeof item.id === "string" &&
          typeof item.label === "string" &&
          typeof item.text === "string"
        );
      });
    }

    return false;
  });
}

function validateQuestionContent(
  questions: QuestionInput[],
  type: string,
): string | null {
  for (const [index, question] of questions.entries()) {
    if (!question.questionText.trim()) {
      return `Question ${index + 1} is required.`;
    }

    const correctAnswer = question.questionData.correctAnswer;

    if (type === "tfng") {
      if (!["TRUE", "FALSE", "NOT GIVEN"].includes(correctAnswer)) {
        return `Question ${index + 1} must have a valid correct answer.`;
      }

      continue;
    }

    if (type === "multiple_choice") {
      const options = question.questionData.options ?? [];

      if (options.length < 2) {
        return `Question ${index + 1} must have at least 2 options.`;
      }

      for (const option of options) {
        if (!option.text.trim()) {
          return `Question ${index + 1} has an empty option.`;
        }
      }

      const correctOption = options.find(
        (option) => option.label === correctAnswer,
      );

      if (!correctOption) {
        return `Question ${index + 1} must have a correct answer.`;
      }
    }
  }

  return null;
}

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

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

  let contentBlocks = null;

  if (contentBlocksRaw) {
    try {
      contentBlocks = JSON.parse(contentBlocksRaw);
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
        contentBlocks,
        sortOrder,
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

  let contentBlocks = null;

  if (contentBlocksRaw) {
    try {
      contentBlocks = JSON.parse(contentBlocksRaw);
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
        contentBlocks,
        sortOrder,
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

  if (type !== "multiple_choice" && type !== "tfng") {
    return {
      success: false,
      message: "Invalid question type.",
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

  let questions: unknown;

  try {
    questions = JSON.parse(questionsRaw);
  } catch {
    return {
      success: false,
      message: "Invalid questions data.",
    };
  }

  if (!validateQuestions(questions, type)) {
    return {
      success: false,
      message: "Invalid question data.",
    };
  }

  const contentError = validateQuestionContent(questions, type);

  if (contentError) {
    return {
      success: false,
      message: contentError,
    };
  }

  console.log("Received questions:", questions);

  try {
    await prisma.$transaction(async (tx) => {
      const questionGroup = await tx.questionGroup.create({
        data: {
          passageId,
          type,
          instructions,
          sortOrder,
        },
      });

      for (const [index, question] of questions.entries()) {
        await tx.question.create({
          data: {
            questionGroupId: questionGroup.id,
            questionText: question.questionText.trim(),
            sortOrder: index + 1,
            questionData: {
              correctAnswer: question.questionData.correctAnswer,
            },
            ...(type === "multiple_choice"
              ? {
                  options: {
                    create: (question.questionData.options ?? []).map(
                      (option, optionIndex) => ({
                        label: option.label,
                        optionText: option.text.trim(),
                        isCorrect:
                          option.label === question.questionData.correctAnswer,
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

  if (type !== "multiple_choice" && type !== "tfng") {
    return {
      success: false,
      message: "Invalid question type.",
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

  let questions: unknown;

  try {
    questions = JSON.parse(questionsRaw);
  } catch {
    return {
      success: false,
      message: "Invalid questions data.",
    };
  }

  if (!validateQuestions(questions, type)) {
    return {
      success: false,
      message: "Invalid question data.",
    };
  }

  const contentError = validateQuestionContent(questions, type);

  if (contentError) {
    return {
      success: false,
      message: contentError,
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
            questionData: {
              correctAnswer: question.questionData.correctAnswer,
            },
            ...(type === "multiple_choice"
              ? {
                  options: {
                    create: (question.questionData.options ?? []).map(
                      (option, optionIndex) => ({
                        label: option.label,
                        optionText: option.text.trim(),
                        isCorrect:
                          option.label === question.questionData.correctAnswer,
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
