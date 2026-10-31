"use client";

import { useRef, useState } from "react";
import ExamTimer from "@/components/exam/ExamTimer";
import { submitListeningAttempt } from "../attempt-actions";
import type { ListeningExam } from "../queries";
import ListeningFormExamGroup from "./ListeningFormExamGroup";
import ListeningMatchingExamGroup from "./ListeningMatchingExamGroup";
import ListeningMsExamGroup from "./ListeningMsExamGroup";
import ListeningNoteExamGroup from "./ListeningNoteExamGroup";

type ListeningExamClientProps = {
  exam: ListeningExam;
};

export default function ListeningExamClient({ exam }: ListeningExamClientProps) {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [audioFailed, setAudioFailed] = useState<Record<number, boolean>>({});
  const questionRefs = useRef<Record<number, HTMLElement | null>>({});

  const section = exam.sections[sectionIndex];
  const allQuestions = exam.sections.flatMap((item) =>
    item.groups.flatMap((group) => group.questions),
  );
  const answeredCount = allQuestions.filter((question) => answers[question.id]).length;

  function selectAnswer(questionId: number, label: string) {
    setAnswers((current) => ({ ...current, [questionId]: label }));
  }

  // A blank field is unanswered, so it is dropped instead of stored as spaces.
  function typeAnswer(questionId: number, value: string) {
    if (value.trim() === "") {
      clearAnswer(questionId);
      return;
    }

    selectAnswer(questionId, value);
  }

  function registerRow(questionId: number, node: HTMLElement | null) {
    questionRefs.current[questionId] = node;
  }

  function clearAnswer(questionId: number) {
    setAnswers((current) => {
      const next = { ...current };
      delete next[questionId];
      return next;
    });
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      const payload = Object.entries(answers).map(([questionId, answer]) => ({
        questionId: Number(questionId),
        answer,
      }));

      const formData = new FormData();
      formData.set("answers", JSON.stringify(payload));

      await submitListeningAttempt(exam.attemptId, formData);
    } catch (error) {
      console.error("Failed to submit attempt:", error);

      setSubmitMessage(
        error instanceof Error ? error.message : "Failed to submit test.",
      );
      setIsSubmitting(false);
    }
  }

  if (!section) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm text-gray-600">
          This test has no sections yet. Please contact your administrator.
        </p>
      </main>
    );
  }

  const sectionQuestions = section.groups.flatMap((group) => group.questions);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 pb-24">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">{exam.testName}</p>
          <p className="text-xs text-gray-500">
            {section.title} · Section {sectionIndex + 1} of {exam.sections.length}
          </p>
        </div>

        <ExamTimer expiresAt={exam.expiresAt} onExpire={handleSubmit} visible />
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-6 py-8">
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h1 className="text-base font-semibold text-gray-900">{section.title}</h1>

          {audioFailed[section.id] ? (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              The audio could not be loaded. Check your connection and reload the
              page, or contact your administrator.
            </p>
          ) : (
            <audio
              key={section.id}
              controls
              preload="metadata"
              src={section.audioUrl}
              onError={() =>
                setAudioFailed((current) => ({ ...current, [section.id]: true }))
              }
              className="mt-3 w-full"
            />
          )}
        </section>

        {sectionQuestions.length === 0 && (
          <p className="text-sm text-gray-500">No questions in this section.</p>
        )}

        {section.groups.map((group) => {
          const first = group.questions[0]?.number;
          const last = group.questions[group.questions.length - 1]?.numberEnd;

          return (
            <section
              key={group.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              {first !== undefined && (
                <p className="text-sm font-semibold text-gray-900">
                  Questions {first}
                  {last !== first ? `–${last}` : ""}
                </p>
              )}
              <p className="mt-1 text-sm text-gray-600">{group.instructions}</p>

              {group.form ? (
                <ListeningFormExamGroup
                  group={group}
                  answers={answers}
                  onChange={typeAnswer}
                  registerRow={registerRow}
                />
              ) : group.matching ? (
                <ListeningMatchingExamGroup
                  group={group}
                  answers={answers}
                  onChange={selectAnswer}
                  registerRow={registerRow}
                />
              ) : group.multiple ? (
                <ListeningMsExamGroup
                  group={group}
                  answers={answers}
                  onChange={typeAnswer}
                  registerRow={registerRow}
                />
              ) : group.note ? (
                <ListeningNoteExamGroup
                  group={group}
                  answers={answers}
                  onChange={typeAnswer}
                  registerRow={registerRow}
                />
              ) : (
              <div className="mt-5 space-y-6">
                {group.questions.map((question) => (
                  <div
                    key={question.id}
                    ref={(node) => {
                      questionRefs.current[question.id] = node;
                    }}
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {question.number}. {question.text}
                    </p>

                    <div
                      role="radiogroup"
                      aria-label={`Question ${question.number}`}
                      className="mt-3 space-y-2"
                    >
                      {question.options.map((option) => {
                        const selected = answers[question.id] === option.label;

                        return (
                          <label
                            key={option.label}
                            className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-2.5 text-sm transition ${
                              selected
                                ? "border-gray-900 bg-gray-900 text-white"
                                : "border-gray-200 bg-white text-gray-800 hover:border-gray-400"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${question.id}`}
                              checked={selected}
                              onChange={() => selectAnswer(question.id, option.label)}
                              className="mt-0.5"
                            />
                            <span>
                              <span className="font-semibold">{option.label}</span>{" "}
                              {option.text}
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="mt-2 flex items-center gap-3 text-xs">
                      <span
                        className={
                          answers[question.id] ? "text-gray-500" : "text-amber-600"
                        }
                      >
                        {answers[question.id] ? "Answered" : "Not answered"}
                      </span>
                      {answers[question.id] && (
                        <button
                          type="button"
                          onClick={() => clearAnswer(question.id)}
                          className="text-gray-500 underline hover:text-gray-900"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              )}
            </section>
          );
        })}

        {submitMessage && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {submitMessage}
          </p>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-6">
          <nav className="flex items-center gap-1.5 overflow-x-auto py-1">
            {sectionQuestions.map((question) => (
              <button
                key={question.id}
                type="button"
                onClick={() =>
                  questionRefs.current[question.id]?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
                }
                className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded px-1 text-sm ${
                  answers[question.id]
                    ? "bg-gray-900 text-white"
                    : "border border-gray-300 bg-white text-gray-800"
                }`}
              >
                {question.numberEnd > question.number
                  ? `${question.number}–${question.numberEnd}`
                  : question.number}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-xs text-gray-500 sm:inline">
              {answeredCount}/{allQuestions.length} answered
            </span>

            <button
              type="button"
              disabled={sectionIndex === 0}
              onClick={() => setSectionIndex((index) => index - 1)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              Previous
            </button>

            {sectionIndex < exam.sections.length - 1 ? (
              <button
                type="button"
                onClick={() => setSectionIndex((index) => index + 1)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Next
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
