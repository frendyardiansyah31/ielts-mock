"use client";

import { useState } from "react";
import { getSummaryBlankIds } from "@/lib/summaryCompletion";
import type { MatchingHeading } from "@/types/passage";
import type { QuestionDraft } from "./QuestionGroupEditor";

type SummaryCompletionQuestionEditorProps = {
  question: QuestionDraft;
  questionNumber: number;
  templateText: string;
  wordBank: MatchingHeading[];
  typed?: boolean;
  onChange: (question: QuestionDraft) => void;
  onRemove?: () => void;
};

// One row of the "Blanks & Answer Key Mapping" table.
export default function SummaryCompletionQuestionEditor({
  question,
  questionNumber,
  templateText,
  wordBank,
  typed = false,
  onChange,
  onRemove,
}: SummaryCompletionQuestionEditorProps) {
  const blankIds = getSummaryBlankIds(templateText);

  const blankId = (question.questionData.blankId as string) ?? "";
  const correctAnswer = (question.questionData.correctAnswer as string) ?? "";

  // Alternatives are edited as comma-separated text and stored as a list.
  const [alternativesText, setAlternativesText] = useState(() =>
    (
      (question.questionData.alternativeAnswers as string[] | undefined) ?? []
    ).join(", "),
  );

  function updateData(data: { blankId: string; correctAnswer: string }) {
    onChange({
      ...question,
      // Question text is required by the schema; the blank ID is its label.
      questionText: data.blankId ? `Blank ${data.blankId}` : "Blank",
      questionData: typed
        ? {
            ...data,
            alternativeAnswers: question.questionData.alternativeAnswers ?? [],
          }
        : data,
    });
  }

  function updateAlternatives(text: string) {
    setAlternativesText(text);

    onChange({
      ...question,
      questionData: {
        ...question.questionData,
        alternativeAnswers: text
          .split(",")
          .map((answer) => answer.trim())
          .filter(Boolean),
      },
    });
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <div>
        <label className="block text-xs font-medium text-gray-500">Q.Num</label>

        <div className="mt-1 w-14 rounded-md border border-gray-200 bg-white px-3 py-2 text-center text-sm text-gray-700">
          {questionNumber}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500">
          Blank ID
        </label>

        <select
          value={blankId}
          onChange={(event) =>
            updateData({ blankId: event.target.value, correctAnswer })
          }
          className="mt-1 w-24 rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Select</option>

          {blankIds.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500">
          Correct
        </label>

        {typed ? (
          <>
            <input
              type="text"
              value={correctAnswer}
              onChange={(event) =>
                updateData({ blankId, correctAnswer: event.target.value })
              }
              placeholder="e.g. river transport"
              className="mt-1 w-44 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </>
        ) : (
          <select
            value={correctAnswer}
            onChange={(event) =>
              updateData({ blankId, correctAnswer: event.target.value })
            }
            className="mt-1 w-40 rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Select</option>

            {wordBank.map((word) => (
              <option key={word.id} value={word.id}>
                {word.label} - {word.text}
              </option>
            ))}
          </select>
        )}
      </div>

      {typed && (
        <div className="min-w-40 flex-1">
          <label className="block text-xs font-medium text-gray-500">
            Alternatives
          </label>

          <input
            type="text"
            value={alternativesText}
            onChange={(event) => updateAlternatives(event.target.value)}
            placeholder="comma, separated"
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
      )}

      <div className="min-w-48 flex-1">
        <label className="block text-xs font-medium text-gray-500">Expl</label>

        <input
          type="text"
          value={question.explanation ?? ""}
          onChange={(event) =>
            onChange({ ...question, explanation: event.target.value })
          }
          placeholder="Where the passage supports this answer"
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove blank"
          className="rounded-md px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        >
          x
        </button>
      )}
    </div>
  );
}
