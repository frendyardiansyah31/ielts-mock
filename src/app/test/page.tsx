export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function TestListPage() {
  const tests = await prisma.test.findMany({
    include: {
      book: true,
      listeningSections: {
        include: {
          questionGroups: {
            include: { _count: { select: { questions: true } } },
          },
        },
      },
      passages: {
        include: {
          questionGroups: {
            include: {
              _count: {
                select: {
                  questions: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      id: "asc",
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-gray-500">IELTS Mock</p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          Practice Tests
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Choose a test to begin your IELTS practice.
        </p>
      </div>

      {tests.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <p className="text-sm text-gray-500">No tests are available yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tests.map((test) => {
            const isListening = test.module === "listening";
            const parts = isListening ? test.listeningSections : test.passages;
            const passageCount = parts.length;

            const questionCount = parts.reduce(
              (total, part) =>
                total +
                part.questionGroups.reduce(
                  (groupTotal, group) => groupTotal + group._count.questions,
                  0,
                ),
              0,
            );

            return (
              <div
                key={test.id}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <p className="text-sm text-gray-500">{test.book.name}</p>

                <h2 className="mt-1 text-lg font-semibold text-gray-900">
                  {test.name}
                </h2>

                {test.description && (
                  <p className="mt-2 text-sm text-gray-600">
                    {test.description}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    {passageCount} {isListening ? "section" : "passage"}
                    {passageCount !== 1 ? "s" : ""} · {questionCount} question
                    {questionCount !== 1 ? "s" : ""}
                  </p>

                  <Link
                    href={`/test/${test.id}`}
                    className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                  >
                    Start Test
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
