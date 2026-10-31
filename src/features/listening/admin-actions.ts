"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { LISTENING_MODULE } from "@/lib/examModules";
import {
  LISTENING_FORM_TYPE,
  LISTENING_MATCHING_TYPE,
  LISTENING_MC_TYPE,
  LISTENING_MS_TYPE,
  LISTENING_NOTE_TYPE,
  ListeningSectionInputSchema,
  validateListeningFormGroup,
  validateListeningMatchingGroup,
  validateListeningMcGroup,
  validateListeningMsGroup,
  validateListeningNoteGroup,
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

function parseMsGroupForm(formData: FormData) {
  const questionsRaw = formData.get("questions")?.toString();
  let questions: unknown;

  try {
    questions = questionsRaw ? JSON.parse(questionsRaw) : [];
  } catch {
    throw new ListeningAdminError("Invalid questions data.");
  }

  const result = validateListeningMsGroup({
    instructions: formData.get("instructions")?.toString() ?? "",
    sortOrder: Number(formData.get("sortOrder")),
    questions,
  });

  if (result.data === null) {
    throw new ListeningAdminError(result.error);
  }

  return result.data;
}

function toMsQuestionCreate(
  question: ReturnType<typeof parseMsGroupForm>["questions"][number],
  index: number,
) {
  return {
    questionText: question.questionText,
    explanation: question.explanation || null,
    sortOrder: index + 1,
    // Same storage as multiple choice: the key is Option.isCorrect, and
    // several options are marked correct.
    options: {
      create: question.options.map((option, optionIndex) => ({
        label: option.label,
        optionText: option.text,
        isCorrect: question.correctAnswers.includes(option.label),
        sortOrder: optionIndex + 1,
      })),
    },
  };
}

function parseNoteGroupForm(formData: FormData) {
  let sections: unknown;
  let answers: unknown;

  try {
    sections = JSON.parse(formData.get("sections")?.toString() || "[]");
    answers = JSON.parse(formData.get("answers")?.toString() || "[]");
  } catch {
    throw new ListeningAdminError("Invalid note data.");
  }

  const result = validateListeningNoteGroup({
    instructions: formData.get("instructions")?.toString() ?? "",
    title: formData.get("title")?.toString() ?? "",
    wordLimit: formData.get("wordLimit")?.toString() ?? "",
    sortOrder: Number(formData.get("sortOrder")),
    sections,
    answers,
  });

  if (result.data === null) {
    throw new ListeningAdminError(result.error);
  }

  return result.data;
}

function toNoteQuestionCreate(
  blank: ReturnType<typeof parseNoteGroupForm>["blanks"][number],
  index: number,
) {
  return {
    // The bullet the blank sits in, so lists and reviews have context.
    questionText: blank.line,
    explanation: blank.explanation || null,
    sortOrder: index + 1,
    questionData: {
      blankId: blank.blankId,
      correctAnswer: blank.correctAnswer,
      alternativeAnswers: blank.alternativeAnswers,
    },
  };
}

function parseFormGroupForm(formData: FormData) {
  const fieldsRaw = formData.get("fields")?.toString();
  let fields: unknown;

  try {
    fields = fieldsRaw ? JSON.parse(fieldsRaw) : [];
  } catch {
    throw new ListeningAdminError("Invalid form fields data.");
  }

  const result = validateListeningFormGroup({
    instructions: formData.get("instructions")?.toString() ?? "",
    formTitle: formData.get("formTitle")?.toString() ?? "",
    wordLimit: formData.get("wordLimit")?.toString() ?? "",
    sortOrder: Number(formData.get("sortOrder")),
    fields,
  });

  if (result.data === null) {
    throw new ListeningAdminError(result.error);
  }

  return result.data;
}

function toFormQuestionCreate(
  field: ReturnType<typeof parseFormGroupForm>["fields"][number],
  index: number,
) {
  return {
    questionText: field.fieldLabel,
    explanation: field.explanation || null,
    sortOrder: index + 1,
    // The key lives only here; a form question has no Option rows.
    questionData: {
      correctAnswer: field.correctAnswer,
      alternativeAnswers: field.alternativeAnswers,
    },
  };
}

function parseMatchingGroupForm(formData: FormData) {
  let options: unknown;
  let items: unknown;

  try {
    options = JSON.parse(formData.get("options")?.toString() || "[]");
    items = JSON.parse(formData.get("items")?.toString() || "[]");
  } catch {
    throw new ListeningAdminError("Invalid matching data.");
  }

  const result = validateListeningMatchingGroup({
    instructions: formData.get("instructions")?.toString() ?? "",
    optionsTitle: formData.get("optionsTitle")?.toString() ?? "",
    allowReuse: formData.get("allowReuse") === "on",
    sortOrder: Number(formData.get("sortOrder")),
    options,
    items,
  });

  if (result.data === null) {
    throw new ListeningAdminError(result.error);
  }

  return result.data;
}

function toMatchingQuestionCreate(
  item: ReturnType<typeof parseMatchingGroupForm>["items"][number],
  index: number,
) {
  return {
    questionText: item.text,
    explanation: item.explanation || null,
    sortOrder: index + 1,
    // The key lives only here; the shared options are on the group.
    questionData: { correctAnswer: item.correctAnswer },
  };
}

function toMatchingGroupData(
  input: ReturnType<typeof parseMatchingGroupForm>,
) {
  return {
    optionsTitle: input.optionsTitle,
    allowReuse: input.allowReuse,
    options: input.options,
  };
}

type QuestionCreate =
  | ReturnType<typeof toQuestionCreate>
  | ReturnType<typeof toMatchingQuestionCreate>
  | ReturnType<typeof toMsQuestionCreate>
  | ReturnType<typeof toFormQuestionCreate>
  | ReturnType<typeof toNoteQuestionCreate>;

type GroupWrite = {
  type: string;
  instructions: string;
  sortOrder: number;
  // Group-level data, such as the form title. Omitted for multiple choice.
  questionData?:
    | { formTitle: string; wordLimit: string }
    | ReturnType<typeof toMatchingGroupData>
    | {
        title: string;
        wordLimit: string;
        sections: { heading: string; bullets: string[] }[];
      };
  questions: QuestionCreate[];
};

async function createGroup(sectionId: number, input: GroupWrite) {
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
        type: input.type,
        instructions: input.instructions,
        sortOrder: input.sortOrder,
        questionData: input.questionData,
        questions: { create: input.questions },
      },
    });
  });

  revalidatePath(`/admin/listening/${sectionId}`);
}

