// Pure grading and submission checks for Listening multiple choice and
// form completion. No database access here, so the rules can be tested
// with a plain script.

export const MAX_TYPED_ANSWER_LENGTH = 200;

// Same rule as Reading's typed answers (src/lib/summaryCompletion.ts), copied
// on purpose so Listening does not import Reading code: trim, collapse inner
// whitespace, ignore case. Punctuation and hyphens are never stripped.
export function normalizeTypedAnswer(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

// Typed (form completion) questions carry acceptedAnswers; choice questions
// carry options.
export type GradableQuestion = {
  id: number;
  options: { label: string; isCorrect: boolean }[];
  acceptedAnswers?: string[];
  // Choice question with several correct options ("Choose TWO letters").
  multiple?: boolean;
  // Set for matching items of a group that does not allow an option to be
  // used twice. Items with the same id belong to the same group.
  noReuseGroupId?: number;
};

// Marks a question is worth: one per correct letter for multiple select,
// otherwise one.
export function questionMarks(question: {
  options: { isCorrect: boolean }[];
  multiple?: boolean;
}) {
  return question.multiple
    ? question.options.filter((option) => option.isCorrect).length
    : 1;
}

// Reads Question.questionData of a form completion field defensively.
export function readAcceptedAnswers(questionData: unknown): string[] {
  if (
    typeof questionData !== "object" ||
    questionData === null ||
    Array.isArray(questionData)
  ) {
    return [];
  }

  const { correctAnswer, alternativeAnswers } = questionData as Record<
    string,
    unknown
  >;

  return [
    correctAnswer,
    ...(Array.isArray(alternativeAnswers) ? alternativeAnswers : []),
  ].filter(
    (answer): answer is string =>
      typeof answer === "string" && answer.trim() !== "",
  );
}

export type SubmittedListeningAnswer = {
  questionId: number;
  answer: string;
};

export type GradedAnswer = {
  questionId: number;
  answer: string;
  // True only when every mark of the question was earned.
  isCorrect: boolean;
  marks: number;
};

// correctCount and totalQuestions count marks, so a "choose TWO" question
// adds 2 to each. The band table needs 40 marks.
export type ListeningGradeResult = {
  graded: GradedAnswer[];
  correctCount: number;
  totalQuestions: number;
};

// A blank answer is stored as unanswered and counts as incorrect.
// Throws when an answer does not belong to the attempt's test, is not an option
// label of a choice question, or is too long for a typed question.
export function gradeListeningAnswers(
  questions: GradableQuestion[],
  answers: SubmittedListeningAnswer[],
): ListeningGradeResult {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const graded: GradedAnswer[] = [];
  let correctCount = 0;
  const usedInGroup = new Set<string>();

  for (const submitted of answers) {
    const question = questionById.get(submitted.questionId);

    if (!question) {
      throw new Error("Invalid question.");
    }

    if (question.acceptedAnswers) {
      const typed = submitted.answer.trim();

      // A blank field is stored as unanswered and counts as incorrect.
      if (typed === "") {
        continue;
      }

      if (typed.length > MAX_TYPED_ANSWER_LENGTH) {
        throw new Error("Answer is too long.");
      }

      const normalized = normalizeTypedAnswer(typed);
      const isTypedCorrect = question.acceptedAnswers.some(
        (accepted) => normalizeTypedAnswer(accepted) === normalized,
      );

      if (isTypedCorrect) {
        correctCount++;
      }

      graded.push({
        questionId: submitted.questionId,
        answer: typed,
        isCorrect: isTypedCorrect,
        marks: isTypedCorrect ? 1 : 0,
      });
      continue;
    }

    if (question.multiple) {
      // Letters arrive as "A,C". Blank means unanswered.
      if (submitted.answer === "") {
        continue;
      }

      const picked = submitted.answer.split(",");
      const correctLabels = question.options
        .filter((option) => option.isCorrect)
        .map((option) => option.label);

      if (new Set(picked).size !== picked.length) {
        throw new Error("Duplicate option selected for this question.");
      }

      if (
        !picked.every((label) =>
          question.options.some((option) => option.label === label),
        )
      ) {
        throw new Error("Invalid option selected for this question.");
      }

      if (picked.length > correctLabels.length) {
        throw new Error("Too many options selected for this question.");
      }

      const marks = picked.filter((label) => correctLabels.includes(label)).length;

      correctCount += marks;
      graded.push({
        questionId: submitted.questionId,
        answer: [...picked].sort().join(","),
        isCorrect: marks === correctLabels.length,
        marks,
      });
      continue;
    }

    if (submitted.answer === "") {
      continue;
    }

    if (!question.options.some((option) => option.label === submitted.answer)) {
      throw new Error("Invalid option selected for this question.");
    }

    if (question.noReuseGroupId !== undefined) {
      const usedKey = `${question.noReuseGroupId}:${submitted.answer}`;

      if (usedInGroup.has(usedKey)) {
        throw new Error("An option can only be used once in this group.");
      }

      usedInGroup.add(usedKey);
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
      marks: isCorrect ? 1 : 0,
    });
  }

  return {
    graded,
    correctCount,
    totalQuestions: questions.reduce(
      (total, question) => total + questionMarks(question),
      0,
    ),
  };
}
