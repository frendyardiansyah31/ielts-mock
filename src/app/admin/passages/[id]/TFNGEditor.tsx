"use client";

type TFNGData = {
  correctAnswer: string;
};

type TFNGEditorProps = {
  data: TFNGData;
  onChange: (data: TFNGData) => void;
};

const answers = ["TRUE", "FALSE", "NOT GIVEN"];

export default function TFNGEditor({ data, onChange }: TFNGEditorProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">
        Correct answer
      </label>

      <div className="mt-2 space-y-2">
        {answers.map((answer) => (
          <label
            key={answer}
            className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
          >
            <input
              type="radio"
              name="tfng-correct-answer"
              value={answer}
              checked={data.correctAnswer === answer}
              onChange={() =>
                onChange({
                  correctAnswer: answer,
                })
              }
            />

            <span>{answer}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
