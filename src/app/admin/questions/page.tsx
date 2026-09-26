import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import QuestionForm from "./QuestionForm";
import { createQuestion } from "./actions";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export default async function QuestionsPage() {
  const [questions, passages] = await Promise.all([
    prisma.question.findMany({
      include: {
        questionGroup: {
          include: {
            passage: {
              include: {
                test: {
                  include: {
                    book: true,
                  },
                },
              },
            },
          },
        },
        options: {
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    }),

    prisma.passage.findMany({
      include: {
        test: {
          include: {
            book: true,
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    }),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          Questions
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage multiple-choice IELTS Reading questions.
        </p>
      </div>

      <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-gray-900">
            Add question
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Create a multiple-choice question with four options.
          </p>
        </div>

        <QuestionForm
          action={createQuestion}
          passages={passages}
          submitLabel="Create question"
        />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Existing questions
          </h2>
        </div>

        <div className="px-6">
          {questions.length === 0 ? (
            <p className="py-8 text-sm text-gray-500">No questions yet.</p>
          ) : (
            <ul>
              {questions.map((question) => (
                <li
                  key={question.id}
                  className="border-b border-gray-100 py-5 last:border-b-0"
                >
                  <div className="mb-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                      {/* {question.questionGroup.questionGroup ? "" : ""} */}
                    </p>

                    <p className="text-sm font-medium text-gray-900">
                      {question.sortOrder}. {question.questionText}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {question.questionGroup.passage.test.book.name} —{" "}
                      {question.questionGroup.passage.test.name} —{" "}
                      {question.questionGroup.passage.title}
                    </p>
                  </div>

                  <div className="space-y-1">
                    {question.options.map((option) => (
                      <p
                        key={option.id}
                        className={`text-sm ${
                          option.isCorrect
                            ? "font-medium text-green-700"
                            : "text-gray-500"
                        }`}
                      >
                        {option.label}. {option.optionText}
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
