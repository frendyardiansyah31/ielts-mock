"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { LISTENING_MODULE } from "@/lib/examModules";
import {
  LISTENING_MC_TYPE,
  ListeningSectionInputSchema,
  validateListeningMcGroup,
} from "./schemas";

export type ListeningActionState = {
  success: boolean;
  message: string;
};

// Thrown for problems the admin can fix; the message is shown as-is.
class ListeningAdminError extends Error {}

function failure(error: unknown, fallback: string): ListeningActionState {
  if (error instanceof ListeningAdminError) {
    return { success: false, message: error.message };
  }

  console.error(fallback, error);

  return { success: false, message: fallback };
}

function parseSectionForm(formData: FormData) {
  const durationRaw = formData.get("audioDurationSeconds")?.toString().trim();

  const result = ListeningSectionInputSchema.safeParse({
    title: formData.get("title")?.toString() ?? "",
    audioUrl: formData.get("audioUrl")?.toString() ?? "",
    audioDurationSeconds: durationRaw ? Number(durationRaw) : null,
    sortOrder: Number(formData.get("sortOrder")),
  });

  if (!result.success) {
    throw new ListeningAdminError(result.error.issues[0].message);
  }

  return result.data;
}

function parseGroupForm(formData: FormData) {
  const questionsRaw = formData.get("questions")?.toString();
  let questions: unknown;

  try {
    questions = questionsRaw ? JSON.parse(questionsRaw) : [];
  } catch {
    throw new ListeningAdminError("Invalid questions data.");
  }

  const result = validateListeningMcGroup({
    instructions: formData.get("instructions")?.toString() ?? "",
    sortOrder: Number(formData.get("sortOrder")),
    questions,
  });

  if (result.data === null) {
    throw new ListeningAdminError(result.error);
  }

  return result.data;
}

function toQuestionCreate(
  question: NonNullable<ReturnType<typeof parseGroupForm>>["questions"][number],
  index: number,
) {
  return {
    questionText: question.questionText,
    explanation: question.explanation || null,
    sortOrder: index + 1,
    // The key lives only in Option.isCorrect; questionData stays empty.
    options: {
      create: question.options.map((option, optionIndex) => ({
        label: option.label,
        optionText: option.text,
        isCorrect: option.label === question.correctAnswer,
        sortOrder: optionIndex + 1,
      })),
    },
  };
}

export async function createListeningSection(
  testId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseSectionForm(formData);
    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: { module: true },
    });

    if (!test || test.module !== LISTENING_MODULE) {
      throw new ListeningAdminError("Test not found or not a Listening test.");
    }

    await prisma.listeningSection.create({ data: { testId, ...input } });
    revalidatePath(`/admin/tests/${testId}`);

    return { success: true, message: "Section created successfully." };
  } catch (error) {
    return failure(error, "Failed to create section. Please try again.");
  }
}

export async function updateListeningSection(
  sectionId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseSectionForm(formData);
    const section = await prisma.listeningSection.update({
      where: { id: sectionId },
      data: input,
    });

    revalidatePath(`/admin/listening/${sectionId}`);
    revalidatePath(`/admin/tests/${section.testId}`);

    return { success: true, message: "Section updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update section. Please try again.");
  }
}

export async function deleteListeningSection(
  sectionId: number,
): Promise<ListeningActionState> {
  try {
    const used = await prisma.attemptAnswer.count({
      where: { question: { questionGroup: { listeningSectionId: sectionId } } },
    });

    if (used > 0) {
      throw new ListeningAdminError(
        "This section cannot be deleted because it has already been used in an attempt.",
      );
    }

    const section = await prisma.listeningSection.delete({
      where: { id: sectionId },
    });

    revalidatePath(`/admin/tests/${section.testId}`);

    return { success: true, message: "Section deleted successfully." };
  } catch (error) {
    return failure(error, "Failed to delete section. Please try again.");
  }
}

export async function createListeningMcGroup(
  sectionId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseGroupForm(formData);

    await prisma.$transaction(async (tx) => {
      const section = await tx.listeningSection.findUnique({
        where: { id: sectionId },
        select: { id: true },
      });

      if (!section) {
        throw new ListeningAdminError("Section not found.");
      }

      await tx.questionGroup.create({
        data: {
          listeningSectionId: sectionId,
          type: LISTENING_MC_TYPE,
          instructions: input.instructions,
          sortOrder: input.sortOrder,
          questions: { create: input.questions.map(toQuestionCreate) },
        },
      });
    });

    revalidatePath(`/admin/listening/${sectionId}`);

    return { success: true, message: "Question group created successfully." };
  } catch (error) {
    return failure(error, "Failed to create question group. Please try again.");
  }
}

export async function updateListeningMcGroup(
  groupId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseGroupForm(formData);

    const sectionId = await prisma.$transaction(async (tx) => {
      const group = await tx.questionGroup.findUnique({
        where: { id: groupId },
        include: { questions: { include: { answers: { take: 1 } } } },
      });

      if (!group || group.listeningSectionId === null) {
        throw new ListeningAdminError("Question group not found.");
      }

      if (group.questions.some((question) => question.answers.length > 0)) {
        throw new ListeningAdminError(
          "This question group cannot be edited because it has already been used in an attempt.",
        );
      }

      await tx.questionGroup.update({
        where: { id: groupId },
        data: {
          instructions: input.instructions,
          sortOrder: input.sortOrder,
        },
      });

      await tx.question.deleteMany({ where: { questionGroupId: groupId } });

      for (const [index, question] of input.questions.entries()) {
        await tx.question.create({
          data: { questionGroupId: groupId, ...toQuestionCreate(question, index) },
        });
      }

      return group.listeningSectionId;
    });

    revalidatePath(`/admin/listening/${sectionId}`);

    return { success: true, message: "Question group updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update question group. Please try again.");
  }
}

export async function deleteListeningGroup(
  groupId: number,
): Promise<ListeningActionState> {
  try {
    const group = await prisma.questionGroup.findUnique({
      where: { id: groupId },
      select: { listeningSectionId: true },
    });

    if (!group || group.listeningSectionId === null) {
      throw new ListeningAdminError("Question group not found.");
    }

    const used = await prisma.attemptAnswer.count({
      where: { question: { questionGroupId: groupId } },
    });

    if (used > 0) {
      throw new ListeningAdminError(
        "This question group cannot be deleted because it has already been used in an attempt.",
      );
    }

    await prisma.questionGroup.delete({ where: { id: groupId } });
    revalidatePath(`/admin/listening/${group.listeningSectionId}`);

    return { success: true, message: "Question group deleted successfully." };
  } catch (error) {
    return failure(error, "Failed to delete question group. Please try again.");
  }
}
