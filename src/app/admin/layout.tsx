import Link from "next/link";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 antialiased">
      {/* SIDEBAR - Lebar tetap */}
      <aside className="w-64 shrink-0 border-r border-gray-200 bg-white p-6">
        <header className="mb-8">
          <h1 className="text-xl font-bold tracking-tight text-gray-950 whitespace-nowrap">
            IELTS Mock Admin
          </h1>
        </header>

        <nav className="flex flex-col gap-1">
          <Link
            href="/admin"
            className="rounded-lg px-4 py-2.5 text-base font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          >
            Dashboard
          </Link>

          <Link
            href="/admin/books"
            className="rounded-lg px-4 py-2.5 text-base font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          >
            Books
          </Link>

          <Link
            href="/admin/tests"
            className="rounded-lg px-4 py-2.5 text-base font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          >
            Tests
          </Link>

          <Link
            href="/admin/passages"
            className="rounded-lg px-4 py-2.5 text-base font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          >
            Passages
          </Link>

          <Link
            href="/admin/attempts"
            className="rounded-lg px-4 py-2.5 text-base font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          >
            Attempts
          </Link>
        </nav>
      </aside>

      {/* MAIN CONTENT AREA */}
      {/* Perubahan utama: max-w diperluas ke 7xl (atau ganti max-w-full jika ingin mentok kanan-kiri) */}
      <main className="flex-1 px-8 py-1 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
