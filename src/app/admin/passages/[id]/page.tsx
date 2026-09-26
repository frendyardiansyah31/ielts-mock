import "dotenv/config";
import { notFound } from "next/navigation";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import PassageForm from "../PassageForm";
import { updatePassage } from "../actions";
import AddQuestionGroup from "./AddQuestionGroup";
import { createQuestionGroup } from "../actions";
import EditQuestionGroupButton from "./EditQuestionGroupButton";
import DeleteQuestionGroupButton from "./DeleteQuestionGroupButton";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

type PassagePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function PassageDetailPage({ params }: PassagePageProps) {
  const { id } = await params;

  const passageId = Number(id);

  if (Number.isNaN(passageId)) {
    notFound();
  }

  const [passage, tests] = await Promise.all([
    prisma.passage.findUnique({
      where: {
        id: passageId,
      },
      include: {
        test: {
          include: {
            book: true,
          },
        },
        questionGroups: {
          include: {
            questions: {
              include: {
                options: {
                  orderBy: {
                    sortOrder: "asc",
                  },
                },
              },
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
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

  if (!passage) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-gray-500">
          Admin / Passages / Manage Questions
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          {passage.title}
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          {passage.test.book.name} — {passage.test.name}
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <PassageForm
          action={updatePassage.bind(null, passage.id)}
          tests={tests}
          initialTestId={passage.testId}
          initialTitle={passage.title}
          initialContent={passage.content}
          initialSortOrder={passage.sortOrder}
          submitLabel="Save changes"
        />
      </section>
      <section className="mt-8 rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            Question Groups
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Questions for this passage are organized into groups.
          </p>
        </div>

        <div className="p-6">
          {passage.questionGroups.length === 0 ? (
            <p className="text-sm text-gray-500">No question groups yet.</p>
          ) : (
            <div className="space-y-6">
              {passage.questionGroups.map((group) => (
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

                    <EditQuestionGroupButton
                      passageId={passage.id}
                      groupId={group.id}
                    />

                    <DeleteQuestionGroupButton groupId={group.id} />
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

          <div className="mt-6">
            <AddQuestionGroup
              action={createQuestionGroup.bind(null, passage.id)}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
