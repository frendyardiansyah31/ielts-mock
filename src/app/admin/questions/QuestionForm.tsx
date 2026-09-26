"use client";

import { useActionState } from "react";
import type { QuestionActionState } from "./actions";

type PassageOption = {
  id: number;
  title: string;
  test: {
    name: string;
    book: {
      name: string;
    };
  };
};

type QuestionFormProps = {
  action: (
    previousState: QuestionActionState,
    formData: FormData,
  ) => Promise<QuestionActionState>;
  passages: PassageOption[];
  submitLabel: string;
};

const initialState: QuestionActionState = {
  success: false,
  message: "",
};

export default function QuestionForm({
  action,
  passages,
  submitLabel,
}: QuestionFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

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

      <div>
        <label
          htmlFor="passageId"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Passage
        </label>

        <select
          id="passageId"
          name="passageId"
          required
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        >
          <option value="" disabled>
            Select a passage
          </option>

          {passages.map((passage) => (
            <option key={passage.id} value={passage.id}>
              {passage.test.book.name} — {passage.test.name} — {passage.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="questionText"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Question
        </label>

        <textarea
          id="questionText"
          name="questionText"
          rows={4}
          required
          placeholder="Enter the question..."
          className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm leading-6 outline-none placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div>
        <label
          htmlFor="option_A"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Options
        </label>

        <div className="space-y-3">
          {["A", "B", "C", "D"].map((label) => (
            <div key={label} className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-sm font-semibold text-gray-700">
                {label}
              </div>

              <input
                id={`option_${label}`}
                name={`option_${label}`}
                required
                placeholder={`Option ${label}`}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="correctAnswer"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Correct answer
        </label>

        <select
          id="correctAnswer"
          name="correctAnswer"
          required
          defaultValue=""
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        >
          <option value="" disabled>
            Select correct answer
          </option>

          <option value="A">A</option>
          <option value="B">B</option>
          <option value="C">C</option>
          <option value="D">D</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="explanation"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Explanation
        </label>

        <textarea
          id="explanation"
          name="explanation"
          rows={4}
          placeholder="Explain why the answer is correct..."
          className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm leading-6 outline-none placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div>
        <label
          htmlFor="sortOrder"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Question order
        </label>

        <input
          id="sortOrder"
          name="sortOrder"
          type="number"
          min="1"
          defaultValue="1"
          required
          className="w-32 rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
