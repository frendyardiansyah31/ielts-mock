"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import type { QuestionGroupActionState } from "../actions";
import QuestionGroupEditor, {
  createEmptyQuestion,
  type QuestionDraft,
} from "./QuestionGroupEditor";
import type { MatchingHeading, PassageBlock } from "@/types/passage";
import {
  MATCHING_INFORMATION_TYPE,
  SENTENCE_COMPLETION_TYPE,
  SHORT_ANSWER_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SUMMARY_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

type QuestionGroupFormProps = {
  action: (
    previousState: QuestionGroupActionState,
    formData: FormData,
  ) => Promise<QuestionGroupActionState>;
  submitLabel: string;
  initialQuestions?: QuestionDraft[];
  initialInstructions?: string;
  initialSortOrder?: number;
  type: string;
  initialHeadings?: MatchingHeading[];
  initialPassageBlocks?: PassageBlock[];
  initialAllowReuse?: boolean;
  initialTemplateText?: string;
  cancelHref?: string;
  onSuccess?: () => void;
  initialWordBank?: MatchingHeading[];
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
  type: initialType,
  initialHeadings,
  initialPassageBlocks,
  initialAllowReuse,
  initialTemplateText,
  initialWordBank,
  cancelHref,
  onSuccess,
}: QuestionGroupFormProps) {
  const [state, formAction] = useActionState(action, initialState);
  const [isPending, startTransition] = useTransition();

  // The "Add" form starts with no type; the select shows Multiple Choice first.
  const [type, setType] = useState(initialType || "multiple_choice");

  const [questions, setQuestions] = useState<QuestionDraft[]>(
    initialQuestions ?? [createEmptyQuestion(initialType || "multiple_choice")],
  );

  const [headings, setHeadings] = useState<MatchingHeading[]>(
    initialHeadings ?? [],
  );

  const [allowReuse, setAllowReuse] = useState(initialAllowReuse ?? true);

  const [templateText, setTemplateText] = useState(initialTemplateText ?? "");

  const [wordBank, setWordBank] = useState<MatchingHeading[]>(
    initialWordBank ?? [],
  );

  useEffect(() => {
    if (state.success) {
      onSuccess?.();
    }
  }, [state, onSuccess]);

  // Submit manually: a `<form action>` makes React reset every uncontrolled
  // field (instructions, group order) and the type select after each submit,
  // so a validation error would wipe what the admin typed.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    startTransition(() => formAction(formData));
  }

  function handleTypeChange(newType: string) {
    setType(newType);

    // Word banks are normally single-use; headings default to reusable.
    setAllowReuse(newType !== SUMMARY_COMPLETION_TYPE);

    setQuestions([createEmptyQuestion(newType)]);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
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
          value={type}
          onChange={(event) => handleTypeChange(event.target.value)}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="multiple_choice">Multiple Choice</option>
          <option value="tfng">True / False / Not Given</option>
          <option value="matching_headings">Matching Headings</option>
          <option value={MATCHING_INFORMATION_TYPE}>
            Matching Information
          </option>
          <option value={SUMMARY_COMPLETION_TYPE}>
            Summary Completion (Word Bank)
          </option>
          <option value={SUMMARY_COMPLETION_TEXT_TYPE}>
            Summary Completion (Typed Answer)
          </option>
          <option value={SHORT_ANSWER_TYPE}>Short Answer</option>
          <option value={SENTENCE_COMPLETION_TYPE}>Sentence Completion</option>
        </select>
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
          placeholder={
            type === "tfng"
              ? "Do the following statements agree with the information given in the passage?"
              : type === SUMMARY_COMPLETION_TYPE
                ? "Choose the correct letter from A-H"
                : type === SUMMARY_COMPLETION_TEXT_TYPE
                  ? "Write NO MORE THAN TWO WORDS from the passage for each answer."
                  : type === MATCHING_INFORMATION_TYPE
                    ? "Which paragraph contains the following information? You may use any letter more than once."
                    : type === SENTENCE_COMPLETION_TYPE
                    ? "Complete the sentences below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer."
                    : type === SHORT_ANSWER_TYPE
                    ? "Answer the questions below. Choose NO MORE THAN THREE WORDS AND/OR A NUMBER from the passage for each answer."
                    : "Choose the correct letter, A, B, C or D."
          }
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

      {(type === "matching_headings" ||
        type === MATCHING_INFORMATION_TYPE ||
        type === SUMMARY_COMPLETION_TYPE) && (
        <div className="rounded-lg border border-gray-200 p-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={allowReuse}
              onChange={(event) => setAllowReuse(event.target.checked)}
              className="mt-1"
            />

            <span>
              <span className="block text-sm font-medium text-gray-700">
                {type === SUMMARY_COMPLETION_TYPE
                  ? "Allow words to be reused"
                  : type === MATCHING_INFORMATION_TYPE
                    ? "Allow paragraph letters to be reused"
                    : "Allow headings to be reused"}
              </span>

              <span className="mt-1 block text-sm text-gray-500">
                When enabled, students can select the same{" "}
                {type === SUMMARY_COMPLETION_TYPE ? "word" : "heading"} for
                multiple questions in this group. Disable this for exercises
                where each one can only be used once.
              </span>
            </span>
          </label>
        </div>
      )}

      <div>
        <div className="mb-3">
          <h2 className="text-sm font-medium text-gray-700">Questions</h2>

          <p className="mt-1 text-sm text-gray-500">
            Add the questions that belong to this group.
          </p>
        </div>

        <QuestionGroupEditor
          type={type}
          questions={questions}
          onChange={setQuestions}
          headings={headings}
          onHeadingsChange={setHeadings}
          templateText={templateText}
          onTemplateTextChange={setTemplateText}
          wordBank={wordBank}
          onWordBankChange={setWordBank}
          passageBlocks={initialPassageBlocks ?? []}
        />
      </div>

      <input type="hidden" name="questions" value={JSON.stringify(questions)} />

      <input type="hidden" name="headings" value={JSON.stringify(headings)} />

      <input type="hidden" name="templateText" value={templateText} />

      <input type="hidden" name="wordBank" value={JSON.stringify(wordBank)} />

      <input type="hidden" name="allowReuse" value={String(allowReuse)} />

      {state.message && (
        <p
          className={`text-sm ${
            state.success ? "text-green-600" : "text-red-600"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="flex justify-end gap-3">
        {cancelHref && (
          <Link
            href={cancelHref}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
        )}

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
