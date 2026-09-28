"use server";

import "dotenv/config";
import { redirect } from "next/navigation";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import { calculateReadingBandScore } from "@/lib/ielts";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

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
  const expiresAt = new Date(startedAt.getTime() + 30 * 1000);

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

  let answers: unknown;

  try {
    answers = JSON.parse(answersRaw);
  } catch {
    throw new Error("Invalid answers data.");
  }

  if (!Array.isArray(answers)) {
    throw new Error("Answers must be an array.");
  }

  const submittedQuestionIds = new Set<number>();

  for (const answer of answers) {
    if (
      typeof answer !== "object" ||
      answer === null ||
      typeof answer.questionId !== "number" ||
      typeof answer.answer !== "string"
    ) {
      throw new Error("Invalid answer data.");
    }

    if (submittedQuestionIds.has(answer.questionId)) {
      throw new Error("Duplicate question answer.");
    }

    submittedQuestionIds.add(answer.questionId);
  }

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

  if (attempt.submittedAt) {
    throw new Error("This attempt has already been submitted.");
  }

  const now = new Date();

  if (now > attempt.expiresAt) {
    throw new Error("This attempt has expired.");
  }

  const questions = attempt.test.passages.flatMap((passage) =>
    passage.questionGroups.flatMap((group) => group.questions),
  );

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

      if (question.questionGroup.type === "tfng") {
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
