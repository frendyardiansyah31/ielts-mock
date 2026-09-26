"use client";

import { useState } from "react";
import { deleteQuestionGroup } from "../actions";

type DeleteQuestionGroupButtonProps = {
  groupId: number;
};

export default function DeleteQuestionGroupButton({
  groupId,
}: DeleteQuestionGroupButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Delete this question group and all of its questions?",
    );

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);

    const result = await deleteQuestionGroup(groupId);

    if (!result.success) {
      window.alert(result.message);
      setIsDeleting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </button>
  );
}
