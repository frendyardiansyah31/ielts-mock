"use client";

import { MAX_TYPED_ANSWER_LENGTH } from "../grading";

// Shared pieces of the IBM Carbon exam design (docs/listening-test-design.html).
export const MONO = "font-[family-name:var(--font-plex-mono)]";

export const SECTION_HEADING =
  "border-b border-[#e0e0e0] pb-1 text-sm font-bold uppercase tracking-wider text-[#161616]";

export const BULLET = (
  <span className={`mr-2 inline-block w-2 ${MONO} text-[#6f6f6f]`}>•</span>
);

export function NumberBadge({ children }: { children: React.ReactNode }) {
  return (
    <span
      className={`border border-[#8d8d8d] bg-[#f4f4f4] px-2 py-1 ${MONO} text-xs font-semibold text-[#161616]`}
    >
      {children}
    </span>
  );
}

type QuestionInputProps = {
  number: number;
  value: string;
  onChange: (value: string) => void;
  widthClass?: string;
};

// Number badge followed by a Carbon text input.
export function QuestionInput({
  number,
  value,
  onChange,
  widthClass = "w-44 md:w-56",
}: QuestionInputProps) {
  return (
    <div className="inline-flex items-center space-x-1.5">
      <NumberBadge>{number}</NumberBadge>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_TYPED_ANSWER_LENGTH}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={`Question ${number}`}
        className={`h-8 ${widthClass} border border-[#8d8d8d] bg-[#f4f4f4] px-2 text-sm text-[#161616] focus:border-transparent focus:bg-white focus:outline-2 focus:-outline-offset-2 focus:outline-[#0f62fe]`}
      />
    </div>
  );
}
