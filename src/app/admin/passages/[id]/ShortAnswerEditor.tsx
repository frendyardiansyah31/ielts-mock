"use client";

import { useState } from "react";

type ShortAnswerData = {
  correctAnswer: string;
  alternativeAnswers: string[];
};

type ShortAnswerEditorProps = {
  data: ShortAnswerData;
  onChange: (data: ShortAnswerData) => void;
};

export default function ShortAnswerEditor({
  data,
  onChange,
}: ShortAnswerEditorProps) {
  // Alternatives are edited as comma-separated text and stored as a list.
  const [alternativesText, setAlternativesText] = useState(() =>
    data.alternativeAnswers.join(", "),
  );

  function updateAlternatives(text: string) {
    setAlternativesText(text);

    onChange({
      ...data,
      alternativeAnswers: text
        .split(",")
        .map((answer) => answer.trim())
        .filter(Boolean),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Correct answer
        </label>

        <input
          type="text"
          value={data.correctAnswer}
          onChange={(event) =>
            onChange({ ...data, correctAnswer: event.target.value })
          }
          placeholder="e.g. local river network"
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Alternative answers
        </label>

        <input
          type="text"
          value={alternativesText}
          onChange={(event) => updateAlternatives(event.target.value)}
          placeholder="comma, separated"
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />

        <p className="mt-1 text-xs text-gray-500">
          Matching ignores case and extra spaces.
        </p>
      </div>
    </div>
  );
}
