"use client";

import type { PassageBlock, MatchingHeading } from "@/types/passage";

type MatchingHeadingsQuestionData = {
  passageBlockId: string;
  correctAnswer: string;
};

type MatchingHeadingsQuestionEditorProps = {
  data: MatchingHeadingsQuestionData;
  passageBlocks: PassageBlock[];
  headings: MatchingHeading[];
  onChange: (data: MatchingHeadingsQuestionData) => void;
};

export default function MatchingHeadingsQuestionEditor({
  data,
  passageBlocks,
  headings,
  onChange,
}: MatchingHeadingsQuestionEditorProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Paragraph
        </label>

        <select
          value={data.passageBlockId}
          onChange={(event) =>
            onChange({
              ...data,
              passageBlockId: event.target.value,
            })
          }
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Select paragraph</option>

          {passageBlocks.map((block) => (
            <option key={block.id} value={block.id}>
              {block.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Correct heading
        </label>

        <select
          value={data.correctAnswer}
          onChange={(event) =>
            onChange({
              ...data,
              correctAnswer: event.target.value,
            })
          }
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Select heading</option>

          {headings.map((heading) => (
            <option key={heading.id} value={heading.id}>
              {heading.label} - {heading.text}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
