"use client";

import type { ListeningExamGroup } from "../queries";

type ListeningMatchingExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLDivElement | null) => void;
};

// The option list is shown once, then one dropdown per item. The answer is the
// chosen letter. When reuse is off, letters picked by other items are disabled.
export default function ListeningMatchingExamGroup({
  group,
  answers,
  onChange,
  registerRow,
}: ListeningMatchingExamGroupProps) {
  const options = group.questions[0]?.options ?? [];
  const allowReuse = group.matching?.allowReuse ?? false;

  return (
    <div className="mt-5 space-y-6">
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        {group.matching?.title && (
          <p className="text-sm font-semibold text-gray-900">
            {group.matching.title}
          </p>
        )}
        <ul className="mt-2 space-y-1 text-sm text-gray-800">
          {options.map((option) => (
            <li key={option.label}>
              <span className="font-semibold">{option.label}</span> {option.text}
            </li>
          ))}
        </ul>
        {allowReuse && (
          <p className="mt-2 text-xs text-gray-500">
            You may use any letter more than once.
          </p>
        )}
      </div>

      <div className="space-y-3">
        {group.questions.map((question) => {
          const takenByOthers = new Set(
            group.questions
              .filter((other) => other.id !== question.id)
              .map((other) => answers[other.id])
              .filter(Boolean),
          );

          return (
            <div
              key={question.id}
              ref={(node) => registerRow(question.id, node)}
              className="flex items-center justify-between gap-4"
            >
              <label
                htmlFor={`matching-${question.id}`}
                className="text-sm font-medium text-gray-900"
              >
                {question.number}. {question.text}
              </label>

              <select
                id={`matching-${question.id}`}
                value={answers[question.id] ?? ""}
                onChange={(event) => onChange(question.id, event.target.value)}
                className="w-28 rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900"
              >
                <option value="">Choose</option>
                {options.map((option) => (
                  <option
                    key={option.label}
                    value={option.label}
                    disabled={!allowReuse && takenByOthers.has(option.label)}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
