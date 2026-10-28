import type { ListeningResult } from "../queries";

type ListeningResultViewProps = {
  result: ListeningResult;
};

export default function ListeningResultView({ result }: ListeningResultViewProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <p className="text-sm text-gray-500">{result.bookName}</p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          {result.testName}
        </h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Score</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {result.score}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Total Questions</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {result.totalQuestions}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Band Score</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {result.bandScore ?? "-"}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-200 pt-8">
          <h2 className="text-lg font-semibold text-gray-900">Review Answers</h2>

          <div className="mt-6 space-y-6">
            {result.questions.map((question) => {
              const isTyped = question.acceptedAnswers.length > 0;
              const selected = question.options.find(
                (option) => option.label === question.answer,
              );
              const correct = question.options.find((option) => option.isCorrect);
              const [mainAnswer, ...otherAnswers] = question.acceptedAnswers;
              const pickedLabels = question.answer ? question.answer.split(",") : [];
              const range =
                question.numberEnd > question.number
                  ? `${question.number}–${question.numberEnd}`
                  : String(question.number);

              return (
                <div
                  key={question.id}
                  className={`rounded-lg border p-4 ${
                    question.isCorrect
                      ? "border-green-200 bg-green-50"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  <p className="text-xs text-gray-500">{question.sectionTitle}</p>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {range}. {question.text}
                  </p>

                  <p className="mt-3 text-sm text-gray-700">
                    <span className="font-medium">Your answer:</span>{" "}
                    {question.multiple
                      ? pickedLabels.length > 0
                        ? question.options
                            .filter((option) => pickedLabels.includes(option.label))
                            .map((option) => `${option.label}. ${option.text}`)
                            .join("; ")
                        : "Not answered"
                      : isTyped
                      ? question.answer || "Not answered"
                      : selected
                        ? `${selected.label}. ${selected.text}`
                        : "Not answered"}
                  </p>

                  <p className="mt-1 text-sm text-gray-700">
                    <span className="font-medium">Correct answer:</span>{" "}
                    {question.multiple
                      ? question.options
                          .filter((option) => option.isCorrect)
                          .map((option) => `${option.label}. ${option.text}`)
                          .join("; ")
                      : isTyped
                      ? mainAnswer
                      : correct
                        ? `${correct.label}. ${correct.text}`
                        : "-"}
                  </p>

                  {question.multiple && (
                    <p className="mt-1 text-sm text-gray-700">
                      <span className="font-medium">Marks:</span>{" "}
                      {question.marks} of {question.maxMarks}
                    </p>
                  )}

                  {otherAnswers.length > 0 && (
                    <p className="mt-1 text-sm text-gray-700">
                      <span className="font-medium">Also accepted:</span>{" "}
                      {otherAnswers.join(", ")}
                    </p>
                  )}

                  {question.explanation && (
                    <p className="mt-2 text-sm text-gray-600">
                      {question.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
