"use client";

import MatchingHeadingsEditor from "./MatchingHeadingsEditor";
import type { MatchingHeading } from "@/types/passage";

type SummaryCompletionEditorProps = {
  templateText: string;
  onTemplateTextChange: (templateText: string) => void;
  wordBank: MatchingHeading[];
  onWordBankChange: (wordBank: MatchingHeading[]) => void;
  showWordBank?: boolean;
};

export default function SummaryCompletionEditor({
  templateText,
  onTemplateTextChange,
  wordBank,
  onWordBankChange,
  showWordBank = true,
}: SummaryCompletionEditorProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-4">
        <label
          htmlFor="templateText"
          className="block text-sm font-semibold text-gray-900"
        >
          Summary text
        </label>

        <p className="text-sm text-gray-500">
          Mark each blank with a number in double braces, e.g.{" "}
          <code>{"{{1}}"}</code>, <code>{"{{2}}"}</code>. Blanks must follow the
          order of the passage.
        </p>

        <textarea
          id="templateText"
          rows={6}
          value={templateText}
          onChange={(event) => onTemplateTextChange(event.target.value)}
          placeholder="The city was planned on a {{1}} grid, with {{2}} running beneath the streets..."
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      {showWordBank && (
        <MatchingHeadingsEditor
          headings={wordBank}
          onChange={onWordBankChange}
          title="Word Bank Box Options"
          description="Add more options than there are blanks, including distractors."
          addLabel="+ Add Option"
          labelPlaceholder="A"
          textPlaceholder="e.g. river transport"
          defaultLabel={(index) => String.fromCharCode(65 + (index % 26))}
        />
      )}
    </div>
  );
}
