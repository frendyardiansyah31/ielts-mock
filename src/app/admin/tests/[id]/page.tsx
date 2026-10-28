import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import TestForm from "../TestForm";
import { updateTest } from "../actions";
import ListeningSectionsPanel from "@/features/listening/components/ListeningSectionsPanel";

type TestPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function TestDetailPage({ params }: TestPageProps) {
  const { id } = await params;

  const testId = Number(id);

  if (Number.isNaN(testId)) {
    notFound();
  }

  const [test, books] = await Promise.all([
    prisma.test.findUnique({
      where: {
        id: testId,
      },
      include: {
        listeningSections: {
          orderBy: { sortOrder: "asc" },
          include: {
            questionGroups: {
              include: { _count: { select: { questions: true } } },
            },
          },
        },
        passages: {
          orderBy: { sortOrder: "asc" },
          include: {
            questionGroups: {
              include: { _count: { select: { questions: true } } },
            },
          },
        },
      },
    }),

    prisma.book.findMany({
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  if (!test) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-gray-500">Admin / Tests / Edit</p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          Edit test
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Update the test information and its associated book.
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <TestForm
          action={updateTest.bind(null, test.id)}
          books={books}
          initialBookId={test.bookId}
          initialName={test.name}
          initialDescription={test.description ?? ""}
          submitLabel="Save changes"
        />
      </section>

      {test.module === "listening" ? (
        <ListeningSectionsPanel
          testId={test.id}
          sections={test.listeningSections.map((section) => ({
            id: section.id,
            title: section.title,
            sortOrder: section.sortOrder,
            questionCount: section.questionGroups.reduce(
              (sum, group) => sum + group._count.questions,
              0,
            ),
          }))}
        />
      ) : (
        <section className="mt-8 rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-4">
            <h2 className="text-base font-semibold text-gray-900">
              Passages in this test
            </h2>
          </div>

          <div className="px-6">
            {test.passages.length === 0 ? (
              <p className="py-8 text-sm text-gray-500">No passages yet.</p>
            ) : (
              <ul>
                {test.passages.map((passage) => {
                  const questionCount = passage.questionGroups.reduce(
                    (sum, group) => sum + group._count.questions,
                    0,
                  );

                  return (
                    <li
                      key={passage.id}
                      className="flex items-center justify-between border-b border-gray-100 py-4 last:border-b-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {passage.sortOrder}. {passage.title}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          {questionCount} question
                          {questionCount === 1 ? "" : "s"}
                        </p>
                      </div>

                      <div className="flex gap-4">
                        <a
                          href={`/admin/passages/${passage.id}`}
                          className="text-sm font-medium text-gray-600 hover:text-gray-900"
                        >
                          Questions
                        </a>

                        <a
                          href={`/admin/passages/${passage.id}/edit`}
                          className="text-sm font-medium text-gray-600 hover:text-gray-900"
                        >
                          Edit
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
