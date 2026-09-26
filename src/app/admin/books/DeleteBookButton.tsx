"use client";

import { deleteBook } from "./actions";
import { useState } from "react";

type DeleteBookButtonProps = {
  id: number;
};

export default function DeleteBookButton({ id }: DeleteBookButtonProps) {
  const [message, setMessage] = useState<string>("");
  const [isPending, setIsPending] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this book?",
    );

    if (!confirmed) {
      return;
    }

    setIsPending(true);
    setMessage("");

    const result = await deleteBook(id);

    setIsPending(false);
    setSuccess(result.success);
    setMessage(result.message);
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="text-sm font-medium text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>

      {message && (
        <span
          className={`text-sm ${success ? "text-green-600" : "text-red-600"}`}
        >
          {message}
        </span>
      )}
    </div>
  );
}
