import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import TestForm from "./TestForm";
import { createTest } from "./actions";
import DeleteTestButton from "./DeleteTestButton";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export default async function TestsPage() {
  const [tests, books] = await Promise.all([
    prisma.test.findMany({
      include: {
        book: true,
      },
      orderBy: {
        id: "asc",
      },
    }),

    prisma.book.findMany({
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          Tests
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage IELTS Reading tests.
        </p>
      </div>

      <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-gray-900">Add test</h2>

          <p className="mt-1 text-sm text-gray-500">
            Create a test and assign it to a book.
          </p>
        </div>

        <TestForm action={createTest} books={books} submitLabel="Create test" />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Existing tests
          </h2>
        </div>

        <div className="px-6">
          {tests.length === 0 ? (
            <p className="py-8 text-sm text-gray-500">No tests yet.</p>
          ) : (
            <ul>
              {tests.map((test) => (
                <li
                  key={test.id}
                  className="flex items-center justify-between border-b border-gray-100 py-4 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {test.name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {test.book.name}
                    </p>

                    {test.description && (
                      <p className="mt-1 text-sm text-gray-400">
                        {test.description}
                      </p>
                    )}
                  </div>

                  <a
                    href={`/admin/tests/${test.id}`}
                    className="text-sm font-medium text-gray-600 hover:text-gray-900"
                  >
                    Edit
                  </a>
                  <DeleteTestButton id={test.id} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
