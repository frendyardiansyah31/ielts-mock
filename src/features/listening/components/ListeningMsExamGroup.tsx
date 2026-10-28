"use client";

import { letterCountWord } from "../schemas";
import type { ListeningExamGroup } from "../queries";

type ListeningMsExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLDivElement | null) => void;
};

// Checkbox list per question. The answer is the chosen letters as "A,C".
// Once the allowed number of letters is ticked, the other boxes are disabled.
export default function ListeningMsExamGroup({
  group,
  answers,
  onChange,
  registerRow,
}: ListeningMsExamGroupProps) {
  return (
    <div className="mt-5 space-y-6">
      {group.questions.map((question) => {
        const allowed = question.selectCount ?? 0;
        const selected = answers[question.id]
          ? answers[question.id].split(",")
          : [];
        const range =
          question.numberEnd > question.number
            ? `${question.number}–${question.numberEnd}`
            : String(question.number);

        function toggle(label: string) {
          const next = selected.includes(label)
            ? selected.filter((item) => item !== label)
            : [...selected, label].sort();

          onChange(question.id, next.join(","));
        }

        return (
          <div key={question.id} ref={(node) => registerRow(question.id, node)}>
            <fieldset>
              <legend className="text-sm font-medium text-gray-900">
                {range}. {question.text}
              </legend>
              <p className="mt-1 text-xs text-gray-500">
                Choose {letterCountWord(allowed)} letters.
              </p>

              <div className="mt-3 space-y-2">
                {question.options.map((option) => {
                  const checked = selected.includes(option.label);
                  const locked = !checked && selected.length >= allowed;

                  return (
                    <label
                      key={option.label}
                      className={`flex items-start gap-3 rounded-lg border px-4 py-2.5 text-sm transition ${
                        checked
                          ? "cursor-pointer border-gray-900 bg-gray-900 text-white"
                          : locked
                            ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
                            : "cursor-pointer border-gray-200 bg-white text-gray-800 hover:border-gray-400"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={locked}
                        onChange={() => toggle(option.label)}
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
            </fieldset>

            <p
              aria-live="polite"
              className={`mt-2 text-xs ${
                selected.length === allowed ? "text-gray-500" : "text-amber-600"
              }`}
            >
              {selected.length} of {allowed} selected
            </p>
          </div>
        );
      })}
    </div>
  );
}
