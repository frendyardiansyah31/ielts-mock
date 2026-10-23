"use client";

import type { MatchingHeading } from "@/types/passage";

type MatchingHeadingsEditorProps = {
  headings: MatchingHeading[];
  onChange: (headings: MatchingHeading[]) => void;
  title?: string;
  description?: string;
  addLabel?: string;
  labelPlaceholder?: string;
  textPlaceholder?: string;
  defaultLabel?: (index: number) => string;
};

export default function MatchingHeadingsEditor({
  headings,
  onChange,
  title = "Headings",
  description = "Add the headings students can choose from.",
  addLabel = "+ Add Heading",
  labelPlaceholder = "i",
  textPlaceholder = "Heading text",
  defaultLabel = (index) => `h${index + 1}`,
}: MatchingHeadingsEditorProps) {
  function addHeading() {
    onChange([
      ...headings,
      {
        id: crypto.randomUUID(),
        label: defaultLabel(headings.length),
        text: "",
      },
    ]);
  }

  function updateHeading(id: string, field: "label" | "text", value: string) {
    onChange(
      headings.map((heading) =>
        heading.id === id
          ? {
              ...heading,
              [field]: value,
            }
          : heading,
      ),
    );
  }

  function removeHeading(id: string) {
    onChange(headings.filter((heading) => heading.id !== id));
  }

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>

        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>

      <div className="space-y-3">
        {headings.map((heading) => (
          <div key={heading.id} className="flex items-start gap-2">
            <input
              type="text"
              value={heading.label}
              onChange={(event) =>
                updateHeading(heading.id, "label", event.target.value)
              }
              className="w-20 rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder={labelPlaceholder}
            />

            <input
              type="text"
              value={heading.text}
              onChange={(event) =>
                updateHeading(heading.id, "text", event.target.value)
              }
              className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder={textPlaceholder}
            />

            <button
              type="button"
              onClick={() => removeHeading(heading.id)}
              className="rounded-md px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addHeading}
        className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        {addLabel}
      </button>
    </div>
  );
}
