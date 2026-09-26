"use client";

import { useState } from "react";
import { deletePassage } from "./actions";

type DeletePassageButtonProps = {
  id: number;
};

export default function DeletePassageButton({ id }: DeletePassageButtonProps) {
  const [isPending, setIsPending] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this passage?",
    );

    if (!confirmed) {
      return;
    }

    setIsPending(true);

    await deletePassage(id);

    setIsPending(false);
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="text-sm font-medium text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isPending ? "Deleting..." : "Delete"}
    </button>
  );
}
