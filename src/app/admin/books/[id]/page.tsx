import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import BookForm from "../BookForm";
import { updateBook } from "../actions";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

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
      </div>
    </div>
  );
}
