"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calculateReadingBandScore } from "@/lib/ielts";
import {
  LISTENING_DURATION_MS,
  LISTENING_MODULE,
} from "@/lib/examModules";
import { SubmittedAnswersSchema } from "@/lib/schemas/attempt";
import {
  isTypedAnswerCorrect,
  MAX_TYPED_ANSWER_LENGTH,
  isTypedQuestionType,
  MATCHING_INFORMATION_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SUMMARY_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

// Late submits within this window are still accepted.
const SUBMIT_GRACE_MS = 15 * 1000;

export async function startAttempt(testId: number) {
  const test = await prisma.test.findUnique({
    where: {
      id: testId,
    },
  });

  if (!test) {
    throw new Error("Test not found.");
  }

  const startedAt = new Date();

  // IELTS Reading: 60 minutes
  const durationMs =
    test.module === LISTENING_MODULE ? LISTENING_DURATION_MS : 30 * 1000;
  const expiresAt = new Date(startedAt.getTime() + durationMs);

  const attempt = await prisma.attempt.create({
    data: {
      testId,
      startedAt,
      expiresAt,
    },
  });

  redirect(`/test/${testId}/attempt/${attempt.id}`);
}

export async function submitAttempt(attemptId: number, formData: FormData) {
  const answersRaw = formData.get("answers")?.toString();

  if (!answersRaw) {
    throw new Error("No answers were submitted.");
  }

  let rawAnswers: unknown;

  try {
    rawAnswers = JSON.parse(answersRaw);
  } catch {
    throw new Error("Invalid answers data.");
  }

  if (!Array.isArray(rawAnswers)) {
    throw new Error("Answers must be an array.");
  }

  const parsedAnswers = SubmittedAnswersSchema.safeParse(rawAnswers);

  if (!parsedAnswers.success) {
    console.error("Answer validation failed:", parsedAnswers.error.issues);

    throw new Error(
      parsedAnswers.error.issues[0]?.message === "Duplicate question answer."
        ? "Duplicate question answer."
        : "Invalid answer data.",
    );
  }

  const answers = parsedAnswers.data;

  const attempt = await prisma.attempt.findUnique({
    where: {
      id: attemptId,
    },
    include: {
      test: {
        include: {
          passages: {
            include: {
              questionGroups: {
                include: {
                  questions: {
                    include: {
                      options: true,
                      questionGroup: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!attempt) {
    throw new Error("Attempt not found.");
  }

  // Listening attempts are graded by submitListeningAttempt, never as an empty Reading test.
  if (attempt.test.module !== "reading") {
    throw new Error("This attempt cannot be submitted as a Reading test.");
  }

  if (attempt.submittedAt) {
    throw new Error("This attempt has already been submitted.");
  }

  const now = new Date();

  // Grace period covers network latency of the auto-submit at zero.
  if (now.getTime() > attempt.expiresAt.getTime() + SUBMIT_GRACE_MS) {
    throw new Error("This attempt has expired.");
  }

  const questions = attempt.test.passages.flatMap((passage) =>
    passage.questionGroups.flatMap((group) => group.questions),
  );

  // Validate Matching Headings reuse rules before saving answers.
  // Map each question to its parent passage for paragraph validation.
  const passageByQuestionId = new Map<
    number,
    (typeof attempt.test.passages)[number]
  >();

  for (const passage of attempt.test.passages) {
    for (const group of passage.questionGroups) {
      for (const question of group.questions) {
        passageByQuestionId.set(question.id, passage);
      }
    }
  }

  // Validate Matching Headings configuration and submitted answers.
  const matchingHeadingAnswersByGroup = new Map<number, Set<string>>();

  // First, validate paragraph references for every Matching Headings question.
  for (const question of questions) {
    if (question.questionGroup.type !== "matching_headings") {
      continue;
    }

    const questionData = question.questionData;
    const passage = passageByQuestionId.get(question.id);

    if (
      typeof questionData !== "object" ||
      questionData === null ||
      Array.isArray(questionData) ||
      !("passageBlockId" in questionData) ||
      typeof questionData.passageBlockId !== "string" ||
      !passage
    ) {
      throw new Error("Invalid Matching Headings paragraph reference.");
    }

    const blocks = passage.contentBlocks;

    const blockExists =
      Array.isArray(blocks) &&
      blocks.some(
        (block) =>
          typeof block === "object" &&
          block !== null &&
          !Array.isArray(block) &&
          "id" in block &&
          typeof block.id === "string" &&
          block.id === questionData.passageBlockId,
      );

    if (!blockExists) {
      throw new Error("Matching Headings references an invalid paragraph.");
    }
  }

  // Matching Information answers are paragraph ids of the question's passage.
  const matchingInfoAnswersByGroup = new Map<number, Set<string>>();

  for (const answer of answers) {
    const question = questions.find((item) => item.id === answer.questionId);

    if (
      !question ||
      question.questionGroup.type !== MATCHING_INFORMATION_TYPE ||
      answer.answer === ""
    ) {
      continue;
    }

    const blocks = passageByQuestionId.get(question.id)?.contentBlocks;

    const blockExists =
      Array.isArray(blocks) &&
      blocks.some(
        (block) =>
          typeof block === "object" &&
          block !== null &&
          !Array.isArray(block) &&
          "id" in block &&
          block.id === answer.answer,
      );

    if (!blockExists) {
      throw new Error("Invalid paragraph selected for this question.");
    }

    const groupData = question.questionGroup.questionData;
    const allowReuse =
      typeof groupData === "object" &&
      groupData !== null &&
      !Array.isArray(groupData) &&
      "allowReuse" in groupData &&
      typeof groupData.allowReuse === "boolean"
        ? groupData.allowReuse
        : true;

    if (allowReuse) {
      continue;
    }

    const used =
      matchingInfoAnswersByGroup.get(question.questionGroup.id) ??
      new Set<string>();

    if (used.has(answer.answer)) {
      throw new Error(
        "A paragraph cannot be used more than once in this question group.",
      );
    }

    used.add(answer.answer);
    matchingInfoAnswersByGroup.set(question.questionGroup.id, used);
  }

  // Then, validate submitted heading IDs and reuse rules.
  for (const answer of answers) {
    const question = questions.find((item) => item.id === answer.questionId);

    if (!question) {
      throw new Error("Invalid question.");
    }

    // Matching Headings and Summary Completion both pick from a list of
    // choices stored on the group.
    const choiceListKey =
      question.questionGroup.type === "matching_headings"
        ? "headings"
        : question.questionGroup.type === SUMMARY_COMPLETION_TYPE
          ? "wordBank"
          : null;

    if (!choiceListKey || answer.answer === "") {
      continue;
    }

    const groupData = question.questionGroup.questionData;

    if (
      typeof groupData !== "object" ||
      groupData === null ||
      Array.isArray(groupData)
    ) {
      throw new Error("Invalid question group configuration.");
    }

    const choiceList = (groupData as Record<string, unknown>)[choiceListKey];

    if (!Array.isArray(choiceList)) {
      throw new Error("Invalid question group configuration.");
    }

    const headingExists = choiceList.some(
      (heading) =>
        typeof heading === "object" &&
        heading !== null &&
        !Array.isArray(heading) &&
        "id" in heading &&
        typeof heading.id === "string" &&
        heading.id === answer.answer,
    );

    if (!headingExists) {
      throw new Error("Invalid choice selected for this question.");
    }

    const allowReuse =
      "allowReuse" in groupData && typeof groupData.allowReuse === "boolean"
        ? groupData.allowReuse
        : true;

    if (allowReuse) {
      continue;
    }

    const groupId = question.questionGroup.id;
    let usedHeadings = matchingHeadingAnswersByGroup.get(groupId);

    if (!usedHeadings) {
      usedHeadings = new Set<string>();
      matchingHeadingAnswersByGroup.set(groupId, usedHeadings);
    }

    if (usedHeadings.has(answer.answer)) {
      throw new Error(
        "A heading cannot be used more than once in this question group.",
      );
    }

    usedHeadings.add(answer.answer);
  }

  let correctCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const answer of answers) {
      if (
        typeof answer !== "object" ||
        answer === null ||
        typeof answer.questionId !== "number" ||
        typeof answer.answer !== "string"
      ) {
        continue;
      }

      const question = questions.find((item) => item.id === answer.questionId);

      if (!question) {
        throw new Error("Invalid question.");
      }

      let isCorrect = false;

      if (question.questionGroup.type === "multiple_choice") {
        const correctOption = question.options.find(
          (option) => option.isCorrect,
        );

        isCorrect = correctOption?.label === answer.answer;
      }

      if (
        question.questionGroup.type === "tfng" ||
        question.questionGroup.type === MATCHING_INFORMATION_TYPE
      ) {
        const questionData = question.questionData;

        if (
          typeof questionData === "object" &&
          questionData !== null &&
          !Array.isArray(questionData) &&
          "correctAnswer" in questionData &&
          typeof questionData.correctAnswer === "string"
        ) {
          isCorrect = questionData.correctAnswer === answer.answer;
        }
      }

      if (
        question.questionGroup.type === "matching_headings" ||
        question.questionGroup.type === SUMMARY_COMPLETION_TYPE
      ) {
        const questionData = question.questionData;

        if (
          typeof questionData === "object" &&
          questionData !== null &&
          !Array.isArray(questionData) &&
          "correctAnswer" in questionData &&
          typeof questionData.correctAnswer === "string"
        ) {
          isCorrect = questionData.correctAnswer === answer.answer;
        }
      }

      if (
        question.questionGroup.type === SUMMARY_COMPLETION_TEXT_TYPE ||
        isTypedQuestionType(question.questionGroup.type)
      ) {
        if (answer.answer.length > MAX_TYPED_ANSWER_LENGTH) {
          throw new Error("Answer is too long.");
        }

        isCorrect = isTypedAnswerCorrect(answer.answer, question.questionData);
      }

      if (isCorrect) {
        correctCount++;
      }

      await tx.attemptAnswer.upsert({
        where: {
          attemptId_questionId: {
            attemptId,
            questionId: question.id,
          },
        },
        update: {
          answer: answer.answer,
          isCorrect,
        },
        create: {
          attemptId,
          questionId: question.id,
          answer: answer.answer,
          isCorrect,
        },
      });
    }

    const bandScore = calculateReadingBandScore(correctCount, questions.length);

    await tx.attempt.update({
      where: {
        id: attemptId,
      },
      data: {
        submittedAt: now,
        score: correctCount,
        totalQuestions: questions.length,
        bandScore,
      },
    });
  });
  redirect(`/test/${attempt.testId}/attempt/${attemptId}/result`);
}
