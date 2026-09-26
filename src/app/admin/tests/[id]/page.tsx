import "dotenv/config";
import { notFound } from "next/navigation";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import TestForm from "../TestForm";
import { updateTest } from "../actions";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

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
    </main>
  );
}
