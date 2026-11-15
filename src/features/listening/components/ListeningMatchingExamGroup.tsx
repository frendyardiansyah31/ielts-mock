"use client";

import type { ListeningExamGroup } from "../queries";
import { BULLET, MONO, NumberBadge } from "./carbon";

type ListeningMatchingExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLElement | null) => void;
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
    <div className="space-y-6">
      <div className="border border-[#e0e0e0] bg-[#f4f4f4] p-4">
        {group.matching?.title && (
          <p className="text-sm font-bold uppercase tracking-wider text-[#161616]">
            {group.matching.title}
          </p>
        )}
        <ul className="mt-2 space-y-1 text-sm text-[#161616]">
          {options.map((option) => (
            <li key={option.label}>
              <span className={`${MONO} font-semibold`}>{option.label}</span>{" "}
              {option.text}
            </li>
          ))}
        </ul>
        {allowReuse && (
          <p className="mt-2 text-xs text-[#6f6f6f]">
            You may use any letter more than once.
          </p>
        )}
      </div>

      <ul className="space-y-3.5 pl-2 text-sm text-[#161616]">
        {group.questions.map((question) => {
          const takenByOthers = new Set(
            group.questions
              .filter((other) => other.id !== question.id)
              .map((other) => answers[other.id])
              .filter(Boolean),
          );

          return (
            <li
              key={question.id}
              data-qid={question.id}
              ref={(node) => registerRow(question.id, node)}
              className="flex flex-wrap items-center gap-2"
            >
              {BULLET}
              <span>{question.text}</span>
              <div className="inline-flex items-center space-x-1.5">
                <NumberBadge>{question.number}</NumberBadge>
                <select
                  aria-label={`Question ${question.number}`}
                  value={answers[question.id] ?? ""}
                  onChange={(event) => onChange(question.id, event.target.value)}
                  className="h-8 w-28 border border-[#8d8d8d] bg-[#f4f4f4] px-2 text-sm text-[#161616] focus:border-transparent focus:bg-white focus:outline-2 focus:-outline-offset-2 focus:outline-[#0f62fe]"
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
            </li>
          );
        })}
      </ul>
    </div>
  );
}
