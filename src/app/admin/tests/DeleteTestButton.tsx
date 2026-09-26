"use client";

import { useState } from "react";
import { deleteTest } from "./actions";

type DeleteTestButtonProps = {
  id: number;
};

export default function DeleteTestButton({ id }: DeleteTestButtonProps) {
  const [isPending, setIsPending] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this test?",
    );

    if (!confirmed) {
      return;
    }

    setIsPending(true);

    await deleteTest(id);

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
