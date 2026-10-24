"use client";

import MultipleChoiceEditor from "./MultipleChoiceEditor";
import type { QuestionDraft } from "./QuestionGroupEditor";
import TFNGEditor from "./TFNGEditor";
import type { PassageBlock, MatchingHeading } from "@/types/passage";
import MatchingHeadingsQuestionEditor from "./MatchingHeadingsQuestionEditor";
import ShortAnswerEditor from "./ShortAnswerEditor";
import {
  isTypedQuestionType,
  MATCHING_INFORMATION_TYPE,
  SENTENCE_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

type MultipleChoiceData = {
  options: {
    id: string;
    label: string;
    text: string;
  }[];
  correctAnswers: string[];
};

type TFNGData = {
  correctAnswer: string;
};

type QuestionEditorProps = {
  type: string;
  question: QuestionDraft;
  onChange: (question: QuestionDraft) => void;
  passageBlocks: PassageBlock[];
  headings: MatchingHeading[];
};

export default function QuestionEditor({
  type,
  question,
  onChange,
  passageBlocks,
  headings,
}: QuestionEditorProps) {
  function updateQuestionText(questionText: string) {
    onChange({
      ...question,
      questionText,
    });
  }

  function updateExplanation(explanation: string) {
    onChange({
      ...question,
      explanation,
    });
  }

  function updateMultipleChoice(data: MultipleChoiceData) {
    onChange({
      ...question,
      questionData: {
        ...question.questionData,
        options: data.options,
        correctAnswers: data.correctAnswers,
      },
    });
  }

  function updateTFNG(data: TFNGData) {
    onChange({
      ...question,
      questionData: data,
    });
  }

  return (
    <div className="space-y-5 rounded-lg border border-gray-200 p-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Question
        </label>

        <textarea
          value={question.questionText}
          onChange={(event) => updateQuestionText(event.target.value)}
          rows={3}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder={
            type === SENTENCE_COMPLETION_TYPE
              ? "Enter the sentence, marking the gap with ____"
              : type === MATCHING_INFORMATION_TYPE
                ? "Enter the statement to locate in the passage"
                : "Enter the question..."
          }
        />
      </div>

      {type === "multiple_choice" && (
        <MultipleChoiceEditor
          data={{
            options:
              (question.questionData
                .options as MultipleChoiceData["options"]) ?? [],
            correctAnswers:
              (question.questionData.correctAnswers as string[]) ?? [],
          }}
          onChange={updateMultipleChoice}
        />
      )}

      {type === "tfng" && (
        <TFNGEditor
          data={{
            correctAnswer:
              (question.questionData.correctAnswer as string) ?? "",
          }}
          onChange={updateTFNG}
        />
      )}
      {isTypedQuestionType(type) && (
        <ShortAnswerEditor
          data={{
            correctAnswer:
              (question.questionData.correctAnswer as string) ?? "",
            alternativeAnswers:
              (question.questionData.alternativeAnswers as string[]) ?? [],
          }}
          onChange={(data) =>
            onChange({
              ...question,
              questionData: data,
            })
          }
        />
      )}
      {type === MATCHING_INFORMATION_TYPE && (
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Correct paragraph
          </label>

          <select
            value={(question.questionData.correctAnswer as string) ?? ""}
            onChange={(event) =>
              onChange({
                ...question,
                questionData: { correctAnswer: event.target.value },
              })
            }
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Select paragraph</option>
            {passageBlocks.map((block) => (
              <option key={block.id} value={block.id}>
                Paragraph {block.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {type === "matching_headings" && (
        <MatchingHeadingsQuestionEditor
          data={{
            passageBlockId:
              (question.questionData.passageBlockId as string) ?? "",
            correctAnswer:
              (question.questionData.correctAnswer as string) ?? "",
          }}
          passageBlocks={passageBlocks}
          headings={headings}
          onChange={(data) =>
            onChange({
              ...question,
              questionData: data,
            })
          }
        />
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Explanation
        </label>

        <textarea
          value={question.explanation ?? ""}
          onChange={(event) => updateExplanation(event.target.value)}
          rows={2}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder="Optional. Shown on the result page."
        />
      </div>
    </div>
  );
}
