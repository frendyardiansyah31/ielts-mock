"use client";

type MultipleChoiceOption = {
  id: string;
  label: string;
  text: string;
};

type MultipleChoiceData = {
  options: MultipleChoiceOption[];
  correctAnswer: string;
};

type MultipleChoiceEditorProps = {
  data: MultipleChoiceData;
  onChange: (data: MultipleChoiceData) => void;
};

export default function MultipleChoiceEditor({
  data,
  onChange,
}: MultipleChoiceEditorProps) {
  function addOption() {
    const nextIndex = data.options.length;

    const option: MultipleChoiceOption = {
      id: crypto.randomUUID(),
      label: String.fromCharCode(65 + nextIndex),
      text: "",
    };

    onChange({
      ...data,
      options: [...data.options, option],
    });
  }

  function updateOption(id: string, text: string) {
    onChange({
      ...data,
      options: data.options.map((option) =>
        option.id === id
          ? {
              ...option,
              text,
            }
          : option,
      ),
    });
  }

  function removeOption(id: string) {
    const remainingOptions = data.options.filter((option) => option.id !== id);

    onChange({
      ...data,
      options: remainingOptions,
      correctAnswer:
        data.correctAnswer ===
        data.options.find((option) => option.id === id)?.label
          ? ""
          : data.correctAnswer,
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium text-gray-900">Answer options</h3>

        <div className="mt-3 space-y-2">
          {data.options.map((option) => (
            <div key={option.id} className="flex items-center gap-2">
              <span className="w-6 text-sm font-medium text-gray-700">
                {option.label}
              </span>

              <input
                type="text"
                value={option.text}
                onChange={(event) =>
                  updateOption(option.id, event.target.value)
                }
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder={`Option ${option.label}`}
              />

              <button
                type="button"
                onClick={() => removeOption(option.id)}
                className="text-sm text-gray-500 hover:text-gray-900"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addOption}
          className="mt-3 text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          + Add option
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Correct answer
        </label>

        <select
          value={data.correctAnswer}
          onChange={(event) =>
            onChange({
              ...data,
              correctAnswer: event.target.value,
            })
          }
          className="mt-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Select answer</option>

          {data.options.map((option) => (
            <option key={option.id} value={option.label}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
