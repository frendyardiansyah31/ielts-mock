"use client";

import { useActionState, useState } from "react";
import type { ListeningActionState } from "../admin-actions";
import { MAX_TYPED_ANSWER_LENGTH } from "../grading";
import { hasBrokenBlankMarker, listBlankIds } from "../notes";
import {
  DEFAULT_FORM_WORD_LIMIT,
  MAX_FORM_ALTERNATIVES,
  MAX_NOTE_SECTIONS,
} from "../schemas";

export type ListeningNoteFormSection = {
  key: string;
  heading: string;
  // One bullet per line.
  bulletsText: string;
};

export type ListeningNoteFormAnswer = {
  correctAnswer: string;
  // One alternative per line.
  alternativeAnswers: string;
  explanation: string;
};

type ListeningNoteGroupFormProps = {
  action: (
    previousState: ListeningActionState,
    formData: FormData,
  ) => Promise<ListeningActionState>;
  initialInstructions?: string;
  initialTitle?: string;
  initialWordLimit?: string;
  initialSortOrder?: number;
  initialSections?: ListeningNoteFormSection[];
  // Keyed by the blank id written in the notes, such as "1" for {{1}}.
  initialAnswers?: Record<string, ListeningNoteFormAnswer>;
  submitLabel: string;
};

const initialState: ListeningActionState = { success: false, message: "" };

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900";

const emptyAnswer: ListeningNoteFormAnswer = {
  correctAnswer: "",
  alternativeAnswers: "",
  explanation: "",
};

function emptySection(bulletsText = ""): ListeningNoteFormSection {
  return { key: crypto.randomUUID(), heading: "", bulletsText };
}

export default function ListeningNoteGroupForm({
  action,
  initialInstructions = `Complete the notes below. Write ${DEFAULT_FORM_WORD_LIMIT} for each answer.`,
  initialTitle = "",
  initialWordLimit = DEFAULT_FORM_WORD_LIMIT,
  initialSortOrder = 1,
  initialSections,
  initialAnswers,
  submitLabel,
}: ListeningNoteGroupFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [sections, setSections] = useState<ListeningNoteFormSection[]>(
    () => initialSections ?? [emptySection("Merchants used {{1}} to move goods.")],
  );
  // Kept by blank id, so an answer survives while its marker is being retyped.
  const [answers, setAnswers] = useState<Record<string, ListeningNoteFormAnswer>>(
    () => initialAnswers ?? {},
  );

  const sectionData = sections.map((section) => ({
    heading: section.heading,
    bullets: section.bulletsText.split("\n"),
  }));
  const blankIds = listBlankIds(sectionData);
  const hasBrokenMarker = sectionData.some((section) =>
    section.bullets.some(hasBrokenBlankMarker),
  );

  function updateSection(key: string, changes: Partial<ListeningNoteFormSection>) {
    setSections((current) =>
      current.map((section) =>
        section.key === key ? { ...section, ...changes } : section,
      ),
    );
  }

  function updateAnswer(blankId: string, changes: Partial<ListeningNoteFormAnswer>) {
    setAnswers((current) => ({
      ...current,
      [blankId]: { ...emptyAnswer, ...current[blankId], ...changes },
    }));
  }

  const answersPayload = blankIds.map((blankId) => {
    const answer = { ...emptyAnswer, ...answers[blankId] };

    return {
      blankId,
      correctAnswer: answer.correctAnswer,
      alternativeAnswers: answer.alternativeAnswers.split("\n"),
      explanation: answer.explanation,
    };
  });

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

      <input type="hidden" name="sections" value={JSON.stringify(sectionData)} />
      <input type="hidden" name="answers" value={JSON.stringify(answersPayload)} />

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
            Note title
          </label>
          <input
            name="title"
            defaultValue={initialTitle}
            placeholder="e.g. The early river civilization"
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

      <div className="space-y-4">
        {sections.map((section, index) => (
          <div key={section.key} className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <input
                value={section.heading}
                onChange={(event) =>
                  updateSection(section.key, { heading: event.target.value })
                }
                placeholder={`Section ${index + 1} heading (optional)`}
                aria-label={`Section ${index + 1} heading`}
                maxLength={200}
                className={inputClass}
              />

              {sections.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSections((current) =>
                      current.filter((item) => item.key !== section.key),
                    )
                  }
                  className="shrink-0 text-sm text-gray-500 hover:text-gray-900"
                >
                  Remove section
                </button>
              )}
            </div>

            <textarea
              value={section.bulletsText}
              onChange={(event) =>
                updateSection(section.key, { bulletsText: event.target.value })
              }
              rows={4}
              placeholder={"One bullet per line. Write each blank as {{1}}, {{2}}...\nSettlements grew along the rivers.\nMerchants used {{1}} to move goods."}
              aria-label={`Section ${index + 1} bullets`}
              className={`${inputClass} mt-3 font-mono`}
            />
          </div>
        ))}

        <button
          type="button"
          disabled={sections.length >= MAX_NOTE_SECTIONS}
          onClick={() => setSections((current) => [...current, emptySection()])}
          className="text-sm font-medium text-gray-700 hover:text-gray-900 disabled:opacity-40"
        >
          + Add section
        </button>
      </div>

      {hasBrokenMarker && (
        <p role="alert" className="text-sm text-red-700">
          A blank marker is broken. Write blanks as {"{{1}}"}, {"{{2}}"} with
          no spaces inside the braces.
        </p>
      )}

      <div className="rounded-lg border border-gray-200 p-4">
        <p className="text-sm font-medium text-gray-900">Answers</p>
        <p className="mt-1 text-xs text-gray-500">
          Blanks are found from the markers above, in the order they appear.
          That order is the question order.
        </p>

        {blankIds.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">
            No blanks yet. Add a marker such as {"{{1}}"} to a bullet.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {blankIds.map((blankId, index) => {
              const answer = { ...emptyAnswer, ...answers[blankId] };

              return (
                <div key={`${blankId}-${index}`} className="border-t border-gray-100 pt-4 first:border-t-0 first:pt-0">
                  <p className="text-xs font-semibold text-gray-500">
                    Question {index + 1} · marker {"{{"}
                    {blankId}
                    {"}}"}
                  </p>

                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <input
                      value={answer.correctAnswer}
                      onChange={(event) =>
                        updateAnswer(blankId, { correctAnswer: event.target.value })
                      }
                      maxLength={MAX_TYPED_ANSWER_LENGTH}
                      placeholder="Correct answer"
                      aria-label={`Marker ${blankId} correct answer`}
                      className={inputClass}
                    />
                    <input
                      value={answer.explanation}
                      onChange={(event) =>
                        updateAnswer(blankId, { explanation: event.target.value })
                      }
                      placeholder="Explanation shown in the review (optional)"
                      aria-label={`Marker ${blankId} explanation`}
                      className={inputClass}
                    />
                  </div>

                  <textarea
                    value={answer.alternativeAnswers}
                    onChange={(event) =>
                      updateAnswer(blankId, { alternativeAnswers: event.target.value })
                    }
                    rows={2}
                    placeholder="Other accepted answers, one per line (optional)"
                    aria-label={`Marker ${blankId} alternative answers`}
                    className={`${inputClass} mt-3`}
                  />
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-3 text-xs text-gray-500">
          Alternatives are accepted exactly as written (ignoring case and extra
          spaces), up to {MAX_FORM_ALTERNATIVES} per blank. Hyphens and
          punctuation matter, so list both &quot;AX-8821&quot; and
          &quot;AX8821&quot; if both are fine.
        </p>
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
