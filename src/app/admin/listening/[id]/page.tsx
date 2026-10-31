import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  createListeningFormGroup,
  createListeningMatchingGroup,
  createListeningMcGroup,
  createListeningMsGroup,
  createListeningNoteGroup,
  deleteListeningGroup,
  deleteListeningSection,
  updateListeningSection,
} from "@/features/listening/admin-actions";
import ListeningDeleteButton from "@/features/listening/components/ListeningDeleteButton";
import ListeningFormGroupForm from "@/features/listening/components/ListeningFormGroupForm";
import ListeningGroupForm from "@/features/listening/components/ListeningGroupForm";
import ListeningMatchingGroupForm from "@/features/listening/components/ListeningMatchingGroupForm";
import ListeningMsGroupForm from "@/features/listening/components/ListeningMsGroupForm";
import ListeningNoteGroupForm from "@/features/listening/components/ListeningNoteGroupForm";
import { readAcceptedAnswers } from "@/features/listening/grading";
import {
  DEFAULT_FORM_WORD_LIMIT,
  LISTENING_MATCHING_TYPE,
  readMatchingCorrectAnswer,
} from "@/features/listening/schemas";
import ListeningSectionForm from "@/features/listening/components/ListeningSectionForm";

type ListeningSectionPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ListeningSectionPage({
  params,
}: ListeningSectionPageProps) {
  const { id } = await params;
  const sectionId = Number(id);

  if (!Number.isInteger(sectionId)) {
    notFound();
  }

  const section = await prisma.listeningSection.findUnique({
    where: { id: sectionId },
    include: {
      test: { include: { book: true } },
      questionGroups: {
        orderBy: { sortOrder: "asc" },
        include: {
          questions: {
            orderBy: { sortOrder: "asc" },
            include: { options: { orderBy: { sortOrder: "asc" } } },
          },
        },
      },
    },
  });

  if (!section) {
    notFound();
  }

  const nextGroupOrder =
    section.questionGroups.reduce(
      (max, group) => Math.max(max, group.sortOrder),
      0,
    ) + 1;

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-gray-500">
          Admin / Tests / Listening Section
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          {section.title}
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          {section.test.book.name} — {section.test.name}
        </p>

        <a
          href={`/admin/tests/${section.testId}`}
          className="mt-2 inline-block text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          Back to test
        </a>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <ListeningSectionForm
          action={updateListeningSection.bind(null, section.id)}
          initialTitle={section.title}
          initialAudioUrl={section.audioUrl}
          initialDurationSeconds={section.audioDurationSeconds}
          initialSortOrder={section.sortOrder}
          submitLabel="Save changes"
        />

        <div className="mt-6 border-t border-gray-100 pt-6">
          <p className="mb-2 text-sm font-medium text-gray-700">Preview audio</p>
          <audio
            controls
            preload="none"
            src={section.audioUrl}
            className="w-full"
          />
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Question Groups
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Multiple choice, multiple select, matching, form completion and note completion.
          </p>
        </div>

        <div className="p-6">
          {section.questionGroups.length === 0 ? (
            <p className="text-sm text-gray-500">No question groups yet.</p>
          ) : (
            <div className="space-y-6">
              {section.questionGroups.map((group) => (
                <div
                  key={group.id}
                  className="rounded-lg border border-gray-200 p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {group.sortOrder}. {group.instructions}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {group.type} · {group.questions.length} questions
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <a
                        href={`/admin/listening/${section.id}/groups/${group.id}/edit`}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </a>
                      <ListeningDeleteButton
                        action={deleteListeningGroup.bind(null, group.id)}
                        confirmMessage="Delete this question group and all of its questions?"
                      />
                    </div>
                  </div>

                  <div className="mt-5 space-y-4">
                    {group.questions.map((question) => (
                      <div
                        key={question.id}
                        className="border-t border-gray-100 pt-4"
                      >
                        <p className="text-sm font-medium text-gray-900">
                          {question.sortOrder}. {question.questionText}
                        </p>
                        {group.type === LISTENING_MATCHING_TYPE && (
                          <p className="mt-2 text-sm text-gray-600">
                            {readMatchingCorrectAnswer(question.questionData)} ✓
                          </p>
                        )}
                        {readAcceptedAnswers(question.questionData).length > 0 && (
                          <p className="mt-2 text-sm text-gray-600">
                            {readAcceptedAnswers(question.questionData).join(" / ")} ✓
                          </p>
                        )}
                        <div className="mt-2 space-y-1">
                          {question.options.map((option) => (
                            <p
                              key={option.id}
                              className="text-sm text-gray-600"
                            >
                              {option.label}. {option.optionText}
                              {option.isCorrect && " ✓"}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          Add multiple choice group
        </h2>
        <ListeningGroupForm
          key={nextGroupOrder}
          action={createListeningMcGroup.bind(null, section.id)}
          initialSortOrder={nextGroupOrder}
          submitLabel="Create group"
        />
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          Add multiple select group
        </h2>
        <ListeningMsGroupForm
          key={nextGroupOrder}
          action={createListeningMsGroup.bind(null, section.id)}
          initialSortOrder={nextGroupOrder}
          submitLabel="Create group"
        />
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          Add matching group
        </h2>
        <ListeningMatchingGroupForm
          key={nextGroupOrder}
          action={createListeningMatchingGroup.bind(null, section.id)}
          initialSortOrder={nextGroupOrder}
          submitLabel="Create group"
        />
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          Add note completion group
        </h2>
        <ListeningNoteGroupForm
          key={nextGroupOrder}
          action={createListeningNoteGroup.bind(null, section.id)}
          initialSortOrder={nextGroupOrder}
          submitLabel="Create group"
        />
      </section>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          Add form completion group
        </h2>
        <ListeningFormGroupForm
          key={nextGroupOrder}
          action={createListeningFormGroup.bind(null, section.id)}
          initialSortOrder={nextGroupOrder}
          initialWordLimit={DEFAULT_FORM_WORD_LIMIT}
          submitLabel="Create group"
        />
      </section>

      <section className="mt-8 flex items-center justify-between rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">
          Deleting a section also deletes its question groups.
        </p>
        <ListeningDeleteButton
          action={deleteListeningSection.bind(null, section.id)}
          confirmMessage="Delete this section and all of its questions?"
        />
      </section>
    </main>
  );
}
