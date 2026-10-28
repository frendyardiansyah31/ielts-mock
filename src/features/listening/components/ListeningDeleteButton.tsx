"use client";

import { useState } from "react";
import type { ListeningActionState } from "../admin-actions";

type ListeningDeleteButtonProps = {
  action: () => Promise<ListeningActionState>;
  confirmMessage: string;
};

export default function ListeningDeleteButton({
  action,
  confirmMessage,
}: ListeningDeleteButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm(confirmMessage)) {
      return;
    }

    setIsDeleting(true);

    const result = await action();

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
