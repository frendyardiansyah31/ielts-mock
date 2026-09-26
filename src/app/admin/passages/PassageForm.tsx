"use client";

import { useActionState } from "react";
import type { PassageActionState } from "./actions";

type TestOption = {
  id: number;
  name: string;
  book: {
    name: string;
  };
};

type PassageFormProps = {
  action: (
    previousState: PassageActionState,
    formData: FormData,
  ) => Promise<PassageActionState>;
  tests: TestOption[];
  initialTestId?: number;
  initialTitle?: string;
  initialContent?: string;
  initialSortOrder?: number;
  submitLabel: string;
};

const initialState: PassageActionState = {
  success: false,
  message: "",
};

export default function PassageForm({
  action,
  tests,
  initialTestId,
  initialTitle = "",
  initialContent = "",
  initialSortOrder = 1,
  submitLabel,
}: PassageFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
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
          htmlFor="testId"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Test
        </label>

        <select
          id="testId"
          name="testId"
          defaultValue={initialTestId ?? ""}
          required
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        >
          <option value="" disabled>
            Select a test
          </option>

          {tests.map((test) => (
            <option key={test.id} value={test.id}>
              {test.book.name} — {test.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="title"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Passage title
        </label>

        <input
          id="title"
          name="title"
          defaultValue={initialTitle}
          required
          placeholder="e.g. Urban Farming in Modern Cities"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div>
        <label
          htmlFor="content"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Passage content
        </label>

        <textarea
          id="content"
          name="content"
          rows={16}
          defaultValue={initialContent}
          required
          placeholder="Paste the reading passage here..."
          className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm leading-6 text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div>
        <label
          htmlFor="sortOrder"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Passage order
        </label>

        <input
          id="sortOrder"
          name="sortOrder"
          type="number"
          min="1"
          defaultValue={initialSortOrder}
          required
          className="w-32 rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div className="flex justify-end">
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
