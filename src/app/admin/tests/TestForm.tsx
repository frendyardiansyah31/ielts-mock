"use client";

import { useActionState } from "react";
import type { TestActionState } from "./actions";

type BookOption = {
  id: number;
  name: string;
};

type TestFormProps = {
  action: (
    previousState: TestActionState,
    formData: FormData,
  ) => Promise<TestActionState>;
  books: BookOption[];
  initialBookId?: number;
  initialName?: string;
  initialDescription?: string;
  // Module is chosen when the test is created and cannot change afterwards.
  showModule?: boolean;
  submitLabel: string;
};

const initialState: TestActionState = {
  success: false,
  message: "",
};

export default function TestForm({
  action,
  books,
  initialBookId,
  initialName = "",
  initialDescription = "",
  showModule = false,
  submitLabel,
}: TestFormProps) {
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
          htmlFor="bookId"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Book
        </label>

        <select
          id="bookId"
          name="bookId"
          defaultValue={initialBookId ?? ""}
          required
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        >
          <option value="" disabled>
            Select a book
          </option>

          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.name}
            </option>
          ))}
        </select>
      </div>

      {showModule && (
        <div>
          <label
            htmlFor="module"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Module
          </label>

          <select
            id="module"
            name="module"
            defaultValue="reading"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
          >
            <option value="reading">Reading</option>
            <option value="listening">Listening</option>
          </select>
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Test name
        </label>

        <input
          id="name"
          name="name"
          defaultValue={initialName}
          required
          placeholder="e.g. Reading Test 1"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      <div>
        <label
          htmlFor="description"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Description
        </label>

        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={initialDescription}
          placeholder="Short description of this test"
          className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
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
