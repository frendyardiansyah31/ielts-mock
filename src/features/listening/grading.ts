// Pure grading and submission checks for Listening multiple choice.
// No database access here, so the rules can be tested with a plain script.

export type GradableQuestion = {
  id: number;
  options: { label: string; isCorrect: boolean }[];
};

export type SubmittedListeningAnswer = {
  questionId: number;
  answer: string;
};

export type GradedAnswer = {
  questionId: number;
  answer: string;
  isCorrect: boolean;
};

export type ListeningGradeResult = {
  graded: GradedAnswer[];
  correctCount: number;
  totalQuestions: number;
};

// A blank answer is stored as unanswered and counts as incorrect.
// Throws when an answer does not belong to the attempt's test or is not an option label.
export function gradeListeningAnswers(
  questions: GradableQuestion[],
  answers: SubmittedListeningAnswer[],
): ListeningGradeResult {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const graded: GradedAnswer[] = [];
  let correctCount = 0;

  for (const submitted of answers) {
    const question = questionById.get(submitted.questionId);

    if (!question) {
      throw new Error("Invalid question.");
    }

    if (submitted.answer === "") {
      continue;
    }

    if (!question.options.some((option) => option.label === submitted.answer)) {
      throw new Error("Invalid option selected for this question.");
    }

    const isCorrect = question.options.some(
      (option) => option.isCorrect && option.label === submitted.answer,
    );

    if (isCorrect) {
      correctCount++;
    }

    graded.push({
      questionId: submitted.questionId,
      answer: submitted.answer,
      isCorrect,
    });
  }

  return { graded, correctCount, totalQuestions: questions.length };
}
