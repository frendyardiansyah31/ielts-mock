"use client";

type QuestionNavItem = {
  questionId: number;
  questionNumber: number;
  passageIndex: number;
};

type ExamQuestionNavProps = {
  questions: QuestionNavItem[];
  selectedAnswers: Record<number, string>;
  currentPassageIndex: number;
  passageCount: number;
  onSelectQuestion: (questionId: number, passageIndex: number) => void;
  onSelectPassage: (passageIndex: number) => void;
};

export default function ExamQuestionNav({
  questions,
  selectedAnswers,
  currentPassageIndex,
  passageCount,
  onSelectQuestion,
  onSelectPassage,
}: ExamQuestionNavProps) {
  const passageQuestions = questions.filter(
    (question) => question.passageIndex === currentPassageIndex,
  );

  const firstQuestion = passageQuestions[0]?.questionNumber ?? 0;
  const lastQuestion =
    passageQuestions[passageQuestions.length - 1]?.questionNumber ?? 0;

  const hasPrevious = currentPassageIndex > 0;
  const hasNext = currentPassageIndex < passageCount - 1;

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-surface-container-highest bg-surface-container-low">
      <div className="flex h-16 w-full items-center justify-between gap-space-md px-gutter">
        <div className="flex shrink-0 items-center gap-space-md">
          <div className="flex flex-col">
            <span className="text-label-md text-on-surface">
              Part {currentPassageIndex + 1}
            </span>
            <span className="text-body-sm text-on-surface-variant">
              Questions {firstQuestion} - {lastQuestion}
            </span>
          </div>

          <span className="rounded-[2px] bg-surface-container-highest px-space-sm py-0.5 text-label-sm text-on-surface">
            Passage {currentPassageIndex + 1} of {passageCount}
          </span>
        </div>

        <nav className="flex items-center gap-1.5 overflow-x-auto px-space-xs py-1">
          {passageQuestions.map((question) => {
            const isAnswered =
              selectedAnswers[question.questionId] !== undefined;

            return (
              <button
                key={question.questionId}
                type="button"
                onClick={() =>
                  onSelectQuestion(question.questionId, question.passageIndex)
                }
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-question-index transition-colors ${
                  isAnswered
                    ? "bg-inverse-surface text-inverse-on-surface"
                    : "border border-surface-container-highest bg-surface-container-lowest text-on-surface"
                }`}
              >
                {question.questionNumber}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-space-xs">
          <button
            type="button"
            disabled={!hasPrevious}
            onClick={() => onSelectPassage(currentPassageIndex - 1)}
            className={`flex items-center gap-1 rounded-[2px] border border-surface-container-highest bg-surface-container-lowest px-space-md py-1.5 text-label-md ${
              hasPrevious
                ? "text-on-surface transition-colors hover:bg-surface-container"
                : "cursor-not-allowed text-outline-variant opacity-50"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            Passage
          </button>

          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onSelectPassage(currentPassageIndex + 1)}
            className={`flex items-center gap-1 rounded-[2px] border border-surface-container-highest bg-surface-container-lowest px-space-md py-1.5 text-label-md ${
              hasNext
                ? "text-on-surface transition-colors hover:bg-surface-container"
                : "cursor-not-allowed text-outline-variant opacity-50"
            }`}
          >
            Passage
            <span className="material-symbols-outlined text-[18px]">
              arrow_forward
            </span>
          </button>

          <button
            type="button"
            className="ml-space-xs flex items-center gap-1 rounded-[2px] bg-surface-container-highest px-space-md py-1.5 text-label-md text-on-surface transition-colors hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]">
              checklist
            </span>
            Review
          </button>
        </div>
      </div>
    </footer>
  );
}
