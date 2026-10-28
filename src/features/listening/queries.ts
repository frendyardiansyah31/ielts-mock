import { prisma } from "@/lib/prisma";
import { LISTENING_MODULE } from "@/lib/examModules";
import { readAcceptedAnswers } from "./grading";
import { LISTENING_FORM_TYPE, readFormGroupData } from "./schemas";

// What the candidate's browser receives. Options carry label and text only:
// no isCorrect, no questionData, no explanation.
export type ListeningExamQuestion = {
  id: number;
  number: number;
  text: string;
  options: { label: string; text: string }[];
};

export type ListeningExamGroup = {
  id: number;
  instructions: string;
  // Set for form completion groups; each question's text is the field label.
  form: { title: string; wordLimit: string } | null;
  questions: ListeningExamQuestion[];
};

export type ListeningExamSection = {
  id: number;
  title: string;
  audioUrl: string;
  groups: ListeningExamGroup[];
};

export type ListeningExam = {
  attemptId: number;
  testName: string;
  expiresAt: string;
  sections: ListeningExamSection[];
};

// Returns null when the attempt is missing, belongs to another test,
// is not a Listening test, or is already submitted.
export async function getListeningExam(
  testId: number,
  attemptId: number,
): Promise<ListeningExam | null> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      testId: true,
      expiresAt: true,
      submittedAt: true,
      test: {
        select: {
          name: true,
          module: true,
          listeningSections: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              title: true,
              audioUrl: true,
              questionGroups: {
                orderBy: { sortOrder: "asc" },
                select: {
                  id: true,
                  type: true,
                  instructions: true,
                  // Group data holds the form title and word limit only; the
                  // answer keys are on Question.questionData, which is not selected.
                  questionData: true,
                  questions: {
                    orderBy: { sortOrder: "asc" },
                    select: {
                      id: true,
                      questionText: true,
                      options: {
                        orderBy: { sortOrder: "asc" },
                        select: { label: true, optionText: true },
                      },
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

  if (
    !attempt ||
    attempt.testId !== testId ||
    attempt.test.module !== LISTENING_MODULE ||
    attempt.submittedAt
  ) {
    return null;
  }

  let number = 0;

  return {
    attemptId: attempt.id,
    testName: attempt.test.name,
    expiresAt: attempt.expiresAt.toISOString(),
    sections: attempt.test.listeningSections.map((section) => ({
      id: section.id,
      title: section.title,
      audioUrl: section.audioUrl,
      groups: section.questionGroups.map((group) => {
        const form =
          group.type === LISTENING_FORM_TYPE
            ? readFormGroupData(group.questionData)
            : null;

        return {
          id: group.id,
          instructions: group.instructions,
          form: form && { title: form.formTitle, wordLimit: form.wordLimit },
          questions: group.questions.map((question) => ({
            id: question.id,
            number: ++number,
            text: question.questionText,
            options: question.options.map((option) => ({
              label: option.label,
              text: option.optionText,
            })),
          })),
        };
      }),
    })),
  };
}

export type ListeningReviewQuestion = {
  id: number;
  number: number;
  text: string;
  sectionTitle: string;
  options: { label: string; text: string; isCorrect: boolean }[];
  // Form completion fields: the main answer first, then alternatives.
  // Empty for multiple choice.
  acceptedAnswers: string[];
  answer: string | null;
  isCorrect: boolean;
  explanation: string | null;
};

export type ListeningResult = {
  testName: string;
  bookName: string;
  score: number;
  totalQuestions: number;
  bandScore: number | null;
  questions: ListeningReviewQuestion[];
};

// Answer keys are only loaded for a submitted attempt.
export async function getListeningResult(
  testId: number,
  attemptId: number,
): Promise<ListeningResult | null> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      test: {
        include: {
          book: true,
          listeningSections: {
            orderBy: { sortOrder: "asc" },
            include: {
              questionGroups: {
                orderBy: { sortOrder: "asc" },
                include: {
                  questions: {
                    orderBy: { sortOrder: "asc" },
                    include: { options: { orderBy: { sortOrder: "asc" } } },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    !attempt ||
    attempt.testId !== testId ||
    attempt.test.module !== LISTENING_MODULE ||
    !attempt.submittedAt
  ) {
    return null;
  }

  const answerByQuestionId = new Map(
    attempt.answers.map((answer) => [answer.questionId, answer]),
  );

  let number = 0;
  const questions: ListeningReviewQuestion[] = [];

  for (const section of attempt.test.listeningSections) {
    for (const group of section.questionGroups) {
      for (const question of group.questions) {
        const saved = answerByQuestionId.get(question.id);

        questions.push({
          id: question.id,
          number: ++number,
          text: question.questionText,
          sectionTitle: section.title,
          options: question.options.map((option) => ({
            label: option.label,
            text: option.optionText,
            isCorrect: option.isCorrect,
          })),
          acceptedAnswers:
            group.type === LISTENING_FORM_TYPE
              ? readAcceptedAnswers(question.questionData)
              : [],
          answer: typeof saved?.answer === "string" ? saved.answer : null,
          isCorrect: saved?.isCorrect === true,
          explanation: question.explanation,
        });
      }
    }
  }

  return {
    testName: attempt.test.name,
    bookName: attempt.test.book.name,
    score: attempt.score ?? 0,
    totalQuestions: attempt.totalQuestions ?? questions.length,
    bandScore: attempt.bandScore,
    questions,
  };
}