// Replaces the questions of an unused group of the given type.
async function updateGroup(groupId: number, input: GroupWrite) {
  const sectionId = await prisma.$transaction(async (tx) => {
    const group = await tx.questionGroup.findUnique({
      where: { id: groupId },
      include: { questions: { include: { answers: { take: 1 } } } },
    });

    // The type check keeps one editor from rewriting the other's groups.
    if (
      !group ||
      group.listeningSectionId === null ||
      group.type !== input.type
    ) {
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
        ...(input.questionData ? { questionData: input.questionData } : {}),
      },
    });

    await tx.question.deleteMany({ where: { questionGroupId: groupId } });

    for (const question of input.questions) {
      await tx.question.create({
        data: { questionGroupId: groupId, ...question },
      });
    }

    return group.listeningSectionId;
  });

  revalidatePath(`/admin/listening/${sectionId}`);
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

    await createGroup(sectionId, {
      type: LISTENING_MC_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questions: input.questions.map(toQuestionCreate),
    });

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

    await updateGroup(groupId, {
      type: LISTENING_MC_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questions: input.questions.map(toQuestionCreate),
    });

    return { success: true, message: "Question group updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update question group. Please try again.");
  }
}

export async function createListeningMsGroup(
  sectionId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseMsGroupForm(formData);

    await createGroup(sectionId, {
      type: LISTENING_MS_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questions: input.questions.map(toMsQuestionCreate),
    });

    return { success: true, message: "Question group created successfully." };
  } catch (error) {
    return failure(error, "Failed to create question group. Please try again.");
  }
}

export async function updateListeningMsGroup(
  groupId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseMsGroupForm(formData);

    await updateGroup(groupId, {
      type: LISTENING_MS_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questions: input.questions.map(toMsQuestionCreate),
    });

    return { success: true, message: "Question group updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update question group. Please try again.");
  }
}

export async function createListeningNoteGroup(
  sectionId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseNoteGroupForm(formData);

    await createGroup(sectionId, {
      type: LISTENING_NOTE_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questionData: {
        title: input.title,
        wordLimit: input.wordLimit,
        sections: input.sections,
      },
      questions: input.blanks.map(toNoteQuestionCreate),
    });

    return { success: true, message: "Note completion group created successfully." };
  } catch (error) {
    return failure(error, "Failed to create note completion group. Please try again.");
  }
}

export async function updateListeningNoteGroup(
  groupId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseNoteGroupForm(formData);

    await updateGroup(groupId, {
      type: LISTENING_NOTE_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questionData: {
        title: input.title,
        wordLimit: input.wordLimit,
        sections: input.sections,
      },
      questions: input.blanks.map(toNoteQuestionCreate),
    });

    return { success: true, message: "Note completion group updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update note completion group. Please try again.");
  }
}

export async function createListeningFormGroup(
  sectionId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseFormGroupForm(formData);

    await createGroup(sectionId, {
      type: LISTENING_FORM_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questionData: { formTitle: input.formTitle, wordLimit: input.wordLimit },
      questions: input.fields.map(toFormQuestionCreate),
    });

    return { success: true, message: "Form completion group created successfully." };
  } catch (error) {
    return failure(error, "Failed to create form completion group. Please try again.");
  }
}

export async function updateListeningFormGroup(
  groupId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseFormGroupForm(formData);

    await updateGroup(groupId, {
      type: LISTENING_FORM_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questionData: { formTitle: input.formTitle, wordLimit: input.wordLimit },
      questions: input.fields.map(toFormQuestionCreate),
    });

    return { success: true, message: "Form completion group updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update form completion group. Please try again.");
  }
}

export async function createListeningMatchingGroup(
  sectionId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseMatchingGroupForm(formData);

    await createGroup(sectionId, {
      type: LISTENING_MATCHING_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questionData: toMatchingGroupData(input),
      questions: input.items.map(toMatchingQuestionCreate),
    });

    return { success: true, message: "Matching group created successfully." };
  } catch (error) {
    return failure(error, "Failed to create matching group. Please try again.");
  }
}

export async function updateListeningMatchingGroup(
  groupId: number,
  _previousState: ListeningActionState,
  formData: FormData,
): Promise<ListeningActionState> {
  try {
    const input = parseMatchingGroupForm(formData);

    await updateGroup(groupId, {
      type: LISTENING_MATCHING_TYPE,
      instructions: input.instructions,
      sortOrder: input.sortOrder,
      questionData: toMatchingGroupData(input),
      questions: input.items.map(toMatchingQuestionCreate),
    });

    return { success: true, message: "Matching group updated successfully." };
  } catch (error) {
    return failure(error, "Failed to update matching group. Please try again.");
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
