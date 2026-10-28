"use client";

import { useActionState, useState } from "react";
import type { ListeningActionState } from "../admin-actions";

export type ListeningGroupFormQuestion = {
  key: string;
  questionText: string;
  explanation: string;
  options: { label: string; text: string }[];
  correctAnswer: string;
};

type ListeningGroupFormProps = {
  action: (
    previousState: ListeningActionState,
    formData: FormData,
  ) => Promise<ListeningActionState>;
  initialInstructions?: string;
  initialSortOrder?: number;
  initialQuestions?: ListeningGroupFormQuestion[];
  submitLabel: string;
};

const initialState: ListeningActionState = { success: false, message: "" };

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900";

function emptyQuestion(): ListeningGroupFormQuestion {
  return {
    key: crypto.randomUUID(),
    questionText: "",
    explanation: "",
    options: [
      { label: "A", text: "" },
      { label: "B", text: "" },
      { label: "C", text: "" },
    ],
    correctAnswer: "",
  };
}

export default function ListeningGroupForm({
  action,
  initialInstructions = "Choose the correct letter, A, B or C.",
  initialSortOrder = 1,
  initialQuestions,
  submitLabel,
}: ListeningGroupFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [questions, setQuestions] = useState<ListeningGroupFormQuestion[]>(
    () => initialQuestions ?? [emptyQuestion()],
  );

  function updateQuestion(
    key: string,
    changes: Partial<ListeningGroupFormQuestion>,
  ) {
    setQuestions((current) =>
      current.map((question) =>
        question.key === key ? { ...question, ...changes } : question,
      ),
    );
  }

  function updateOption(key: string, label: string, text: string) {
    setQuestions((current) =>
      current.map((question) =>
        question.key === key
          ? {
              ...question,
              options: question.options.map((option) =>
                option.label === label ? { ...option, text } : option,
              ),
            }
          : question,
      ),
    );
  }

  function addOption(key: string) {
    setQuestions((current) =>
      current.map((question) =>
        question.key === key && question.options.length < 5
          ? {
              ...question,
              options: [
                ...question.options,
                {
                  label: String.fromCharCode(65 + question.options.length),
                  text: "",
                },
              ],
            }
          : question,
      ),
    );
  }

  // Removes the last option so labels stay A, B, C... without gaps.
  function removeLastOption(key: string) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.key !== key || question.options.length <= 2) {
          return question;
        }

        const removed = question.options[question.options.length - 1];

        return {
          ...question,
          options: question.options.slice(0, -1),
          correctAnswer:
            question.correctAnswer === removed.label
              ? ""
              : question.correctAnswer,
        };
      }),
    );
  }

  const payload = questions.map((question) => ({
    questionText: question.questionText,
    explanation: question.explanation,
    options: question.options,
    correctAnswer: question.correctAnswer,
  }));

  return (
    <form action={formAction} className="space-y-6">
      {state.message && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            state.success
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </div>
      )}

      <input type="hidden" name="questions" value={JSON.stringify(payload)} />

      <div className="grid grid-cols-[1fr_8rem] gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Instructions
          </label>
          <input
            name="instructions"
            defaultValue={initialInstructions}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Group order
          </label>
          <input
            name="sortOrder"
            type="number"
            min={1}
            defaultValue={initialSortOrder}
            required
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-5">
        {questions.map((question, index) => (
          <div
            key={question.key}
            className="rounded-lg border border-gray-200 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900">
                Question {index + 1}
              </p>

              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((current) =>
                      current.filter((item) => item.key !== question.key),
                    )
                  }
                  className="text-sm text-gray-500 hover:text-gray-900"
                >
                  Remove question
                </button>
              )}
            </div>

            <input
              value={question.questionText}
              onChange={(event) =>
                updateQuestion(question.key, { questionText: event.target.value })
              }
              placeholder="Question text"
              className={`${inputClass} mt-3`}
            />

            <div className="mt-3 space-y-2">
              {question.options.map((option) => (
                <div key={option.label} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${question.key}`}
                    checked={question.correctAnswer === option.label}
                    onChange={() =>
                      updateQuestion(question.key, {
                        correctAnswer: option.label,
                      })
                    }
                    aria-label={`Mark option ${option.label} as correct`}
                  />
                  <span className="w-5 text-sm font-medium text-gray-700">
                    {option.label}
                  </span>
                  <input
                    value={option.text}
                    onChange={(event) =>
                      updateOption(question.key, option.label, event.target.value)
                    }
                    placeholder={`Option ${option.label}`}
                    className={`${inputClass} flex-1`}
                  />
                </div>
              ))}
            </div>

            <div className="mt-2 flex gap-4 text-sm">
              {question.options.length < 5 && (
                <button
                  type="button"
                  onClick={() => addOption(question.key)}
                  className="font-medium text-gray-700 hover:text-gray-900"
                >
                  + Add option
                </button>
              )}
              {question.options.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeLastOption(question.key)}
                  className="text-gray-500 hover:text-gray-900"
                >
                  Remove last option
                </button>
              )}
            </div>

            <p className="mt-2 text-xs text-gray-500">
              Select the radio button next to the correct option.
            </p>

            <input
              value={question.explanation}
              onChange={(event) =>
                updateQuestion(question.key, { explanation: event.target.value })
              }
              placeholder="Explanation shown in the review (optional)"
              className={`${inputClass} mt-3`}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setQuestions((current) => [...current, emptyQuestion()])}
          className="text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          + Add question
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
