"use client";

import { useActionState, useState } from "react";
import type { ListeningActionState } from "../admin-actions";
import { MAX_TYPED_ANSWER_LENGTH } from "../grading";
import {
  DEFAULT_FORM_WORD_LIMIT,
  MAX_FORM_ALTERNATIVES,
  MAX_FORM_FIELDS,
} from "../schemas";

export type ListeningFormGroupFormField = {
  key: string;
  fieldLabel: string;
  correctAnswer: string;
  // One alternative per line in the textarea.
  alternativeAnswers: string;
  explanation: string;
};

type ListeningFormGroupFormProps = {
  action: (
    previousState: ListeningActionState,
    formData: FormData,
  ) => Promise<ListeningActionState>;
  initialInstructions?: string;
  initialFormTitle?: string;
  initialWordLimit?: string;
  initialSortOrder?: number;
  initialFields?: ListeningFormGroupFormField[];
  submitLabel: string;
};

const initialState: ListeningActionState = { success: false, message: "" };

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900";

function emptyField(): ListeningFormGroupFormField {
  return {
    key: crypto.randomUUID(),
    fieldLabel: "",
    correctAnswer: "",
    alternativeAnswers: "",
    explanation: "",
  };
}

export default function ListeningFormGroupForm({
  action,
  initialInstructions = `Complete the form below. Write ${DEFAULT_FORM_WORD_LIMIT} for each answer.`,
  initialFormTitle = "",
  initialWordLimit = DEFAULT_FORM_WORD_LIMIT,
  initialSortOrder = 1,
  initialFields,
  submitLabel,
}: ListeningFormGroupFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [fields, setFields] = useState<ListeningFormGroupFormField[]>(
    () => initialFields ?? [emptyField()],
  );

  function updateField(
    key: string,
    changes: Partial<ListeningFormGroupFormField>,
  ) {
    setFields((current) =>
      current.map((field) =>
        field.key === key ? { ...field, ...changes } : field,
      ),
    );
  }

  const payload = fields.map((field) => ({
    fieldLabel: field.fieldLabel,
    correctAnswer: field.correctAnswer,
    alternativeAnswers: field.alternativeAnswers.split("\n"),
    explanation: field.explanation,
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

      <input type="hidden" name="fields" value={JSON.stringify(payload)} />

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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Form title
          </label>
          <input
            name="formTitle"
            defaultValue={initialFormTitle}
            placeholder="e.g. Accommodation enquiry form"
            required
            maxLength={200}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Word limit
          </label>
          <input
            name="wordLimit"
            defaultValue={initialWordLimit}
            required
            maxLength={200}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-5">
        {fields.map((field, index) => (
          <div key={field.key} className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900">
                Field {index + 1}
              </p>

              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setFields((current) =>
                      current.filter((item) => item.key !== field.key),
                    )
                  }
                  className="text-sm text-gray-500 hover:text-gray-900"
                >
                  Remove field
                </button>
              )}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                value={field.fieldLabel}
                onChange={(event) =>
                  updateField(field.key, { fieldLabel: event.target.value })
                }
                placeholder="Field label, e.g. Customer name"
                aria-label={`Field ${index + 1} label`}
                className={inputClass}
              />
              <input
                value={field.correctAnswer}
                onChange={(event) =>
                  updateField(field.key, { correctAnswer: event.target.value })
                }
                maxLength={MAX_TYPED_ANSWER_LENGTH}
                placeholder="Correct answer"
                aria-label={`Field ${index + 1} correct answer`}
                className={inputClass}
              />
            </div>

            <textarea
              value={field.alternativeAnswers}
              onChange={(event) =>
                updateField(field.key, { alternativeAnswers: event.target.value })
              }
              rows={2}
              placeholder="Other accepted answers, one per line (optional)"
              aria-label={`Field ${index + 1} alternative answers`}
              className={`${inputClass} mt-3`}
            />
            <p className="mt-1 text-xs text-gray-500">
              Alternatives are accepted exactly as written (ignoring case and
              extra spaces). Up to {MAX_FORM_ALTERNATIVES} per field. Hyphens
              and punctuation matter, so list both &quot;AX-8821&quot; and
              &quot;AX8821&quot; if both are fine.
            </p>

            <input
              value={field.explanation}
              onChange={(event) =>
                updateField(field.key, { explanation: event.target.value })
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
          disabled={fields.length >= MAX_FORM_FIELDS}
          onClick={() => setFields((current) => [...current, emptyField()])}
          className="text-sm font-medium text-gray-700 hover:text-gray-900 disabled:opacity-40"
        >
          + Add field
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
