export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";

export default async function AttemptsPage() {
  const attempts = await prisma.attempt.findMany({
    include: {
      test: { include: { book: true } },
    },
    orderBy: { id: "desc" },
  });

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          Attempts
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Review student attempts and their results.
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="px-6">
          {attempts.length === 0 ? (
            <p className="py-8 text-sm text-gray-500">No attempts yet.</p>
          ) : (
            <ul>
              {attempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className="flex items-center justify-between border-b border-gray-100 py-4 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      #{attempt.id} · {attempt.test.name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {attempt.test.book.name} ·{" "}
                      {attempt.startedAt.toLocaleString("en-GB")}
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      {attempt.submittedAt
                        ? `Score ${attempt.score ?? "-"} / ${
                            attempt.totalQuestions ?? "-"
                          } · Band ${attempt.bandScore ?? "n/a"}`
                        : "Not submitted"}
                    </p>
                  </div>

                  {attempt.submittedAt && (
                    <a
                      href={`/test/${attempt.testId}/attempt/${attempt.id}/result`}
                      className="text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                      Result
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
