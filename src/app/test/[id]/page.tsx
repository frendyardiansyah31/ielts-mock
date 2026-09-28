import "dotenv/config";
import { notFound } from "next/navigation";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import { startAttempt } from "../actions";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

type TestPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function TestPage({ params }: TestPageProps) {
  const { id } = await params;

  const testId = Number(id);

  if (Number.isNaN(testId)) {
    notFound();
  }

  const test = await prisma.test.findUnique({
    where: {
      id: testId,
    },
    include: {
      book: true,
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
  });

  if (!test) {
    notFound();
  }

  const questionCount = test.passages.reduce(
    (total, passage) =>
      total +
      passage.questionGroups.reduce(
        (groupTotal, group) => groupTotal + group._count.questions,
        0,
      ),
    0,
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">{test.book.name}</p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          {test.name}
        </h1>

        {test.description && (
          <p className="mt-3 text-sm leading-6 text-gray-600">
            {test.description}
          </p>
        )}

        <div className="mt-6 border-t border-gray-100 pt-6">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500">Passages</dt>
              <dd className="mt-1 font-medium text-gray-900">
                {test.passages.length}
              </dd>
            </div>

            <div>
              <dt className="text-gray-500">Questions</dt>
              <dd className="mt-1 font-medium text-gray-900">
                {questionCount}
              </dd>
            </div>

            <div>
              <dt className="text-gray-500">Time limit</dt>
              <dd className="mt-1 font-medium text-gray-900">60 minutes</dd>
            </div>
          </dl>
        </div>

        <form action={startAttempt.bind(null, test.id)} className="mt-8">
          <button
            type="submit"
            className="w-full rounded-lg bg-gray-900 px-4 py-3 text-sm font-medium text-white hover:bg-gray-800"
          >
            Start Test
          </button>
        </form>
      </div>
    </main>
  );
}
