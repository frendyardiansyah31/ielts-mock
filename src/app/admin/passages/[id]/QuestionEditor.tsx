"use client";

import MultipleChoiceEditor from "./MultipleChoiceEditor";
import type { QuestionDraft } from "./QuestionGroupEditor";
import TFNGEditor from "./TFNGEditor";

type MultipleChoiceData = {
  options: {
    id: string;
    label: string;
    text: string;
  }[];
  correctAnswer: string;
};

type TFNGData = {
  correctAnswer: string;
};

type QuestionEditorProps = {
  type: string;
  question: QuestionDraft;
  onChange: (question: QuestionDraft) => void;
};

export default function QuestionEditor({
  type,
  question,
  onChange,
}: QuestionEditorProps) {
  function updateQuestionText(questionText: string) {
    onChange({
      ...question,
      questionText,
    });
  }

  function updateMultipleChoice(data: MultipleChoiceData) {
    onChange({
      ...question,
      questionData: data,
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
          placeholder="Enter the question..."
        />
      </div>

      {type === "multiple_choice" && (
        <MultipleChoiceEditor
          data={{
            options:
              (question.questionData
                .options as MultipleChoiceData["options"]) ?? [],
            correctAnswer:
              (question.questionData.correctAnswer as string) ?? "",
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
    </div>
  );
}
