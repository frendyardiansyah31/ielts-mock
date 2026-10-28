import { createListeningSection } from "../admin-actions";
import ListeningSectionForm from "./ListeningSectionForm";

type ListeningSectionsPanelProps = {
  testId: number;
  sections: {
    id: number;
    title: string;
    sortOrder: number;
    questionCount: number;
  }[];
};

export default function ListeningSectionsPanel({
  testId,
  sections,
}: ListeningSectionsPanelProps) {
  const nextOrder =
    sections.reduce((max, section) => Math.max(max, section.sortOrder), 0) + 1;

  return (
    <>
      <section className="mt-8 rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Listening sections in this test
          </h2>
        </div>

        <div className="px-6">
          {sections.length === 0 ? (
            <p className="py-8 text-sm text-gray-500">No sections yet.</p>
          ) : (
            <ul>
              {sections.map((section) => (
                <li
                  key={section.id}
                  className="flex items-center justify-between border-b border-gray-100 py-4 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {section.sortOrder}. {section.title}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {section.questionCount} question
                      {section.questionCount === 1 ? "" : "s"}
                    </p>
                  </div>

                  <a
                    href={`/admin/listening/${section.id}`}
                    className="text-sm font-medium text-gray-600 hover:text-gray-900"
                  >
                    Manage
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          Add section
        </h2>
        <ListeningSectionForm
          key={nextOrder}
          action={createListeningSection.bind(null, testId)}
          initialSortOrder={nextOrder}
          submitLabel="Create section"
        />
      </section>
    </>
  );
}
