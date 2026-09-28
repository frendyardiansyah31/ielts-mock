"use client";

import { useState } from "react";
import { submitAttempt } from "../../../actions";
import ExamTimer from "./ExamTimer";
import ExamQuestionNav from "./ExamQuestionNav";

type ExamClientProps = {
  attemptId: number;
  expiresAt: string;
  passages: {
    id: number;
    title: string;
    content: string;
    questionGroups: {
      id: number;
      type: string;
      instructions: string;
      sortOrder: number;
      questions: {
        id: number;
        questionText: string;
        sortOrder: number;
        options: {
          id: number;
          label: string;
          optionText: string;
        }[];
      }[];
    }[];
  }[];
};

export default function ExamClient({
  attemptId,
  expiresAt,
  passages,
}: ExamClientProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, string>
  >({});

  const [currentPassageIndex, setCurrentPassageIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [leftPaneWidth, setLeftPaneWidth] = useState(50);
  const [isResizing, setIsResizing] = useState(false);

  const currentPassage = passages[currentPassageIndex];

  const questionNavItems = passages.flatMap((passage, passageIndex) =>
    passage.questionGroups.flatMap((group) =>
      group.questions.map((question) => ({
        questionId: question.id,
        questionNumber: 0,
        passageIndex,
      })),
    ),
  );

  questionNavItems.forEach((item, index) => {
    item.questionNumber = index + 1;
  });

  const questionNumberMap = new Map(
    questionNavItems.map((item) => [item.questionId, item.questionNumber]),
  );

  function handleAnswerChange(questionId: number, answer: string) {
    setSelectedAnswers((current) => ({
      ...current,
      [questionId]: answer,
    }));
  }

  function handleResizeStart(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();

    setIsResizing(true);

    const handle = event.currentTarget;

    handle.setPointerCapture(event.pointerId);
  }

  function handleResize(event: React.PointerEvent<HTMLDivElement>) {
    if (!isResizing) return;

    const main = event.currentTarget.parentElement;

    if (!main) return;

    const rect = main.getBoundingClientRect();

    const newWidth = ((event.clientX - rect.left) / rect.width) * 100;

    // Prevent either pane from becoming too small.
    const clampedWidth = Math.min(75, Math.max(25, newWidth));

    setLeftPaneWidth(clampedWidth);
  }

  function handleResizeEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (!isResizing) return;

    setIsResizing(false);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already have been released.
    }
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      const answers = Object.entries(selectedAnswers).map(
        ([questionId, answer]) => ({
          questionId: Number(questionId),
          answer,
        }),
      );

      const formData = new FormData();

      formData.set("answers", JSON.stringify(answers));

      await submitAttempt(attemptId, formData);
    } catch (error) {
      console.error("Failed to submit attempt:", error);

      setSubmitMessage(
        error instanceof Error ? error.message : "Failed to submit test.",
      );

      setIsSubmitting(false);
    }
  }

  function handleSelectQuestion(questionId: number, passageIndex: number) {
    setCurrentPassageIndex(passageIndex);

    setTimeout(() => {
      const target = document.getElementById(`q${questionId}`);

      if (!target) return;

      document.querySelectorAll(".question-item").forEach((element) => {
        element.classList.remove("highlight");
      });

      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      target.classList.add("highlight");

      setTimeout(() => {
        target.classList.remove("highlight");
      }, 2000);
    }, 50);
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f4f5f7] font-sans text-[#333]">
      {/* Header */}
      <header className="z-10 flex h-[60px] shrink-0 items-center justify-center border-b-2 border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <ExamTimer expiresAt={expiresAt} onExpire={handleSubmit} />
      </header>

      {/* Main */}
      <main
        className={`flex min-h-0 w-full flex-1 overflow-hidden ${
          isResizing ? "cursor-col-resize select-none" : ""
        }`}
      >
        {/* Left */}
        <div
          className="min-w-0 overflow-y-auto bg-white p-8"
          style={{
            width: `${leftPaneWidth}%`,
          }}
        >
          {currentPassage && (
            <>
              <h1 className="mb-6 text-center text-2xl font-bold">
                READING PASSAGE {currentPassageIndex + 1}
              </h1>

              <div className="text-[1.1rem] leading-[1.8] text-[#1f2937] text-justify">
                <p className="mb-[1.2rem]">
                  You should spend about 20 minutes on Questions{" "}
                  {
                    questionNavItems.find(
                      (q) => q.passageIndex === currentPassageIndex,
                    )?.questionNumber
                  }
                  -
                  {
                    [...questionNavItems]
                      .reverse()
                      .find((q) => q.passageIndex === currentPassageIndex)
                      ?.questionNumber
                  }
                  , which are based on Reading Passage {currentPassageIndex + 1}{" "}
                  below.
                </p>

                <p className="mb-[1.2rem] font-bold">{currentPassage.title}</p>

                {currentPassage.content
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p key={index} className="mb-[1.2rem]">
                      {paragraph}
                    </p>
                  ))}
              </div>
            </>
          )}
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize passage and question panes"
          onPointerDown={handleResizeStart}
          onPointerMove={handleResize}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          className={`group relative z-20 w-[6px] shrink-0 cursor-col-resize bg-slate-200 transition-colors hover:bg-slate-400 ${
            isResizing ? "bg-slate-500" : ""
          }`}
        >
          {/* visual handle */}
          <div className="absolute left-1/2 top-1/2 h-12 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>

        {/* Right */}
        <div className="pane min-w-0 flex-1 overflow-y-auto bg-white p-8">
          {currentPassage &&
            currentPassage.questionGroups.map((group) => {
              const firstQuestionNumber =
                questionNumberMap.get(group.questions[0]?.id) ?? 0;

              const lastQuestionNumber =
                questionNumberMap.get(
                  group.questions[group.questions.length - 1]?.id,
                ) ?? 0;

              return (
                <section key={group.id}>
                  <div className="question-group-title my-4 mb-4 border-l-4 border-[#3b82f6] bg-[#f1f5f9] p-[10px] text-[1.1rem] font-bold">
                    Questions {firstQuestionNumber} - {lastQuestionNumber}
                    <br />
                    <span className="text-[0.9rem] font-normal">
                      {group.instructions}
                    </span>
                  </div>

                  {group.questions.map((question) => {
                    const questionNumber =
                      questionNumberMap.get(question.id) ?? 0;

                    return (
                      <div
                        key={question.id}
                        id={`q${question.id}`}
                        className="question-item mb-6 rounded-[8px] border border-[#e2e8f0] p-4"
                      >
                        <strong>{questionNumber}.</strong>{" "}
                        {question.questionText}
                        <div className="mt-[10px] flex flex-col gap-2">
                          {group.type === "multiple_choice" &&
                            question.options.map((option) => (
                              <label
                                key={option.id}
                                className="flex cursor-pointer items-center gap-2"
                              >
                                <input
                                  type="radio"
                                  name={`q${question.id}`}
                                  value={option.label}
                                  checked={
                                    selectedAnswers[question.id] ===
                                    option.label
                                  }
                                  onChange={() =>
                                    handleAnswerChange(
                                      question.id,
                                      option.label,
                                    )
                                  }
                                />

                                <span>
                                  <strong>{option.label}.</strong>{" "}
                                  {option.optionText}
                                </span>
                              </label>
                            ))}

                          {group.type === "tfng" &&
                            ["TRUE", "FALSE", "NOT GIVEN"].map((answer) => (
                              <label
                                key={answer}
                                className="flex cursor-pointer items-center gap-2"
                              >
                                <input
                                  type="radio"
                                  name={`q${question.id}`}
                                  value={answer}
                                  checked={
                                    selectedAnswers[question.id] === answer
                                  }
                                  onChange={() =>
                                    handleAnswerChange(question.id, answer)
                                  }
                                />

                                <span>{answer}</span>
                              </label>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </section>
              );
            })}

          <div className="h-[50vh]" />
        </div>
      </main>

      {/* Footer */}
      <div className="flex min-w-0 shrink-0 items-center border-t-2 border-slate-200 bg-white shadow-[0_-1px_5px_rgba(0,0,0,0.05)]">
        {/* Question navigation */}
        <div className="min-w-0 flex-1">
          <ExamQuestionNav
            questions={questionNavItems}
            selectedAnswers={selectedAnswers}
            currentPassageIndex={currentPassageIndex}
            onSelectQuestion={handleSelectQuestion}
            onSelectPassage={setCurrentPassageIndex}
          />
        </div>

        {/* Submit */}
        <div className="flex shrink-0 items-center gap-3 border-l border-slate-200 px-5 py-3">
          {submitMessage && (
            <div className="max-w-xs text-sm text-red-600">{submitMessage}</div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Submitting..." : "Submit Test"}
          </button>
        </div>
      </div>
    </div>
  );
}
