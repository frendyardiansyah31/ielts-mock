"use client";

import { useActionState, useState } from "react";
import type { ListeningActionState } from "../admin-actions";
import { MAX_MATCHING_OPTIONS, MIN_MATCHING_OPTIONS } from "../schemas";

export type ListeningMatchingFormItem = {
  key: string;
  text: string;
  correctAnswer: string;
  explanation: string;
};

type ListeningMatchingGroupFormProps = {
  action: (
    previousState: ListeningActionState,
    formData: FormData,
  ) => Promise<ListeningActionState>;
  initialInstructions?: string;
  initialOptionsTitle?: string;
  initialAllowReuse?: boolean;
  initialSortOrder?: number;
  initialOptions?: { label: string; text: string }[];
  initialItems?: ListeningMatchingFormItem[];
  submitLabel: string;
};

const initialState: ListeningActionState = { success: false, message: "" };

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900";

function emptyItem(): ListeningMatchingFormItem {
  return {
    key: crypto.randomUUID(),
    text: "",
    correctAnswer: "",
    explanation: "",
  };
}

export default function ListeningMatchingGroupForm({
  action,
  initialInstructions = "Choose the correct letter next to each question.",
  initialOptionsTitle = "",
  initialAllowReuse = false,
  initialSortOrder = 1,
  initialOptions,
  initialItems,
  submitLabel,
}: ListeningMatchingGroupFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [options, setOptions] = useState(
    () =>
      initialOptions ??
      ["A", "B", "C", "D"].map((label) => ({ label, text: "" })),
  );
  const [items, setItems] = useState<ListeningMatchingFormItem[]>(
    () => initialItems ?? [emptyItem()],
  );

  function updateItem(key: string, changes: Partial<ListeningMatchingFormItem>) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    );
  }

  function addOption() {
    setOptions((current) =>
      current.length < MAX_MATCHING_OPTIONS
        ? [...current, { label: String.fromCharCode(65 + current.length), text: "" }]
        : current,
    );
  }

  // Removes the last option so labels stay A, B, C... without gaps. Items that
  // pointed at it lose their key and must be set again.
  function removeLastOption() {
    if (options.length <= MIN_MATCHING_OPTIONS) return;

    const removed = options[options.length - 1].label;

    setOptions((current) => current.slice(0, -1));
    setItems((current) =>
      current.map((item) =>
        item.correctAnswer === removed ? { ...item, correctAnswer: "" } : item,
      ),
    );
  }

  const itemsPayload = items.map((item) => ({
    text: item.text,
    correctAnswer: item.correctAnswer,
    explanation: item.explanation,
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

      <input type="hidden" name="options" value={JSON.stringify(options)} />
      <input type="hidden" name="items" value={JSON.stringify(itemsPayload)} />

      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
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

      <div className="rounded-lg border border-gray-200 p-4">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Options list title (optional)
        </label>
        <input
          name="optionsTitle"
          defaultValue={initialOptionsTitle}
          placeholder="Facilities"
          className={inputClass}
        />

        <div className="mt-4 space-y-2">
          {options.map((option) => (
            <div key={option.label} className="flex items-center gap-2">
              <span className="w-5 text-sm font-medium text-gray-700">
                {option.label}
              </span>
              <input
                value={option.text}
                onChange={(event) =>
                  setOptions((current) =>
                    current.map((item) =>
                      item.label === option.label
                        ? { ...item, text: event.target.value }
                        : item,
                    ),
                  )
                }
                placeholder={`Option ${option.label}`}
                className={`${inputClass} flex-1`}
              />
            </div>
          ))}
        </div>

        <div className="mt-2 flex gap-4 text-sm">
          {options.length < MAX_MATCHING_OPTIONS && (
            <button
              type="button"
              onClick={addOption}
              className="font-medium text-gray-700 hover:text-gray-900"
            >
              + Add option
            </button>
          )}
          {options.length > MIN_MATCHING_OPTIONS && (
            <button
              type="button"
              onClick={removeLastOption}
              className="text-gray-500 hover:text-gray-900"
            >
              Remove last option
            </button>
          )}
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            name="allowReuse"
            defaultChecked={initialAllowReuse}
          />
          Allow an option to be used more than once
        </label>
      </div>

      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={item.key} className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900">Item {index + 1}</p>

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setItems((current) =>
                      current.filter((other) => other.key !== item.key),
                    )
                  }
                  className="text-sm text-gray-500 hover:text-gray-900"
                >
                  Remove item
                </button>
              )}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem]">
              <input
                value={item.text}
                onChange={(event) => updateItem(item.key, { text: event.target.value })}
                placeholder="Item text, for example James"
                className={inputClass}
              />

              <select
                value={item.correctAnswer}
                onChange={(event) =>
                  updateItem(item.key, { correctAnswer: event.target.value })
                }
                aria-label={`Correct option for item ${index + 1}`}
                className={inputClass}
              >
                <option value="">Correct option</option>
                {options.map((option) => (
                  <option key={option.label} value={option.label}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <input
              value={item.explanation}
              onChange={(event) =>
                updateItem(item.key, { explanation: event.target.value })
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
          onClick={() => setItems((current) => [...current, emptyItem()])}
          className="text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          + Add item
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
