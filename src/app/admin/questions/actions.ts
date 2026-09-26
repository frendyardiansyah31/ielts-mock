"use server";

import "dotenv/config";
import { revalidatePath } from "next/cache";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export type QuestionActionState = {
  success: boolean;
  message: string;
};

type QuestionOptionInput = {
  label: string;
  optionText: string;
  isCorrect: boolean;
  sortOrder: number;
};

export async function createQuestion(
  _previousState: QuestionActionState,
  formData: FormData,
): Promise<QuestionActionState> {
  const passageId = Number(formData.get("passageId"));
  const questionText = formData.get("questionText")?.toString().trim();
  const explanation = formData.get("explanation")?.toString().trim();
  const sortOrder = Number(formData.get("sortOrder"));

  const options: QuestionOptionInput[] = ["A", "B", "C", "D"].map(
    (label, index) => ({
      label,
      optionText: formData.get(`option_${label}`)?.toString().trim() ?? "",
      isCorrect: formData.get("correctAnswer")?.toString() === label,
      sortOrder: index + 1,
    }),
  );

  if (!passageId) {
    return {
      success: false,
      message: "Please select a passage.",
    };
  }

  if (!questionText) {
    return {
      success: false,
      message: "Question text is required.",
    };
  }

  if (!sortOrder || sortOrder < 1) {
    return {
      success: false,
      message: "Question order must be at least 1.",
    };
  }

  if (options.some((option) => !option.optionText)) {
    return {
      success: false,
      message: "All four options are required.",
    };
  }

  if (!options.some((option) => option.isCorrect)) {
    return {
      success: false,
      message: "Please select the correct answer.",
    };
  }

  try {
    const questionGroup = await prisma.questionGroup.create({
      data: {
        passageId,
        type: "multiple_choice",
        instructions: "Choose the correct letter, A, B, C, or D.",
        sortOrder,
      },
    });

    await prisma.question.create({
      data: {
        questionGroupId: questionGroup.id,
        questionText,
        explanation: explanation || null,
        sortOrder,
        options: {
          create: options,
        },
      },
    });

    revalidatePath("/admin/questions");

    return {
      success: true,
      message: "Question created successfully.",
    };
  } catch (error) {
    console.error("Failed to create question:", error);

    return {
      success: false,
      message: "Failed to create question. Please try again.",
    };
  }
}
