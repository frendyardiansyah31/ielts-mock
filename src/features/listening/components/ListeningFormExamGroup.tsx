"use client";

import { MAX_TYPED_ANSWER_LENGTH } from "../grading";
import type { ListeningExamGroup } from "../queries";

type ListeningFormExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLDivElement | null) => void;
};

// One row per field: the label, then a text input for its blank.
export default function ListeningFormExamGroup({
  group,
  answers,
  onChange,
  registerRow,
}: ListeningFormExamGroupProps) {
  return (
    <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
      {group.form?.title && (
        <h2 className="border-b border-gray-200 pb-3 text-center text-sm font-bold uppercase tracking-wide text-gray-900">
          {group.form.title}
        </h2>
      )}

      <div className="divide-y divide-dashed divide-gray-200">
        {group.questions.map((question) => {
          const inputId = `form-answer-${question.id}`;

          return (
            <div
              key={question.id}
              ref={(node) => registerRow(question.id, node)}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <label
                htmlFor={inputId}
                className="flex flex-1 items-center gap-2 text-sm font-medium text-gray-900"
              >
                <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded bg-gray-900 px-1 text-xs font-semibold text-white">
                  {question.number}
                </span>
                <span>{question.text}</span>
              </label>

              <input
                id={inputId}
                type="text"
                value={answers[question.id] ?? ""}
                onChange={(event) => onChange(question.id, event.target.value)}
                maxLength={MAX_TYPED_ANSWER_LENGTH}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label={`Answer for question ${question.number}`}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900 sm:w-64"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
