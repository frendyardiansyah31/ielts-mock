"use client";

import { useState } from "react";
import QuestionGroupForm from "./QuestionGroupForm";
import type { QuestionGroupActionState } from "../actions";

type AddQuestionGroupProps = {
  action: (
    previousState: QuestionGroupActionState,
    formData: FormData,
  ) => Promise<QuestionGroupActionState>;
};

export default function AddQuestionGroup({ action }: AddQuestionGroupProps) {
  const [isAdding, setIsAdding] = useState(false);

  if (!isAdding) {
    return (
      <button
        type="button"
        onClick={() => setIsAdding(true)}
        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        + Add Question Group
      </button>
    );
  }

  return (
    <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-5">
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-gray-900">
          New Question Group
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          Create the group before adding questions.
        </p>
      </div>

      <QuestionGroupForm
        action={action}
        submitLabel="Create Group"
        type={""}
        onSuccess={() => setIsAdding(false)}
      />

      <button
        type="button"
        onClick={() => setIsAdding(false)}
        className="mt-3 text-sm text-gray-500 hover:text-gray-900"
      >
        Cancel
      </button>
    </div>
  );
}
