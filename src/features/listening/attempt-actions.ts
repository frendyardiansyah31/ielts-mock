"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SubmittedAnswersSchema } from "@/lib/schemas/attempt";
import { gradeListeningAnswers, readAcceptedAnswers } from "./grading";
import {
  LISTENING_MATCHING_TYPE,
  LISTENING_MS_TYPE,
  isTypedGroupType,
  readMatchingCorrectAnswer,
  readMatchingGroupData,
} from "./schemas";
import { calculateListeningBandScore } from "./scoring";
import { LISTENING_MODULE } from "@/lib/examModules";

// Same grace window as Reading: covers latency of the auto-submit at zero.
const SUBMIT_GRACE_MS = 15 * 1000;

export async function submitListeningAttempt(
  attemptId: number,
  formData: FormData,
) {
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

  const parsedAnswers = SubmittedAnswersSchema.safeParse(rawAnswers);

  if (!parsedAnswers.success) {
    throw new Error(
      parsedAnswers.error.issues[0]?.message === "Duplicate question answer."
        ? "Duplicate question answer."
        : "Invalid answer data.",
    );
  }

  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
        include: {
          listeningSections: {
            include: {
              questionGroups: {
                include: { questions: { include: { options: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!attempt || attempt.test.module !== LISTENING_MODULE) {
    throw new Error("Attempt not found.");
  }

  if (attempt.submittedAt) {
    throw new Error("This attempt has already been submitted.");
  }

  const now = new Date();

  if (now.getTime() > attempt.expiresAt.getTime() + SUBMIT_GRACE_MS) {
    throw new Error("This attempt has expired.");
  }

  // Only questions of this attempt's own test can be answered.
  const questions = attempt.test.listeningSections.flatMap((section) =>
    section.questionGroups.flatMap((group) => {
      const matching =
        group.type === LISTENING_MATCHING_TYPE
          ? readMatchingGroupData(group.questionData)
          : null;

      return group.questions.map((question) => ({
        id: question.id,
        // Matching items share the group's options; the key is the item's
        // own correctAnswer, never sent to the client.
        options: matching
          ? matching.options.map((option) => ({
              label: option.label,
              isCorrect:
                option.label === readMatchingCorrectAnswer(question.questionData),
            }))
          : question.options,
        noReuseGroupId: matching && !matching.allowReuse ? group.id : undefined,
        multiple: group.type === LISTENING_MS_TYPE,
        // Typed answers are graded from the stored key, never from the client.
        acceptedAnswers:
          isTypedGroupType(group.type)
            ? readAcceptedAnswers(question.questionData)
            : undefined,
      }));
    }),
  );

  const { graded, correctCount, totalQuestions } = gradeListeningAnswers(
    questions,
    parsedAnswers.data,
  );

  await prisma.$transaction(async (tx) => {
    // Re-check inside the transaction so a double submit cannot grade twice.
    const claimed = await tx.attempt.updateMany({
      where: { id: attemptId, submittedAt: null },
      data: {
        submittedAt: now,
        score: correctCount,
        totalQuestions,
        bandScore: calculateListeningBandScore(correctCount, totalQuestions),
      },
    });

    if (claimed.count !== 1) {
      throw new Error("This attempt has already been submitted.");
    }

    for (const answer of graded) {
      await tx.attemptAnswer.upsert({
        where: {
          attemptId_questionId: { attemptId, questionId: answer.questionId },
        },
        update: { answer: answer.answer, isCorrect: answer.isCorrect },
        create: {
          attemptId,
          questionId: answer.questionId,
          answer: answer.answer,
          isCorrect: answer.isCorrect,
        },
      });
    }
  });

  redirect(`/test/${attempt.testId}/attempt/${attemptId}/result`);
}
