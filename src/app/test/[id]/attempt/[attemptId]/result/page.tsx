import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ListeningResultView from "@/features/listening/components/ListeningResultView";
import { getListeningResult } from "@/features/listening/queries";
import {
  getAcceptedAnswers,
  isTypedQuestionType,
  MATCHING_INFORMATION_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SUMMARY_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

type ResultPageProps = {
  params: Promise<{
    id: string;
    attemptId: string;
  }>;
};

export default async function ResultPage({ params }: ResultPageProps) {
  const { id, attemptId } = await params;

  const testId = Number(id);
  const attemptIdNumber = Number(attemptId);

  if (Number.isNaN(testId) || Number.isNaN(attemptIdNumber)) {
    notFound();
  }

  const attemptModule = await prisma.attempt.findUnique({
    where: { id: attemptIdNumber },
    select: { test: { select: { module: true } } },
  });

  if (attemptModule?.test.module === "listening") {
    const result = await getListeningResult(testId, attemptIdNumber);

    if (!result) {
      notFound();
    }

    return <ListeningResultView result={result} />;
  }

  const attempt = await prisma.attempt.findUnique({
    where: {
      id: attemptIdNumber,
    },
    include: {
      test: {
        include: {
          book: true,
          passages: {
            orderBy: {
              sortOrder: "asc",
            },
            include: {
              questionGroups: {
                orderBy: {
                  sortOrder: "asc",
                },
                include: {
                  questions: {
                    orderBy: {
                      sortOrder: "asc",
                    },
                    include: {
                      options: {
                        orderBy: {
                          sortOrder: "asc",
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
      answers: true,
    },
  });

  if (!attempt || attempt.testId !== testId) {
    notFound();
  }

  if (!attempt.submittedAt) {
    notFound();
  }

  const questions = attempt.test.passages.flatMap((passage) =>
    passage.questionGroups.flatMap((group) =>
      group.questions.map((question) => ({
        ...question,
        groupType: group.type,
        groupQuestionData: group.questionData,
      })),
    ),
  );

  const answerMap = new Map(
    attempt.answers.map((answer) => [answer.questionId, answer]),
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <p className="text-sm text-gray-500">{attempt.test.book.name}</p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          {attempt.test.name}
        </h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Score</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {attempt.score ?? 0}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Total Questions</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {attempt.totalQuestions ?? 0}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Band Score</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {attempt.bandScore ?? "-"}
            </p>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-200 pt-8">
          <h2 className="text-lg font-semibold text-gray-900">
            Review Answers
          </h2>

          <div className="mt-6 space-y-6">
            {questions.map((question, index) => {
              const questionNumber = index + 1;

              const attemptAnswer = answerMap.get(question.id);

              const isCorrect = attemptAnswer?.isCorrect === true;

              let yourAnswer = "Not answered";
              let correctAnswer = "-";

              if (question.groupType === "multiple_choice") {
                const selectedOption = question.options.find(
                  (option) => option.label === attemptAnswer?.answer,
                );

                const correctOption = question.options.find(
                  (option) => option.isCorrect,
                );

                yourAnswer = selectedOption
                  ? `${selectedOption.label}. ${selectedOption.optionText}`
                  : "Not answered";

                correctAnswer = correctOption
                  ? `${correctOption.label}. ${correctOption.optionText}`
                  : "-";
              }

              if (
                question.groupType === "tfng" ||
                question.groupType === MATCHING_INFORMATION_TYPE
              ) {
                const questionData = question.questionData;

                const correctTFNG =
                  typeof questionData === "object" &&
                  questionData !== null &&
                  !Array.isArray(questionData) &&
                  "correctAnswer" in questionData &&
                  typeof questionData.correctAnswer === "string"
                    ? questionData.correctAnswer
                    : null;

                yourAnswer =
                  typeof attemptAnswer?.answer === "string"
                    ? attemptAnswer.answer
                    : "Not answered";
                correctAnswer = correctTFNG ?? "-";
              }

              if (
                question.groupType === "matching_headings" ||
                question.groupType === SUMMARY_COMPLETION_TYPE
              ) {
                const choiceListKey =
                  question.groupType === "matching_headings"
                    ? "headings"
                    : "wordBank";

                const questionData = question.questionData;

                const correctHeadingId =
                  typeof questionData === "object" &&
                  questionData !== null &&
                  !Array.isArray(questionData) &&
                  "correctAnswer" in questionData &&
                  typeof questionData.correctAnswer === "string"
                    ? questionData.correctAnswer
                    : null;

                const groupQuestionData = question.groupQuestionData;

                const headings =
                  typeof groupQuestionData === "object" &&
                  groupQuestionData !== null &&
                  !Array.isArray(groupQuestionData) &&
                  choiceListKey in groupQuestionData &&
                  Array.isArray(groupQuestionData[choiceListKey])
                    ? groupQuestionData[choiceListKey].filter(
                        (
                          heading,
                        ): heading is {
                          id: string;
                          label: string;
                          text: string;
                        } =>
                          typeof heading === "object" &&
                          heading !== null &&
                          "id" in heading &&
                          typeof heading.id === "string" &&
                          "label" in heading &&
                          typeof heading.label === "string" &&
                          "text" in heading &&
                          typeof heading.text === "string",
                      )
                    : [];

                const selectedHeading = headings.find(
                  (heading) => heading.id === attemptAnswer?.answer,
                );

                const correctHeading = headings.find(
                  (heading) => heading.id === correctHeadingId,
                );

                yourAnswer = selectedHeading
                  ? `${selectedHeading.label}. ${selectedHeading.text}`
                  : "Not answered";

                correctAnswer = correctHeading
                  ? `${correctHeading.label}. ${correctHeading.text}`
                  : "-";
              }

              if (
                question.groupType === SUMMARY_COMPLETION_TEXT_TYPE ||
                isTypedQuestionType(question.groupType)
              ) {
                yourAnswer =
                  typeof attemptAnswer?.answer === "string" &&
                  attemptAnswer.answer
                    ? attemptAnswer.answer
                    : "Not answered";

                correctAnswer =
                  getAcceptedAnswers(question.questionData).join(" / ") || "-";
              }

              return (
                <div
                  key={question.id}
                  className="rounded-lg border border-gray-200 p-5"
                >
                  <p className="text-sm font-medium leading-6 text-gray-900">
                    {questionNumber}. {question.questionText}
                  </p>

                  <div className="mt-4 space-y-2 text-sm">
                    <p>
                      <span className="font-medium">Your answer:</span>{" "}
                      {yourAnswer}
                    </p>

                    <p>
                      <span className="font-medium">Correct answer:</span>{" "}
                      {correctAnswer}
                    </p>
                  </div>

                  {question.explanation && (
                    <div className="mt-4 rounded-md bg-gray-50 p-4">
                      <p className="text-sm font-medium text-gray-900">
                        Explanation
                      </p>

                      <p className="mt-1 text-sm leading-6 text-gray-600">
                        {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 border-t border-gray-200 pt-6">
          <p className="text-sm text-gray-500">Submitted</p>

          <p className="mt-1 text-sm text-gray-900">
            {attempt.submittedAt.toLocaleString()}
          </p>
        </div>
      </div>
    </main>
  );
}
