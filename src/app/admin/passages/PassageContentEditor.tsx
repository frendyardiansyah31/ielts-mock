"use client";

import type { PassageBlock } from "@/types/passage";

type PassageContentEditorProps = {
  blocks: PassageBlock[];
  onChange: (blocks: PassageBlock[]) => void;
};

export default function PassageContentEditor({
  blocks,
  onChange,
}: PassageContentEditorProps) {
  function addBlock() {
    const nextLabel = String.fromCharCode(65 + blocks.length);

    onChange([
      ...blocks,
      {
        id: crypto.randomUUID(),
        label: nextLabel,
        content: "",
      },
    ]);
  }

  function updateBlock(id: string, updates: Partial<PassageBlock>) {
    onChange(
      blocks.map((block) =>
        block.id === id
          ? {
              ...block,
              ...updates,
            }
          : block,
      ),
    );
  }

  function removeBlock(id: string) {
    onChange(blocks.filter((block) => block.id !== id));
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => (
        <div
          key={block.id}
          className="rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-900">
                Block {index + 1}
              </span>

              <input
                value={block.label}
                onChange={(event) =>
                  updateBlock(block.id, {
                    label: event.target.value.toUpperCase(),
                  })
                }
                maxLength={1}
                className="w-12 rounded-md border border-gray-300 bg-white px-2 py-1 text-center text-sm font-semibold"
              />
            </div>

            <button
              type="button"
              onClick={() => removeBlock(block.id)}
              className="text-sm text-gray-500 hover:text-red-600"
            >
              Remove
            </button>
          </div>

          <textarea
            value={block.content}
            onChange={(event) =>
              updateBlock(block.id, {
                content: event.target.value,
              })
            }
            rows={8}
            placeholder="Enter the content of this passage block..."
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm leading-6"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={addBlock}
        className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        + Add Passage Block
      </button>
    </div>
  );
}
