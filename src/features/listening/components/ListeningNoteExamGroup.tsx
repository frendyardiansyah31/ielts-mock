"use client";

import { MAX_TYPED_ANSWER_LENGTH } from "../grading";
import type { ListeningExamGroup } from "../queries";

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
    <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
      {group.note.title && (
        <h2 className="border-b border-gray-200 pb-3 text-center text-sm font-bold uppercase tracking-wide text-gray-900">
          {group.note.title}
        </h2>
      )}

      <div className="mt-4 space-y-5">
        {group.note.sections.map((section, sectionIndex) => (
          <div key={sectionIndex}>
            {section.heading && (
              <h3 className="text-sm font-semibold text-gray-900">
                {section.heading}
              </h3>
            )}

            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-8 text-gray-800">
              {section.lines.map((line, lineIndex) => (
                <li key={lineIndex}>
                  {line.map((segment, segmentIndex) =>
                    segment.type === "text" ? (
                      <span key={segmentIndex}>{segment.value}</span>
                    ) : (
                      <span
                        key={segmentIndex}
                        ref={(node) => registerRow(segment.questionId, node)}
                        className="mx-1 inline-flex items-center gap-1 align-middle"
                      >
                        <span className="text-xs font-semibold text-gray-500">
                          {segment.number}
                        </span>
                        <input
                          type="text"
                          value={answers[segment.questionId] ?? ""}
                          onChange={(event) =>
                            onChange(segment.questionId, event.target.value)
                          }
                          maxLength={MAX_TYPED_ANSWER_LENGTH}
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          aria-label={`Answer for question ${segment.number}`}
                          className="w-32 rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-900 outline-none focus:border-gray-900 sm:w-40"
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
    </div>
  );
}
