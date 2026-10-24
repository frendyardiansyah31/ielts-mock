import { prisma } from "@/lib/prisma";
import BookForm from "../BookForm";
import { updateBook } from "../actions";

// async function updateBook(id: number, formData: FormData) {
//   "use server";

//   const name = formData.get("name")?.toString().trim();
//   const description = formData.get("description")?.toString().trim();

//   if (!name) {
//     return;
//   }

//   await prisma.book.update({
//     where: {
//       id,
//     },
//     data: {
//       name,
//       description: description || null,
//     },
//   });
// }

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bookId = Number(id);

  const book = await prisma.book.findUnique({
    where: {
      id: bookId,
    },
    include: {
      tests: {
        orderBy: { id: "asc" },
        include: { _count: { select: { passages: true } } },
      },
    },
  });

  if (!book) {
    return <p>Book not found.</p>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-medium text-gray-500">
            Content Management
          </p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-gray-900">
            Edit book
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Update the information for this book.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <BookForm
            action={updateBook.bind(null, book.id)}
            initialName={book.name}
            initialDescription={book.description ?? ""}
            submitLabel="Save changes"
          />
        </div>

        <section className="mt-8 rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-4">
            <h2 className="text-base font-semibold text-gray-900">
              Tests in this book
            </h2>
          </div>

          <div className="px-6">
            {book.tests.length === 0 ? (
              <p className="py-8 text-sm text-gray-500">No tests yet.</p>
            ) : (
              <ul>
                {book.tests.map((test) => (
                  <li
                    key={test.id}
                    className="flex items-center justify-between border-b border-gray-100 py-4 last:border-b-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {test.name}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {test._count.passages} passage
                        {test._count.passages === 1 ? "" : "s"}
                      </p>
                    </div>

                    <a
                      href={`/admin/tests/${test.id}`}
                      className="text-sm font-medium text-gray-600 hover:text-gray-900"
                    >
                      Open
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
