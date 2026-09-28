"use client";

import QuestionEditor from "./QuestionEditor";

export type QuestionDraft = {
  id: string;
  questionText: string;
  questionData: Record<string, unknown>;
};

type QuestionGroupEditorProps = {
  type: string;
  questions: QuestionDraft[];
  onChange: (questions: QuestionDraft[]) => void;
};

export function createEmptyQuestion(type: string): QuestionDraft {
  return {
    id: crypto.randomUUID(),
    questionText: "",
    questionData:
      type === "tfng"
        ? {
            correctAnswer: "",
          }
        : {
            options: [],
            correctAnswer: "",
          },
  };
}

export default function QuestionGroupEditor({
  type,
  questions,
  onChange,
}: QuestionGroupEditorProps) {
  function addQuestion() {
    onChange([...questions, createEmptyQuestion(type)]);
  }

  function removeQuestion(id: string) {
    onChange(questions.filter((question) => question.id !== id));
  }

  function updateQuestion(updatedQuestion: QuestionDraft) {
    onChange(
      questions.map((question) =>
        question.id === updatedQuestion.id ? updatedQuestion : question,
      ),
    );
  }

  return (
    <div className="space-y-6">
      {questions.map((question, index) => (
        <div
          key={question.id}
          className="rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Question {index + 1}
            </h3>

            {questions.length > 1 && (
              <button
                type="button"
                onClick={() => removeQuestion(question.id)}
                className="text-sm text-gray-500 hover:text-gray-900"
              >
                Remove
              </button>
            )}
          </div>

          <QuestionEditor
            type={type}
            question={question}
            onChange={updateQuestion}
          />
        </div>
      ))}

      <button
        type="button"
        onClick={addQuestion}
        className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        + Add Question
      </button>
    </div>
  );
}
