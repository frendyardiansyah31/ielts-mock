"use client";

import type { ListeningExamGroup } from "../queries";
import { BULLET, QuestionInput, SECTION_HEADING } from "./carbon";

type ListeningNoteExamGroupProps = {
  group: ListeningExamGroup;
  answers: Record<number, string>;
  onChange: (questionId: number, value: string) => void;
  registerRow: (questionId: number, node: HTMLElement | null) => void;
};

// The notes as a titled list of bullets. Each blank is a text input sitting
// inside its line, so Tab moves through the blanks in reading order.
export default function ListeningNoteExamGroup({
  group,
  answers,
  onChange,
  registerRow,
}: ListeningNoteExamGroupProps) {
  if (!group.note) {
    return null;
  }

  return (
    <div>
      {group.note.title && (
        <div className="mb-6 border-b border-[#e0e0e0] pb-4 text-center">
          <h1 className="text-lg font-bold uppercase tracking-wider text-[#161616] md:text-xl">
            {group.note.title}
          </h1>
        </div>
      )}

      {group.note.sections.map((section, sectionIndex) => (
        <div key={sectionIndex} className="mb-6 space-y-4 last:mb-0">
          {section.heading && <h2 className={SECTION_HEADING}>{section.heading}</h2>}

          <ul className="space-y-3.5 pl-2 text-sm text-[#161616]">
            {section.lines.map((line, lineIndex) => (
              <li key={lineIndex} className="flex flex-wrap items-center gap-2">
                {BULLET}
                {line.map((segment, segmentIndex) =>
                  segment.type === "text" ? (
                    <span key={segmentIndex}>{segment.value}</span>
                  ) : (
                    <span
                      key={segmentIndex}
                      data-qid={segment.questionId}
                      ref={(node) => registerRow(segment.questionId, node)}
                    >
                      <QuestionInput
                        number={segment.number}
                        value={answers[segment.questionId] ?? ""}
                        onChange={(value) => onChange(segment.questionId, value)}
                      />
                    </span>
                  ),
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
