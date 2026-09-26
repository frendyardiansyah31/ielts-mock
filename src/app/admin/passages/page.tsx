import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import PassageForm from "./PassageForm";
import { createPassage } from "./actions";
import Link from "next/link";
import DeletePassageButton from "./DeletePassageButton";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export default async function PassagesPage() {
  const [passages, tests] = await Promise.all([
    prisma.passage.findMany({
      include: {
        test: {
          include: {
            book: true,
          },
        },
      },
      orderBy: [
        {
          testId: "asc",
        },
        {
          sortOrder: "asc",
        },
      ],
    }),

    prisma.test.findMany({
      include: {
        book: true,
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
          Passages
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage reading passages for IELTS tests.
        </p>
      </div>

      <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-gray-900">Add passage</h2>

          <p className="mt-1 text-sm text-gray-500">
            Add a reading passage to an IELTS test.
          </p>
        </div>

        <PassageForm
          action={createPassage}
          tests={tests}
          submitLabel="Create passage"
        />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Existing passages
          </h2>
        </div>

        <div className="px-6">
          {passages.length === 0 ? (
            <p className="py-8 text-sm text-gray-500">No passages yet.</p>
          ) : (
            <ul>
              {passages.map((passage) => (
                <li
                  key={passage.id}
                  className="flex items-center justify-between border-b border-gray-100 py-4 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {passage.sortOrder}. {passage.title}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {passage.test.book.name} — {passage.test.name}
                    </p>

                    <p className="mt-1 line-clamp-2 text-sm text-gray-400">
                      {passage.content}
                    </p>
                  </div>
                  <Link
                    href={`/admin/passages/${passage.id}`}
                    className="text-sm mr-4 font-medium text-gray-600 hover:text-gray-900"
                  >
                    Manage Questions
                  </Link>

                  <DeletePassageButton id={passage.id} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
