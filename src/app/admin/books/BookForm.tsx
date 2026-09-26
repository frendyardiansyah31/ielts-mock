"use client";

import { useActionState, useEffect, useState } from "react";
import type { BookActionState } from "./actions";

type BookFormProps = {
  action: (
    previousState: BookActionState,
    formData: FormData,
  ) => Promise<BookActionState>;
  initialName?: string;
  initialDescription?: string;
  submitLabel: string;
};

const initialState: BookActionState = {
  success: false,
  message: "",
};

export default function BookForm({
  action,
  initialName = "",
  initialDescription = "",
  submitLabel,
}: BookFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [visibleMessage, setVisibleMessage] = useState("");

  useEffect(() => {
    if (state.message) {
      setVisibleMessage(state.message);

      if (state.success) {
        const time = setTimeout(() => {
          setVisibleMessage("");
        }, 2000);

        return () => clearTimeout(time);
      }
    }
  }, [state]);

  return (
    // Menggunakan w-full agar form melebar mengisi seluruh area main content yang baru
    <form action={formAction} className="w-full space-y-6">
      {visibleMessage && (
        <div
          className={`rounded-xl border px-5 py-4 text-base font-medium transition-all ${
            state.success
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {visibleMessage}
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="mb-2.5 block text-base font-semibold text-gray-800"
        >
          Name
        </label>

        <input
          id="name"
          name="name"
          defaultValue={initialName}
          required
          placeholder="e.g. Cambridge IELTS 19"
          className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-900 focus:ring-4 focus:ring-gray-900/5"
        />
      </div>

      <div>
        <label
          htmlFor="description"
          className="mb-2.5 block text-base font-semibold text-gray-800"
        >
          Description
        </label>

        <textarea
          id="description"
          name="description"
          rows={6}
          defaultValue={initialDescription}
          placeholder="Short description of this book"
          className="w-full resize-none rounded-xl border border-gray-300 px-4 py-3.5 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-900 focus:ring-4 focus:ring-gray-900/5"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          // PERBAIKAN: Menambahkan padding horizontal px-6 agar tombol lebar seimbang saat loading
          className="w-full sm:w-auto rounded-xl bg-gray-900 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 shadow-sm"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
