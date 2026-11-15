"use client";

import { letterCountWord } from "../schemas";
import type { ListeningExamGroup } from "../queries";
import { MONO } from "./carbon";

type ListeningMsExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLElement | null) => void;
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
    <div className="space-y-8">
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
          <div
            key={question.id}
            data-qid={question.id}
            ref={(node) => registerRow(question.id, node)}
          >
            <fieldset>
              <legend className="flex items-center gap-2 text-sm font-medium text-[#161616]">
                <span
                  className={`border border-[#8d8d8d] bg-[#f4f4f4] px-2 py-1 ${MONO} text-xs font-semibold`}
                >
                  {range}
                </span>
                <span>{question.text}</span>
              </legend>
              <p className="mt-2 text-xs text-[#6f6f6f]">
                Choose {letterCountWord(allowed)} letters.
              </p>

              <div className="mt-3 space-y-2">
                {question.options.map((option) => {
                  const checked = selected.includes(option.label);
                  const locked = !checked && selected.length >= allowed;

                  return (
                    <label
                      key={option.label}
                      className={`flex items-start gap-3 border px-4 py-2.5 text-sm ${
                        checked
                          ? "cursor-pointer border-[#0f62fe] bg-[#f4f4f4] text-[#161616]"
                          : locked
                            ? "cursor-not-allowed border-[#e0e0e0] bg-[#f4f4f4] text-[#8d8d8d]"
                            : "cursor-pointer border-[#e0e0e0] bg-white text-[#161616] hover:border-[#8d8d8d]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={locked}
                        onChange={() => toggle(option.label)}
                        className="mt-0.5 h-4 w-4 accent-[#0f62fe]"
                      />
                      <span>
                        <span className={`${MONO} font-semibold`}>{option.label}</span>{" "}
                        {option.text}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <p
              aria-live="polite"
              className={`mt-2 ${MONO} text-xs ${
                selected.length === allowed ? "text-[#6f6f6f]" : "text-[#8e6a00]"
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
