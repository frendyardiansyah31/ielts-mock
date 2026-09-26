import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import BookForm from "./BookForm";
import { createBook } from "./actions";
import DeleteBookButton from "./DeleteBookButton";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export default async function BooksPage() {
  const books = await prisma.book.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto px-6 py-10">
        {/* Page header */}
        <div className="mb-8">
          <p className="text-sm font-medium text-gray-500">
            Content Management
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-gray-900">
            Books
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Manage IELTS preparation books and their tests.
          </p>
        </div>

        {/* Add book */}
        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-gray-900">Add book</h2>
            <p className="mt-1 text-sm text-gray-500">
              Create a new book to organize your IELTS tests.
            </p>
          </div>

          <BookForm action={createBook} submitLabel="Create book" />
        </section>

        {/* Books list */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                All books
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {books.length} {books.length === 1 ? "book" : "books"}
              </p>
            </div>
          </div>

          {books.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-medium text-gray-900">No books yet</p>
              <p className="mt-1 text-sm text-gray-500">
                Create your first book using the form above.
              </p>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm list-none pl-0">
              {books.map((book) => (
                <li
                  key={book.id}
                  className="flex items-center justify-between p-5 transition hover:bg-gray-50/50 border-b border-gray-100 last:border-b-0"
                >
                  <div className="max-w-[70%] space-y-1">
                    <strong className="block text-sm font-semibold text-gray-900 line-clamp-1">
                      {book.name}
                    </strong>

                    {book.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                        {book.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <a
                      href={`/admin/books/${book.id}`}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-gray-900"
                    >
                      Edit
                    </a>

                    <DeleteBookButton id={book.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
