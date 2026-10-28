"use client";

import { useActionState } from "react";
import type { ListeningActionState } from "../admin-actions";

type ListeningSectionFormProps = {
  action: (
    previousState: ListeningActionState,
    formData: FormData,
  ) => Promise<ListeningActionState>;
  initialTitle?: string;
  initialAudioUrl?: string;
  initialDurationSeconds?: number | null;
  initialSortOrder?: number;
  submitLabel: string;
};

const initialState: ListeningActionState = { success: false, message: "" };

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10";
const labelClass = "mb-2 block text-sm font-medium text-gray-700";

export default function ListeningSectionForm({
  action,
  initialTitle = "",
  initialAudioUrl = "",
  initialDurationSeconds = null,
  initialSortOrder = 1,
  submitLabel,
}: ListeningSectionFormProps) {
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
        <label htmlFor="title" className={labelClass}>
          Section title
        </label>
        <input
          id="title"
          name="title"
          defaultValue={initialTitle}
          required
          placeholder="e.g. Section 1"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="audioUrl" className={labelClass}>
          Audio URL
        </label>
        <input
          id="audioUrl"
          name="audioUrl"
          defaultValue={initialAudioUrl}
          required
          placeholder="https://cdn.example.com/section1.mp3 or /audio/section1.mp3"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-gray-500">
          Link to an uploaded audio file. Files under <code>public/</code> can
          use a path such as <code>/audio/section1.mp3</code>.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="audioDurationSeconds" className={labelClass}>
            Audio length (seconds, optional)
          </label>
          <input
            id="audioDurationSeconds"
            name="audioDurationSeconds"
            type="number"
            min={1}
            defaultValue={initialDurationSeconds ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="sortOrder" className={labelClass}>
            Section order
          </label>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            min={1}
            defaultValue={initialSortOrder}
            required
            className={inputClass}
          />
        </div>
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
