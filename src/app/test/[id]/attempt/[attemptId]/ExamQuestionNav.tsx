"use client";

import { useState } from "react";

type QuestionNavItem = {
  questionId: number;
  questionNumber: number;
  passageIndex: number;
};

type ExamQuestionNavProps = {
  questions: QuestionNavItem[];
  selectedAnswers: Record<number, string>;
  currentPassageIndex: number;
  onSelectQuestion: (questionId: number, passageIndex: number) => void;
  onSelectPassage: (passageIndex: number) => void;
};

export default function ExamQuestionNav({
  questions,
  selectedAnswers,
  currentPassageIndex,
  onSelectQuestion,
  onSelectPassage,
}: ExamQuestionNavProps) {
  // Passage 1 open by default, Passage 2 & 3 closed.
  const [expandedPassages, setExpandedPassages] = useState<number[]>([0]);

  function togglePassage(passageIndex: number) {
    setExpandedPassages((current) =>
      current.includes(passageIndex)
        ? current.filter((index) => index !== passageIndex)
        : [...current, passageIndex],
    );
  }

  const passageGroups = questions.reduce<Record<number, QuestionNavItem[]>>(
    (groups, question) => {
      if (!groups[question.passageIndex]) {
        groups[question.passageIndex] = [];
      }

      groups[question.passageIndex].push(question);

      return groups;
    },
    {},
  );

  return (
    <footer className="flex shrink-0 items-center gap-[15px] overflow-x-auto border-t-2 border-slate-200 bg-white px-5 py-3 whitespace-nowrap shadow-[0_-1px_5px_rgba(0,0,0,0.05)]">
      {Object.entries(passageGroups).map(
        ([passageIndexString, passageQuestions]) => {
          const passageIndex = Number(passageIndexString);

          const isExpanded = expandedPassages.includes(passageIndex);

          const isCurrentPassage = currentPassageIndex === passageIndex;

          const firstQuestion = passageQuestions[0]?.questionNumber ?? 0;

          const lastQuestion =
            passageQuestions[passageQuestions.length - 1]?.questionNumber ?? 0;

          return (
            <div
              key={passageIndex}
              className={`flex shrink-0 flex-row items-center rounded-lg border p-1 transition-colors duration-300 ${
                isCurrentPassage
                  ? "border-slate-300 bg-slate-50"
                  : "border-slate-200 bg-slate-50"
              } hover:bg-slate-100`}
            >
              {/* Passage header */}
              <button
                type="button"
                onClick={() => {
                  togglePassage(passageIndex);
                  onSelectPassage(passageIndex);
                }}
                className="z-10 flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-md border border-slate-300 bg-white px-[14px] py-[6px] text-[0.9rem] font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
              >
                <span>
                  Passage {passageIndex + 1} ({firstQuestion}-{lastQuestion})
                </span>

                <span className="text-xs text-slate-500">
                  <span
                    className={`inline-block transition-transform duration-300 ${
                      isExpanded ? "rotate-180" : "rotate-0"
                    }`}
                  >
                    ▶
                  </span>
                </span>
              </button>

              {/* Question numbers */}
              <div
                className={`flex flex-row items-center gap-[6px] overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                  isExpanded
                    ? "ml-2 mr-1 max-w-[600px] opacity-100"
                    : "ml-0 mr-0 max-w-0 opacity-0"
                }`}
              >
                {passageQuestions.map((question) => {
                  const isAnswered =
                    selectedAnswers[question.questionId] !== undefined;

                  return (
                    <button
                      key={question.questionId}
                      type="button"
                      onClick={() =>
                        onSelectQuestion(
                          question.questionId,
                          question.passageIndex,
                        )
                      }
                      className={`flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded border text-[0.85rem] font-medium transition-all duration-200 ${
                        isAnswered
                          ? "border-slate-400 bg-slate-100 text-slate-900"
                          : "border-slate-300 bg-white text-slate-700 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-500"
                      }`}
                    >
                      {question.questionNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        },
      )}
    </footer>
  );
}
