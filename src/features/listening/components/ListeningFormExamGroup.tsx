"use client";

import type { ListeningExamGroup } from "../queries";
import { BULLET, QuestionInput } from "./carbon";

type ListeningFormExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLElement | null) => void;
};

// One bullet per field: the label, then a text input for its blank.
export default function ListeningFormExamGroup({
  group,
  answers,
  onChange,
  registerRow,
}: ListeningFormExamGroupProps) {
  return (
    <div>
      {group.form?.title && (
        <div className="mb-6 border-b border-[#e0e0e0] pb-4 text-center">
          <h1 className="text-lg font-bold uppercase tracking-wider text-[#161616] md:text-xl">
            {group.form.title}
          </h1>
        </div>
      )}

      <ul className="space-y-3.5 pl-2 text-sm text-[#161616]">
        {group.questions.map((question) => (
          <li
            key={question.id}
            data-qid={question.id}
            ref={(node) => registerRow(question.id, node)}
            className="flex flex-wrap items-center gap-2"
          >
            {BULLET}
            <span>{question.text}</span>
            <QuestionInput
              number={question.number}
              value={answers[question.id] ?? ""}
              onChange={(value) => onChange(question.id, value)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
