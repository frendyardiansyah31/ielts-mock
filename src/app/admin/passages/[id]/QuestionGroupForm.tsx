"use client";

import { useActionState, useState } from "react";
import type { QuestionGroupActionState } from "../actions";
import QuestionGroupEditor, {
  createEmptyQuestion,
  type QuestionDraft,
} from "./QuestionGroupEditor";

type QuestionGroupFormProps = {
  action: (
    previousState: QuestionGroupActionState,
    formData: FormData,
  ) => Promise<QuestionGroupActionState>;
  submitLabel: string;
  initialQuestions?: QuestionDraft[];
  initialInstructions?: string;
  initialSortOrder?: number;
};

const initialState: QuestionGroupActionState = {
  success: false,
  message: "",
};

export default function QuestionGroupForm({
  action,
  submitLabel,
  initialQuestions,
  initialInstructions,
  initialSortOrder,
}: QuestionGroupFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [questions, setQuestions] = useState<QuestionDraft[]>(
    initialQuestions ?? [createEmptyQuestion()],
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label
          htmlFor="type"
          className="block text-sm font-medium text-gray-700"
        >
          Question type
        </label>

        <select
          id="type"
          name="type"
          defaultValue="multiple_choice"
          disabled
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="multiple_choice">Multiple Choice</option>
        </select>

        <input type="hidden" name="type" value="multiple_choice" />
      </div>

      <div>
        <label
          htmlFor="instructions"
          className="block text-sm font-medium text-gray-700"
        >
          Instructions
        </label>

        <textarea
          id="instructions"
          name="instructions"
          rows={3}
          defaultValue={initialInstructions}
          placeholder="Choose the correct letter, A, B, C or D."
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label
          htmlFor="sortOrder"
          className="block text-sm font-medium text-gray-700"
        >
          Group order
        </label>

        <input
          id="sortOrder"
          name="sortOrder"
          type="number"
          min="1"
          defaultValue={initialSortOrder ?? 1}
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <div className="mb-3">
          <h2 className="text-sm font-medium text-gray-700">Questions</h2>

          <p className="mt-1 text-sm text-gray-500">
            Add the questions that belong to this group.
          </p>
        </div>

        <QuestionGroupEditor
          type="multiple_choice"
          questions={questions}
          onChange={setQuestions}
        />
      </div>

      <input type="hidden" name="questions" value={JSON.stringify(questions)} />

      {state.message && (
        <p
          className={`text-sm ${
            state.success ? "text-green-600" : "text-red-600"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Creating..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
